/**
 * PDF pages in the browser with pdf.js: count pages, draw small page pictures,
 * and turn pages into photos. The pdf.js support files are served from /pdfjs (copied at install).
 */
import type { PDFDocumentProxy } from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PhotoFormat } from './photoPlan';

const docs = new Map<string, Promise<PDFDocumentProxy>>();
const base = `${import.meta.env.BASE_URL}pdfjs/`;

export class PdfReadError extends Error {}

async function lib() {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
  return pdfjs;
}

export function openPdf(id: string, file: File): Promise<PDFDocumentProxy> {
  let doc = docs.get(id);
  if (!doc) {
    doc = (async () => {
      const pdfjs = await lib();
      const data = new Uint8Array(await file.arrayBuffer());
      try {
        return await pdfjs.getDocument({
          data,
          wasmUrl: `${base}wasm/`,
          standardFontDataUrl: `${base}standard_fonts/`,
          cMapUrl: `${base}cmaps/`,
          iccUrl: `${base}iccs/`,
        }).promise;
      } catch (err) {
        if ((err as Error)?.name === 'PasswordException') {
          throw new PdfReadError('This PDF is locked with a password. Open it in your PDF reader, save a copy without the password, then try again.');
        }
        throw new PdfReadError('We couldn’t read this PDF. It may be damaged.');
      }
    })();
    docs.set(id, doc);
    doc.catch(() => docs.delete(id));
  }
  return doc;
}

export function forgetPdfs() {
  docs.forEach((d) => d.then((x) => x.loadingTask.destroy()).catch(() => {}));
  docs.clear();
}

async function drawPage(id: string, file: File, index: number, width: number | null, scale: number) {
  const doc = await openPdf(id, file);
  const page = await doc.getPage(index + 1);
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: width ? width / base.width : scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  page.cleanup();
  return canvas;
}

/** A small picture of one page, as a data URL. */
export async function pageThumb(id: string, file: File, index: number, width = 200): Promise<string> {
  const c = await drawPage(id, file, index, width, 1);
  const url = c.toDataURL('image/jpeg', 0.8);
  c.width = c.height = 0;
  return url;
}

/** One page as a photo. scale 2 ≈ 144 dots per inch: sharp on screens and fine for printing small. */
export async function pageImage(id: string, file: File, index: number, format: PhotoFormat, scale: number): Promise<Blob> {
  const c = await drawPage(id, file, index, null, scale);
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, mime, 0.9));
  c.width = c.height = 0;
  if (!blob) throw new Error('This page is too big to turn into a photo. Pick Normal instead of Sharp.');
  return blob;
}
