/**
 * Pure rules for the photo tools: what kind of file it is, sizes, crops and names.
 * No browser APIs here, so all of it is unit-tested.
 */

export type Kind = 'media' | 'photo' | 'pdf';
export type PhotoFormat = 'jpg' | 'png' | 'webp';
export type Rotation = 0 | 90 | 180 | 270;
export type Aspect = 'free' | 'square' | 'wide' | 'tall';

/** A crop box as fractions (0..1) of the photo after it has been turned. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const PHOTO_FORMATS: Record<PhotoFormat, { label: string; hint: string; mime: string; ext: string }> = {
  jpg: { label: 'JPG photo', hint: 'Opens on every phone and computer', mime: 'image/jpeg', ext: 'jpg' },
  png: { label: 'PNG picture', hint: 'Sharp edges, good for screenshots, bigger files', mime: 'image/png', ext: 'png' },
  webp: { label: 'WebP photo', hint: 'Smallest files, good for websites', mime: 'image/webp', ext: 'webp' },
};

export const ASPECTS: Record<Aspect, { label: string; ratio: number | null }> = {
  free: { label: 'Free', ratio: null },
  square: { label: 'Square', ratio: 1 },
  wide: { label: 'Wide', ratio: 16 / 9 },
  tall: { label: 'Tall', ratio: 4 / 5 },
};

export type SmallerPreset = 'email' | 'print' | 'tiny';
export const SMALLER_PRESETS: Record<SmallerPreset, { label: string; hint: string; maxSide: number; quality: number }> = {
  email: { label: 'For email or chat', hint: 'Small, still looks sharp on a phone', maxSide: 1600, quality: 0.78 },
  print: { label: 'For printing', hint: 'Bigger, keeps the detail', maxSide: 3600, quality: 0.88 },
  tiny: { label: 'As small as possible', hint: 'Smallest, may look a little soft', maxSide: 1080, quality: 0.6 },
};

export type ResizePreset = 'small' | 'medium' | 'large' | 'custom';
export const RESIZE_PRESETS: Record<Exclude<ResizePreset, 'custom'>, { label: string; hint: string; width: number }> = {
  small: { label: 'Small', hint: '800 pixels wide, for forms and profile pictures', width: 800 },
  medium: { label: 'Medium', hint: '1600 pixels wide, for websites and email', width: 1600 },
  large: { label: 'Large', hint: '2560 pixels wide, for big screens', width: 2560 },
};

const ext = (name: string) => name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? '';

export const isHeic = (f: { name: string; type: string }) => /heic|heif/i.test(f.type) || ['heic', 'heif'].includes(ext(f.name));
export const isPdf = (f: { name: string; type: string }) => f.type === 'application/pdf' || ext(f.name) === 'pdf';
export const isPhoto = (f: { name: string; type: string }) =>
  isHeic(f) || f.type.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'].includes(ext(f.name));

export function fileKind(f: { name: string; type: string }): Kind {
  if (isPdf(f)) return 'pdf';
  if (isPhoto(f)) return 'photo';
  return 'media';
}

/** The type a photo is saved as unless the user picks another: keep PNG and WebP, everything else becomes JPG. */
export function defaultPhotoFormat(f: { name: string; type: string }): PhotoFormat {
  const e = ext(f.name);
  if (e === 'png' || f.type === 'image/png') return 'png';
  if (e === 'webp' || f.type === 'image/webp') return 'webp';
  return 'jpg';
}

/** The photo's own type, for "HEIC → JPG" style labels. */
export function photoTypeLabel(f: { name: string }): string {
  const e = ext(f.name);
  return e === 'jpeg' ? 'JPG' : e.toUpperCase() || 'Photo';
}

export const rotatedSize = (w: number, h: number, r: Rotation) => (r % 180 === 0 ? { w, h } : { w: h, h: w });

/** Shrink so the longest side is at most maxSide. Never makes a photo bigger. */
export function fitWithin(w: number, h: number, maxSide: number) {
  const k = Math.min(1, maxSide / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

/** Shrink to a width, keeping the shape. Never makes a photo bigger. */
export function fitWidth(w: number, h: number, width: number) {
  const k = Math.min(1, width / w);
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

/** The biggest box of the given shape, centred on a w×h photo. Free = the whole photo. */
export function centeredCrop(w: number, h: number, aspect: Aspect): Rect {
  const ratio = ASPECTS[aspect].ratio;
  if (!ratio) return { x: 0, y: 0, w: 1, h: 1 };
  let cw = w;
  let ch = w / ratio;
  if (ch > h) {
    ch = h;
    cw = h * ratio;
  }
  return { x: (w - cw) / 2 / w, y: (h - ch) / 2 / h, w: cw / w, h: ch / h };
}

/** Pixel size of a crop box on a w×h photo. */
export const cropPixels = (w: number, h: number, c: Rect | null) => ({
  w: Math.max(1, Math.round((c?.w ?? 1) * w)),
  h: Math.max(1, Math.round((c?.h ?? 1) * h)),
});

export type Corner = 'nw' | 'ne' | 'sw' | 'se';

/**
 * Move one corner of a crop box to (px, py), in fractions of the photo.
 * Keeps the shape for fixed aspects, a minimum size, and the box inside the photo.
 */
export function dragCorner(c: Rect, corner: Corner, px: number, py: number, w: number, h: number, aspect: Aspect): Rect {
  const min = 0.05;
  // The corner opposite the one being dragged stays put.
  const ax = corner === 'nw' || corner === 'sw' ? c.x + c.w : c.x;
  const ay = corner === 'nw' || corner === 'ne' ? c.y + c.h : c.y;
  const dirX = corner === 'nw' || corner === 'sw' ? -1 : 1;
  const dirY = corner === 'nw' || corner === 'ne' ? -1 : 1;
  const maxW = dirX < 0 ? ax : 1 - ax;
  const maxH = dirY < 0 ? ay : 1 - ay;
  let nw = Math.min(Math.max((px - ax) * dirX, min), maxW);
  let nh = Math.min(Math.max((py - ay) * dirY, min), maxH);
  const ratio = ASPECTS[aspect].ratio;
  if (ratio) {
    // Work in pixels so "square" really is square on a non-square photo.
    const r = ratio * (h / w); // width fraction per height fraction
    if (nw / nh > r) nw = nh * r;
    else nh = nw / r;
    if (nw > maxW) { nw = maxW; nh = nw / r; }
    if (nh > maxH) { nh = maxH; nw = nh * r; }
  }
  return { x: dirX < 0 ? ax - nw : ax, y: dirY < 0 ? ay - nh : ay, w: nw, h: nh };
}

/** Move the whole crop box by (dx, dy), keeping it inside the photo. */
export function moveCrop(c: Rect, dx: number, dy: number): Rect {
  return { ...c, x: Math.min(Math.max(c.x + dx, 0), 1 - c.w), y: Math.min(Math.max(c.y + dy, 0), 1 - c.h) };
}

/** After turning a photo a quarter turn, the crop box turns with it. */
export function rotateCrop(c: Rect, quarterTurnsClockwise: number): Rect {
  let r = c;
  for (let i = 0; i < ((quarterTurnsClockwise % 4) + 4) % 4; i++) r = { x: 1 - r.y - r.h, y: r.x, w: r.h, h: r.w };
  return r;
}

export const turn = (r: Rotation, delta: 90 | -90): Rotation => ((((r + delta) % 360) + 360) % 360) as Rotation;

/** "IMG_2041.heic" + jpg + "smaller" → "IMG_2041-smaller.jpg". With no suffix only the type changes. */
export function photoName(name: string, format: PhotoFormat, suffix?: string): string {
  const dot = name.lastIndexOf('.');
  const stem = (dot > 0 ? name.slice(0, dot) : name) || 'photo';
  return `${stem}${suffix ? `-${suffix}` : ''}.${PHOTO_FORMATS[format].ext}`;
}

/** Names inside a zip must be unique: "a.jpg", "a.jpg" → "a.jpg", "a-2.jpg". */
export function uniqueNames(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((n) => {
    const k = n.toLowerCase();
    const count = (seen.get(k) ?? 0) + 1;
    seen.set(k, count);
    if (count === 1) return n;
    const dot = n.lastIndexOf('.');
    return dot > 0 ? `${n.slice(0, dot)}-${count}${n.slice(dot)}` : `${n}-${count}`;
  });
}

/** A4 page in points, turned to match the photo, with the photo fitted inside a margin. */
export function pdfPageFor(w: number, h: number, margin = 28) {
  const [pw, ph] = w > h ? [841.89, 595.28] : [595.28, 841.89];
  const k = Math.min((pw - 2 * margin) / w, (ph - 2 * margin) / h);
  const iw = w * k;
  const ih = h * k;
  return { pageW: pw, pageH: ph, x: (pw - iw) / 2, y: (ph - ih) / 2, w: iw, h: ih };
}
