/**
 * Photos in the browser: read any photo (including iPhone HEIC), then draw it turned,
 * cropped and resized onto a canvas and save it as JPG, PNG or WebP.
 * Drawing through a canvas also leaves out the hidden details (EXIF) the camera wrote.
 */
import { PHOTO_FORMATS, cropPixels, fitWidth, fitWithin, isHeic, pdfPageFor, rotatedSize, type PhotoFormat, type Rect, type Rotation } from './photoPlan';
import { readExif, type PhotoDetails } from './exif';

const bitmaps = new Map<string, ImageBitmap>();

export interface DecodedPhoto {
  width: number;
  height: number;
  /** Object URL of something every browser can show (HEIC is converted to JPG first) */
  preview: string;
  /** Small JPG for lists, as a data URL */
  thumb: string;
  details: PhotoDetails | null;
}

export async function decodePhoto(id: string, file: File): Promise<DecodedPhoto> {
  let blob: Blob = file;
  if (isHeic(file)) {
    const heic2any = (await import('heic2any')).default;
    const out = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
    blob = Array.isArray(out) ? out[0] : out;
  }
  const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  bitmaps.set(id, bmp);
  const head = new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer());
  return { width: bmp.width, height: bmp.height, preview: URL.createObjectURL(blob), thumb: await thumbOf(bmp), details: readExif(head) };
}

export function forgetPhotos() {
  bitmaps.forEach((b) => b.close());
  bitmaps.clear();
}

async function thumbOf(bmp: ImageBitmap): Promise<string> {
  const { w, h } = fitWithin(bmp.width, bmp.height, 320);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.8);
}

export interface RenderOptions {
  rotate: Rotation;
  crop: Rect | null;
  /** Longest side at most this many pixels */
  maxSide?: number;
  /** Width at most this many pixels */
  width?: number;
  format: PhotoFormat;
  quality?: number;
}

/** The final pixel size, without drawing anything. */
export function outputSize(w: number, h: number, o: Pick<RenderOptions, 'rotate' | 'crop' | 'maxSide' | 'width'>) {
  const r = rotatedSize(w, h, o.rotate);
  const c = cropPixels(r.w, r.h, o.crop);
  if (o.width) return fitWidth(c.w, c.h, o.width);
  if (o.maxSide) return fitWithin(c.w, c.h, o.maxSide);
  return c;
}

export async function renderPhoto(id: string, o: RenderOptions): Promise<Blob> {
  const bmp = bitmaps.get(id);
  if (!bmp) throw new Error('This photo is no longer open');
  const r = rotatedSize(bmp.width, bmp.height, o.rotate);
  const crop = o.crop ?? { x: 0, y: 0, w: 1, h: 1 };
  const cw = crop.w * r.w;
  const ch = crop.h * r.h;
  const out = outputSize(bmp.width, bmp.height, o);

  const canvas = document.createElement('canvas');
  canvas.width = out.w;
  canvas.height = out.h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  if (o.format === 'jpg') {
    // JPG has no see-through parts: put transparent PNGs on white, not black.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out.w, out.h);
  }
  ctx.scale(out.w / cw, out.h / ch);
  ctx.translate(-crop.x * r.w, -crop.y * r.h);
  if (o.rotate === 90) { ctx.translate(r.w, 0); ctx.rotate(Math.PI / 2); }
  if (o.rotate === 180) { ctx.translate(r.w, r.h); ctx.rotate(Math.PI); }
  if (o.rotate === 270) { ctx.translate(0, r.h); ctx.rotate(-Math.PI / 2); }
  ctx.drawImage(bmp, 0, 0);

  const mime = PHOTO_FORMATS[o.format].mime;
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, mime, o.quality ?? 0.92));
  canvas.width = canvas.height = 0; // let the browser free the memory now
  if (!blob) throw new Error('This photo is too big for your browser. Try a smaller size.');
  if (blob.type !== mime) throw new Error(`This browser can’t save ${PHOTO_FORMATS[o.format].label}s. Pick JPG photo instead.`);
  return blob;
}

/** One photo per A4 page, turned to match each photo. */
export async function photosToPdf(items: { id: string; rotate: Rotation; crop: Rect | null }[], onProgress: (p: number) => void, cancelled: () => boolean) {
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  for (let i = 0; i < items.length; i++) {
    if (cancelled()) throw new Error('cancelled');
    const it = items[i];
    const blob = await renderPhoto(it.id, { rotate: it.rotate, crop: it.crop, maxSide: 2400, format: 'jpg', quality: 0.85 });
    const img = await doc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    const p = pdfPageFor(img.width, img.height);
    doc.addPage([p.pageW, p.pageH]).drawImage(img, { x: p.x, y: p.y, width: p.w, height: p.h });
    onProgress((i + 1) / items.length);
  }
  return doc.save();
}
