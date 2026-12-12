/**
 * Saving for photos and PDFs. Everything happens here in the page; several results
 * become one zip file so the browser doesn't ask about many downloads.
 */
import { outputSize, photosToPdf, renderPhoto, type RenderOptions } from '../engine/photo';
import { pageImage, PdfReadError } from '../engine/pdf';
import { PHOTO_FORMATS, SMALLER_PRESETS, photoName, type PhotoFormat } from '../engine/photoPlan';
import { describePages, plural } from '../engine/pdfPages';
import { makeZip } from '../engine/zip';
import { editOf, orderedPdfs, orderedPhotos, pagesToSave, useStore, type Photo, type PhotoTask } from '../model/store';
import { downloadResult } from './download';

let cancelled = false;
let lastError = '';

export const docSaveDetails = () => lastError;

export function cancelDocSave() {
  cancelled = true;
  useStore.getState().goTo('edit');
}

class Cancelled extends Error {}
const check = () => {
  if (cancelled) throw new Cancelled();
};

const SUFFIX: Record<Exclude<PhotoTask, 'photo-pdf'>, string | undefined> = {
  'photo-smaller': 'smaller',
  'photo-resize': 'resized',
  'photo-crop': 'cropped',
  'photo-type': undefined,
  'photo-clean': 'clean',
};

/**
 * "Make file smaller" must never make a photo bigger: if the new copy isn't smaller and the
 * type is the same, the original file is used as it is.
 */
export async function savedPhoto(p: Photo): Promise<Blob> {
  const blob = await renderPhoto(p.id, renderOptionsFor(p));
  const s = useStore.getState();
  const sameType = p.file.type === PHOTO_FORMATS[s.photoFormat].mime;
  return s.task === 'photo-smaller' && sameType && blob.size >= p.file.size ? p.file : blob;
}

/** How each photo is drawn for the chosen task. */
export function renderOptionsFor(p: Photo): RenderOptions {
  const s = useStore.getState();
  const format: PhotoFormat = s.photoFormat;
  switch (s.task) {
    case 'photo-smaller': {
      const preset = SMALLER_PRESETS[s.smallerPreset];
      return { rotate: 0, crop: null, maxSide: preset.maxSide, quality: preset.quality, format };
    }
    case 'photo-resize':
      return { rotate: 0, crop: null, width: s.resizeWidth, quality: 0.9, format };
    case 'photo-crop':
      return { ...editOf(s, p.id), quality: 0.92, format };
    default:
      return { rotate: 0, crop: null, quality: 0.92, format };
  }
}

const stem = (name: string) => name.replace(/\.[^.]+$/, '') || 'file';

export async function startDocSave() {
  const store = useStore.getState();
  cancelled = false;
  lastError = '';
  store.setProgress(0);
  store.setSaveError(null);
  if (store.result) URL.revokeObjectURL(store.result.url);
  store.setResult(null);
  store.goTo('saving');
  const progress = (p: number) => useStore.getState().setProgress(p);

  try {
    const s = useStore.getState();
    let out: { blob: Blob; name: string; detail: string; thumbs: string[] };

    if (s.kind === 'photo') {
      const photos = orderedPhotos(s).filter((p) => !p.error && p.width);
      const thumbs = photos.slice(0, 6).map((p) => p.thumb!).filter(Boolean);
      if (s.task === 'photo-pdf') {
        const bytes = await photosToPdf(photos.map((p) => ({ id: p.id, rotate: 0, crop: null })), progress, () => cancelled);
        const name = photos.length === 1 ? `${stem(photos[0].file.name)}.pdf` : 'photos.pdf';
        out = { blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }), name, detail: plural(photos.length, 'page'), thumbs };
      } else {
        const suffix = SUFFIX[s.task as Exclude<PhotoTask, 'photo-pdf'>];
        const files: { name: string; blob: Blob }[] = [];
        for (let i = 0; i < photos.length; i++) {
          check();
          const p = photos[i];
          const blob = await savedPhoto(p);
          const sameType = p.file.name.toLowerCase().endsWith(`.${PHOTO_FORMATS[s.photoFormat].ext}`);
          files.push({ name: photoName(p.file.name, s.photoFormat, suffix ?? (sameType ? 'converted' : undefined)), blob });
          progress((i + 1) / photos.length);
        }
        const one = photos[0] && outputSize(photos[0].width!, photos[0].height!, renderOptionsFor(photos[0]));
        out = await bundle(files, `photos-${suffix ?? 'converted'}.zip`, 'photo', thumbs, one ? `${one.w} × ${one.h} pixels` : '');
      }
    } else {
      const pdfs = orderedPdfs(s).filter((d) => !d.error && d.pages);
      const first = pdfs[0];
      if (s.task === 'pdf-images') {
        const files: { name: string; blob: Blob }[] = [];
        const all = pdfs.flatMap((d) => Array.from({ length: d.pages! }, (_, index) => ({ d, index })));
        for (let i = 0; i < all.length; i++) {
          check();
          const { d, index } = all[i];
          const blob = await pageImage(d.id, d.file, index, s.imageFormat, s.imageSharp ? 4 : 2);
          files.push({ name: `${stem(d.file.name)}-page-${index + 1}.${s.imageFormat}`, blob });
          progress((i + 1) / all.length);
        }
        out = await bundle(files, `${stem(first.file.name)}-pages.zip`, 'photo', pdfs.flatMap((d) => d.thumbs).filter((t): t is string => !!t).slice(0, 6), 'One page as a photo');
      } else {
        const { buildPdf } = await import('../engine/pdfBuild');
        const docIndex = new Map(pdfs.map((d, i) => [d.id, i]));
        const pages =
          s.task === 'pdf-join'
            ? pdfs.flatMap((d) => Array.from({ length: d.pages! }, (_, index) => ({ doc: docIndex.get(d.id)!, index, rotate: 0 })))
            : pagesToSave(s).filter((p) => docIndex.has(p.doc)).map((p) => ({ doc: docIndex.get(p.doc)!, index: p.index, rotate: p.rotate }));
        progress(0.1);
        const inputs: Uint8Array[] = [];
        for (const d of pdfs) {
          check();
          inputs.push(new Uint8Array(await d.file.arrayBuffer()));
        }
        progress(0.3);
        const bytes = await buildPdf(inputs, pages);
        check();
        progress(1);
        const thumbOf = (doc: number, index: number) => pdfs[doc].thumbs[index];
        const name =
          s.task === 'pdf-join'
            ? `${stem(first.file.name)}-joined.pdf`
            : s.task === 'pdf-extract'
              ? `${stem(first.file.name)}-pages-${describePages(pages.map((p) => p.index)).replace(/ and |, /g, ',').replace(/ to /g, '-')}.pdf`
              : `${stem(first.file.name)}-edited.pdf`;
        out = {
          blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }),
          name: name.length > 80 ? `${stem(first.file.name)}-pages.pdf` : name,
          detail: plural(pages.length, 'page'),
          thumbs: pages.slice(0, 6).map((p) => thumbOf(p.doc, p.index)).filter((t): t is string => !!t),
        };
      }
    }

    if (cancelled) return;
    const blob = out.blob;
    useStore.getState().setResult({ url: URL.createObjectURL(blob), name: out.name, size: blob.size, duration: 0, detail: out.detail, thumbs: out.thumbs });
    useStore.getState().goTo('done');
    downloadResult();
  } catch (err) {
    if (err instanceof Cancelled || cancelled) return;
    console.error(err);
    lastError = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    const msg = err instanceof Error ? err.message : '';
    const friendly =
      err instanceof PdfReadError || /protected|too big|can’t save|Nothing left/.test(msg)
        ? msg
        : 'Something went wrong while saving. Try again, or try fewer files at once.';
    useStore.getState().setSaveError(friendly);
  }
}

/** One file as it is; several files in one zip. */
async function bundle(files: { name: string; blob: Blob }[], zipName: string, noun: string, thumbs: string[], single: string) {
  if (files.length === 1) {
    const f = files[0];
    return { blob: f.blob, name: f.name, detail: single, thumbs };
  }
  const zip = makeZip(await Promise.all(files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.blob.arrayBuffer()) }))));
  return { blob: new Blob([zip as BlobPart], { type: 'application/zip' }), name: zipName, detail: `${plural(files.length, noun)} in one zip file`, thumbs };
}
