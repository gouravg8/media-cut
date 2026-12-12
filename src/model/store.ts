import { create } from 'zustand';
import type { MediaInfo } from '../engine/probe';
import { defaultFormatFor, formatsFor, type FormatId } from '../engine/formats';
import {
  clampRange, defaultKeepRange, defaultRemoveRange, keptFromRemoved, suggestNextRemoveRange, type Range,
} from './edits';
import {
  centeredCrop, defaultPhotoFormat, rotatedSize, type Aspect, type Kind, type PhotoFormat, type Rect, type ResizePreset, type Rotation,
  type SmallerPreset,
} from '../engine/photoPlan';
import type { PhotoDetails } from '../engine/exif';
import { forgetPhotos } from '../engine/photo';
import { forgetPdfs } from '../engine/pdf';

export type Step = 'pick' | 'task' | 'edit' | 'saving' | 'done';
export type MediaTask = 'keep' | 'remove' | 'join' | 'change';
export type PhotoTask = 'photo-smaller' | 'photo-resize' | 'photo-crop' | 'photo-type' | 'photo-pdf' | 'photo-clean';
export type PdfTask = 'pdf-join' | 'pdf-remove' | 'pdf-extract' | 'pdf-arrange' | 'pdf-images';
export type Task = MediaTask | PhotoTask | PdfTask;
export type { Kind };

export interface Photo {
  id: string;
  file: File;
  /** Object URL that every browser can show (HEIC is converted first) */
  preview?: string;
  thumb?: string;
  width?: number;
  height?: number;
  details?: PhotoDetails | null;
  error?: string;
}

/** How one photo is turned and cropped. Kept apart from Photo so Undo can restore it. */
export interface PhotoEdit {
  rotate: Rotation;
  crop: Rect | null;
}

export interface PdfFile {
  id: string;
  file: File;
  pages?: number;
  /** Small page pictures, filled in as they are drawn */
  thumbs: (string | undefined)[];
  error?: string;
}

/** One page in the PDF being made: which file and page, how far it is turned, and whether it is marked. */
export interface PageItem {
  key: string;
  doc: string;
  index: number;
  rotate: number;
  marked: boolean;
}

export interface Source {
  id: string;
  file: File;
  /** Object URL for previewing; revoked when the source is dropped. */
  url: string;
  info: MediaInfo | null;
  /** Set when the file could not be read. */
  error?: string;
  thumbs: string[];
  peaks: number[] | null;
}

export interface SaveResult {
  url: string;
  name: string;
  size: number;
  duration: number;
  /** Replaces the length on the Done screen for photos and PDFs, e.g. "9 pages" */
  detail?: string;
  /** Small pictures of what was saved, for photos and PDFs */
  thumbs?: string[];
}

/** The parts of the state that Undo can restore. */
interface Snapshot {
  keep: Range | null;
  removed: Range[];
  order: string[];
  edits: Record<string, PhotoEdit>;
  pages: PageItem[];
}

interface State extends Snapshot {
  step: Step;
  kind: Kind | null;
  task: Task | null;
  sources: Source[];
  photos: Photo[];
  pdfs: PdfFile[];
  /** Which photo is shown on the crop screen */
  current: number;
  aspect: Aspect;
  smallerPreset: SmallerPreset;
  resizePreset: ResizePreset;
  resizeWidth: number;
  photoFormat: PhotoFormat;
  /** Pages into photos */
  imageFormat: Extract<PhotoFormat, 'jpg' | 'png'>;
  imageSharp: boolean;
  active: number; // which removed range is selected
  format: FormatId;
  smaller: boolean;
  history: Snapshot[];
  progress: number;
  saveError: string | null;
  result: SaveResult | null;
}

interface Actions {
  openFile(file: File): Source;
  updateSource(id: string, patch: Partial<Source>): void;
  chooseTask(task: Task): void;
  goTo(step: Step): void;
  /** Call once before a drag or edit begins, so Undo returns to this point. */
  checkpoint(): void;
  undo(): void;
  setKeep(r: Range): void;
  setRemoved(i: number, r: Range): void;
  addRemoved(): void;
  deleteRemoved(i: number): void;
  setActive(i: number): void;
  addSource(file: File): Source;
  moveSource(id: string, delta: number): void;
  dropSource(id: string): void;
  setFormat(f: FormatId): void;
  setSmaller(v: boolean): void;
  setProgress(p: number): void;
  setSaveError(msg: string | null): void;
  setResult(r: SaveResult | null): void;
  resume(saved: { task: Task; keep: Range | null; removed: Range[]; format: FormatId; smaller: boolean }): void;
  startOver(): void;

  openPhotos(files: File[]): Photo[];
  addPhotos(files: File[]): Photo[];
  updatePhoto(id: string, patch: Partial<Photo>): void;
  setEdit(id: string, edit: Partial<PhotoEdit>): void;
  setAspect(a: Aspect): void;
  setCurrent(i: number): void;
  setSmallerPreset(p: SmallerPreset): void;
  setResize(p: ResizePreset, width?: number): void;
  setPhotoFormat(f: PhotoFormat): void;
  setImageFormat(f: 'jpg' | 'png'): void;
  setImageSharp(v: boolean): void;

  openPdfs(files: File[]): PdfFile[];
  addPdfs(files: File[]): PdfFile[];
  updatePdf(id: string, patch: Partial<PdfFile> | ((p: PdfFile) => Partial<PdfFile>)): void;
  togglePage(key: string): void;
  markPages(keys: string[], marked: boolean): void;
  movePage(key: string, delta: number): void;
  rotatePage(key: string, delta: 90 | -90): void;
}

const newSource = (file: File): Source => ({
  id: crypto.randomUUID(),
  file,
  url: URL.createObjectURL(file),
  info: null,
  thumbs: [],
  peaks: null,
});

const newPhoto = (file: File): Photo => ({ id: crypto.randomUUID(), file });
const newPdf = (file: File): PdfFile => ({ id: crypto.randomUUID(), file, thumbs: [] });

const initial: Omit<State, 'history'> = {
  step: 'pick',
  kind: null,
  task: null,
  sources: [],
  photos: [],
  pdfs: [],
  edits: {},
  pages: [],
  current: 0,
  aspect: 'free',
  smallerPreset: 'email',
  resizePreset: 'medium',
  resizeWidth: 1600,
  photoFormat: 'jpg',
  imageFormat: 'jpg',
  imageSharp: false,
  keep: null,
  removed: [],
  order: [],
  active: 0,
  format: 'mp4',
  smaller: false,
  progress: 0,
  saveError: null,
  result: null,
};

export const useStore = create<State & Actions>((set, get) => {
  const duration = () => get().sources[0]?.info?.duration ?? 0;
  const snapshot = (): Snapshot => {
    const { keep, removed, order, edits, pages } = get();
    return { keep: keep && { ...keep }, removed: removed.map((r) => ({ ...r })), order: [...order], edits: { ...edits }, pages: pages.map((p) => ({ ...p })) };
  };

  return {
    ...initial,
    history: [],

    openFile(file) {
      get().startOver();
      const src = newSource(file);
      set({ kind: 'media', sources: [src], order: [src.id], step: 'task' });
      return src;
    },

    updateSource(id, patch) {
      set((s) => {
        const sources = s.sources.map((x) => (x.id === id ? { ...x, ...patch } : x));
        // First time we learn what the main file is, pick the matching default output type.
        const main = sources[0];
        const format = patch.info && id === main?.id ? defaultFormatFor(main.file.name, patch.info.hasVideo) : s.format;
        return { sources, format };
      });
    },

    chooseTask(task) {
      const { kind } = get();
      if (kind === 'photo') {
        const first = orderedPhotos(get())[0];
        const own = first ? defaultPhotoFormat(first.file) : 'jpg';
        // Change file type preselects the likely wish; "smaller" can't keep PNG small, so it becomes JPG.
        const photoFormat = task === 'photo-type' ? (own === 'jpg' ? 'png' : 'jpg') : task === 'photo-smaller' && own === 'png' ? 'jpg' : own;
        set({ task, step: 'edit', photoFormat, edits: {}, aspect: 'free', current: 0, history: [], saveError: null });
        return;
      }
      if (kind === 'pdf') {
        const pages = orderedPdfs(get()).flatMap((d) =>
          Array.from({ length: d.pages ?? 0 }, (_, index) => ({ key: `${d.id}:${index}`, doc: d.id, index, rotate: 0, marked: false })),
        );
        set({ task, step: 'edit', pages, history: [], saveError: null });
        return;
      }
      const d = duration();
      const main = get().sources[0];
      // A new task starts fresh: the file keeps its own type unless the task is to change it.
      const own = main?.info ? defaultFormatFor(main.file.name, main.info.hasVideo) : get().format;
      set({
        task,
        step: 'edit',
        keep: task === 'keep' ? defaultKeepRange(d) : null,
        removed: task === 'remove' ? [defaultRemoveRange(d)] : [],
        format: task === 'change' ? suggestConversion(main) : own,
        active: 0,
        history: [],
        saveError: null,
      });
    },

    goTo(step) {
      set({ step });
    },

    checkpoint() {
      set((s) => ({ history: [...s.history.slice(-49), snapshot()] }));
    },

    undo() {
      const { history } = get();
      const prev = history.at(-1);
      if (!prev) return;
      set({ ...prev, history: history.slice(0, -1), active: Math.max(0, Math.min(get().active, prev.removed.length - 1)) });
    },

    setKeep(r) {
      set({ keep: clampRange(r, duration()) });
    },

    setRemoved(i, r) {
      set((s) => ({ removed: s.removed.map((x, j) => (j === i ? clampRange(r, duration()) : x)), active: i }));
    },

    addRemoved() {
      const next = suggestNextRemoveRange(get().removed, duration());
      if (!next) return;
      get().checkpoint();
      set((s) => ({ removed: [...s.removed, next], active: s.removed.length }));
    },

    deleteRemoved(i) {
      get().checkpoint();
      set((s) => ({ removed: s.removed.filter((_, j) => j !== i), active: 0 }));
    },

    setActive(i) {
      set({ active: i });
    },

    addSource(file) {
      const src = newSource(file);
      get().checkpoint();
      set((s) => ({ sources: [...s.sources, src], order: [...s.order, src.id] }));
      return src;
    },

    moveSource(id, delta) {
      const order = [...get().order];
      const i = order.indexOf(id);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= order.length) return;
      get().checkpoint();
      [order[i], order[j]] = [order[j], order[i]];
      set({ order });
    },

    dropSource(id) {
      get().checkpoint();
      // Keep the File/URL alive so Undo can bring it back; only the order changes.
      set((s) => ({ order: s.order.filter((x) => x !== id) }));
    },

    setFormat(format) {
      set({ format });
    },
    setSmaller(smaller) {
      set({ smaller });
    },
    setProgress(progress) {
      set({ progress });
    },
    setSaveError(saveError) {
      set({ saveError });
    },
    setResult(result) {
      set({ result });
    },

    resume(saved) {
      set({ ...saved, step: 'edit', active: 0, history: [], saveError: null });
    },

    startOver() {
      const { sources, photos, result } = get();
      sources.forEach((s) => URL.revokeObjectURL(s.url));
      photos.forEach((p) => p.preview && URL.revokeObjectURL(p.preview));
      if (result) URL.revokeObjectURL(result.url);
      forgetPhotos();
      forgetPdfs();
      set({ ...initial, history: [] });
    },

    openPhotos(files) {
      get().startOver();
      const photos = files.map(newPhoto);
      set({ kind: 'photo', photos, order: photos.map((p) => p.id), step: 'task' });
      return photos;
    },

    addPhotos(files) {
      const added = files.map(newPhoto);
      get().checkpoint();
      set((s) => ({ photos: [...s.photos, ...added], order: [...s.order, ...added.map((p) => p.id)] }));
      return added;
    },

    updatePhoto(id, patch) {
      set((s) => ({ photos: s.photos.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
    },

    setEdit(id, edit) {
      set((s) => ({ edits: { ...s.edits, [id]: { ...editOf(s, id), ...edit } } }));
    },

    setAspect(aspect) {
      get().checkpoint();
      const s = get();
      const edits = { ...s.edits };
      for (const p of s.photos) {
        if (!p.width || !p.height) continue;
        const e = editOf(s, p.id);
        const r = rotatedSize(p.width, p.height, e.rotate);
        edits[p.id] = { ...e, crop: aspect === 'free' ? null : centeredCrop(r.w, r.h, aspect) };
      }
      set({ aspect, edits });
    },

    setCurrent(current) {
      set({ current });
    },
    setSmallerPreset(smallerPreset) {
      set({ smallerPreset });
    },
    setResize(resizePreset, width) {
      set((s) => ({ resizePreset, resizeWidth: width ?? s.resizeWidth }));
    },
    setPhotoFormat(photoFormat) {
      set({ photoFormat });
    },
    setImageFormat(imageFormat) {
      set({ imageFormat });
    },
    setImageSharp(imageSharp) {
      set({ imageSharp });
    },

    openPdfs(files) {
      get().startOver();
      const pdfs = files.map(newPdf);
      set({ kind: 'pdf', pdfs, order: pdfs.map((p) => p.id), step: 'task' });
      return pdfs;
    },

    addPdfs(files) {
      const added = files.map(newPdf);
      get().checkpoint();
      set((s) => ({ pdfs: [...s.pdfs, ...added], order: [...s.order, ...added.map((p) => p.id)] }));
      return added;
    },

    updatePdf(id, patch) {
      set((s) => ({ pdfs: s.pdfs.map((p) => (p.id === id ? { ...p, ...(typeof patch === 'function' ? patch(p) : patch) } : p)) }));
    },

    togglePage(key) {
      get().checkpoint();
      set((s) => ({ pages: s.pages.map((p) => (p.key === key ? { ...p, marked: !p.marked } : p)) }));
    },

    markPages(keys, marked) {
      get().checkpoint();
      const wanted = new Set(keys);
      set((s) => ({ pages: s.pages.map((p) => (wanted.has(p.key) ? { ...p, marked } : p)) }));
    },

    movePage(key, delta) {
      const pages = [...get().pages];
      const i = pages.findIndex((p) => p.key === key);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= pages.length) return;
      get().checkpoint();
      const [page] = pages.splice(i, 1);
      pages.splice(j, 0, page);
      set({ pages });
    },

    rotatePage(key, delta) {
      get().checkpoint();
      set((s) => ({ pages: s.pages.map((p) => (p.key === key ? { ...p, rotate: (((p.rotate + delta) % 360) + 360) % 360 } : p)) }));
    },
  };
});

/** For "Change file type", preselect the most likely wish: video → MP4 (or MP3 if it already is MP4), audio → MP3. */
function suggestConversion(src: Source | undefined): FormatId {
  if (!src?.info) return 'mp4';
  const current = defaultFormatFor(src.file.name, src.info.hasVideo);
  if (src.info.hasVideo) return current === 'mp4' ? 'mp3' : 'mp4';
  return current === 'mp3' ? 'wav' : 'mp3';
}

/** Files in the order they will be joined (skips files that were taken out). */
export function orderedSources(s: Pick<State, 'order' | 'sources'>): Source[] {
  return s.order.map((id) => s.sources.find((x) => x.id === id)).filter((x): x is Source => !!x);
}

/** Make sure the chosen output type still fits the files (e.g. a video was added to an audio join). */
export function fixFormat(hasVideo: boolean) {
  const { format, sources, setFormat } = useStore.getState();
  if (!formatsFor(hasVideo).includes(format)) setFormat(defaultFormatFor(sources[0]?.file.name ?? '', hasVideo));
}

/** Segments that will be saved for the main file in the keep/remove tasks. */
export function keptSegments(s: Pick<State, 'task' | 'keep' | 'removed'>, duration: number): Range[] {
  if (s.task === 'keep' && s.keep) return [s.keep];
  if (s.task === 'remove') return keptFromRemoved(s.removed, duration);
  return [{ start: 0, end: duration }];
}

export const editOf = (s: Pick<State, 'edits'>, id: string): PhotoEdit => s.edits[id] ?? { rotate: 0, crop: null };

/** Photos in the order they will be saved (skips photos that were taken out). */
export function orderedPhotos(s: Pick<State, 'order' | 'photos'>): Photo[] {
  return s.order.map((id) => s.photos.find((x) => x.id === id)).filter((x): x is Photo => !!x);
}

/** PDFs in the order they will be joined (skips PDFs that were taken out). */
export function orderedPdfs(s: Pick<State, 'order' | 'pdfs'>): PdfFile[] {
  return s.order.map((id) => s.pdfs.find((x) => x.id === id)).filter((x): x is PdfFile => !!x);
}

/** The pages that end up in the new PDF for the page tasks. */
export function pagesToSave(s: Pick<State, 'task' | 'pages'>): PageItem[] {
  if (s.task === 'pdf-remove') return s.pages.filter((p) => !p.marked);
  if (s.task === 'pdf-extract') return s.pages.filter((p) => p.marked);
  return s.pages;
}
