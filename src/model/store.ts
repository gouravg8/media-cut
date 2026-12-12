import { create } from 'zustand';
import type { MediaInfo } from '../engine/probe';
import { defaultFormatFor, formatsFor, type FormatId } from '../engine/formats';
import {
  clampRange, defaultKeepRange, defaultRemoveRange, keptFromRemoved, suggestNextRemoveRange, type Range,
} from './edits';

export type Step = 'pick' | 'task' | 'edit' | 'saving' | 'done';
export type Task = 'keep' | 'remove' | 'join' | 'change';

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
}

/** The parts of the state that Undo can restore. */
interface Snapshot {
  keep: Range | null;
  removed: Range[];
  order: string[];
}

interface State extends Snapshot {
  step: Step;
  task: Task | null;
  sources: Source[];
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
}

const newSource = (file: File): Source => ({
  id: crypto.randomUUID(),
  file,
  url: URL.createObjectURL(file),
  info: null,
  thumbs: [],
  peaks: null,
});

const initial: Omit<State, 'history'> = {
  step: 'pick',
  task: null,
  sources: [],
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
    const { keep, removed, order } = get();
    return { keep: keep && { ...keep }, removed: removed.map((r) => ({ ...r })), order: [...order] };
  };

  return {
    ...initial,
    history: [],

    openFile(file) {
      get().startOver();
      const src = newSource(file);
      set({ sources: [src], order: [src.id], step: 'task' });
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
      const { sources, result } = get();
      sources.forEach((s) => URL.revokeObjectURL(s.url));
      if (result) URL.revokeObjectURL(result.url);
      set({ ...initial, history: [] });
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
