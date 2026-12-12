import { probeFile } from '../engine/ffmpegClient';
import { audioPeaks, videoThumbnails } from '../engine/visuals';
import { decodePhoto } from '../engine/photo';
import { openPdf, pageThumb, PdfReadError } from '../engine/pdf';
import { fileKind } from '../engine/photoPlan';
import { useStore, type PdfFile, type Photo, type Source } from '../model/store';

/** Read a newly opened file: length + type first (fast), then the picture strip or sound wave. */
export async function loadSource(src: Source) {
  const { updateSource } = useStore.getState();
  try {
    const info = await probeFile(src.file);
    if (!info.duration || (!info.hasAudio && !info.hasVideo)) throw new Error('not media');
    updateSource(src.id, { info });
    if (info.hasVideo) {
      const thumbs = await videoThumbnails(src.url, info.duration, 12);
      updateSource(src.id, { thumbs });
    } else {
      const peaks = await audioPeaks(src.file, 240);
      updateSource(src.id, { peaks });
    }
  } catch {
    updateSource(src.id, { error: "We couldn't read this file. Please choose an audio or video file." });
  }
}

/** Read photos one after another, so a big batch doesn't use all the memory at once. */
export async function loadPhotos(photos: Photo[]) {
  for (const p of photos) {
    try {
      const d = await decodePhoto(p.id, p.file);
      useStore.getState().updatePhoto(p.id, d);
    } catch {
      useStore.getState().updatePhoto(p.id, { error: "This photo can't be read. It will be left out." });
    }
  }
}

/** Count the pages first, then draw the small page pictures in the background. */
export async function loadPdfs(pdfs: PdfFile[]) {
  const store = useStore.getState;
  const counted = await Promise.all(
    pdfs.map(async (d) => {
      try {
        const doc = await openPdf(d.id, d.file);
        store().updatePdf(d.id, { pages: doc.numPages, thumbs: Array(doc.numPages).fill(undefined) });
        return { d, pages: doc.numPages };
      } catch (err) {
        store().updatePdf(d.id, { error: err instanceof PdfReadError ? err.message : 'We couldn’t read this PDF. It may be damaged.' });
        return null;
      }
    }),
  );
  for (const c of counted) {
    if (!c) continue;
    for (let i = 0; i < c.pages; i++) {
      if (!store().pdfs.some((x) => x.id === c.d.id)) return; // the user started over
      try {
        const url = await pageThumb(c.d.id, c.d.file, i);
        store().updatePdf(c.d.id, (p) => ({ thumbs: p.thumbs.map((t, k) => (k === i ? url : t)) }));
      } catch {
        // A page that can't be drawn still works; it just shows a blank picture.
      }
    }
  }
}

/** Open what the user picked. The first file decides the kind; files of other kinds are left out. */
export function openFiles(list: FileList | File[] | null) {
  const files = Array.from(list ?? []);
  if (!files.length) return;
  const kind = fileKind(files[0]);
  const same = files.filter((f) => fileKind(f) === kind);
  const s = useStore.getState();
  if (kind === 'photo') loadPhotos(s.openPhotos(same));
  else if (kind === 'pdf') loadPdfs(s.openPdfs(same));
  else loadSource(s.openFile(same[0]));
}

export const ACCEPT = {
  any: 'audio/*,video/*,image/*,application/pdf,.pdf,.heic,.heif,.mkv,.mov,.m4a,.flac,.ogg,.opus,.webm,.avi,.wmv,.aac',
  media: 'audio/*,video/*,.mkv,.mov,.m4a,.flac,.ogg,.opus,.webm,.avi,.wmv,.aac',
  photo: 'image/*,.heic,.heif',
  pdf: 'application/pdf,.pdf',
};
