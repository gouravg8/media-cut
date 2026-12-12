/**
 * Reads the hidden details a phone or camera writes into a JPG photo (EXIF):
 * where it was taken, which camera took it and when. Only what's needed to show the user
 * what "Remove hidden details" will take out. Saving through a canvas drops all of it.
 */

export interface PhotoDetails {
  location: boolean;
  camera: string | null;
  /** "2026:03:14 09:26:53" as written by the camera */
  date: string | null;
}

const TAG_MAKE = 0x010f;
const TAG_MODEL = 0x0110;
const TAG_EXIF_IFD = 0x8769;
const TAG_GPS_IFD = 0x8825;
const TAG_DATE_ORIGINAL = 0x9003;
const TAG_DATE = 0x0132;

/** Returns null when the file isn't a JPG or has no EXIF block. */
export function readExif(bytes: Uint8Array): PhotoDetails | null {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let p = 2;
  while (p + 4 <= bytes.length) {
    if (bytes[p] !== 0xff) return null;
    const marker = bytes[p + 1];
    if (marker === 0xda || marker === 0xd9) return null; // image data starts: no EXIF before it
    const len = (bytes[p + 2] << 8) | bytes[p + 3];
    if (marker === 0xe1 && isExifHeader(bytes, p + 4)) return parseTiff(bytes, p + 10, Math.min(bytes.length, p + 2 + len));
    p += 2 + len;
  }
  return null;
}

const isExifHeader = (b: Uint8Array, at: number) =>
  b[at] === 0x45 && b[at + 1] === 0x78 && b[at + 2] === 0x69 && b[at + 3] === 0x66 && b[at + 4] === 0 && b[at + 5] === 0;

function parseTiff(b: Uint8Array, start: number, end: number): PhotoDetails | null {
  const little = b[start] === 0x49 && b[start + 1] === 0x49;
  if (!little && !(b[start] === 0x4d && b[start + 1] === 0x4d)) return null;
  const u16 = (o: number) => (o + 2 > end - start ? 0 : little ? b[start + o] | (b[start + o + 1] << 8) : (b[start + o] << 8) | b[start + o + 1]);
  const u32 = (o: number) =>
    o + 4 > end - start
      ? 0
      : (little
          ? b[start + o] | (b[start + o + 1] << 8) | (b[start + o + 2] << 16) | (b[start + o + 3] << 24)
          : (b[start + o] << 24) | (b[start + o + 1] << 16) | (b[start + o + 2] << 8) | b[start + o + 3]) >>> 0;

  type Entry = { tag: number; type: number; count: number; valueAt: number };
  const entries = (ifd: number): Entry[] => {
    const n = u16(ifd);
    const out: Entry[] = [];
    for (let i = 0; i < n && i < 500; i++) {
      const at = ifd + 2 + i * 12;
      const type = u16(at + 2);
      const count = u32(at + 4);
      const size = ([0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8][type] ?? 1) * count;
      out.push({ tag: u16(at), type, count, valueAt: size <= 4 ? at + 8 : u32(at + 8) });
    }
    return out;
  };
  const ascii = (e: Entry | undefined) => {
    if (!e || e.type !== 2) return null;
    let s = '';
    for (let i = 0; i < e.count && start + e.valueAt + i < end; i++) {
      const c = b[start + e.valueAt + i];
      if (c === 0) break;
      s += String.fromCharCode(c);
    }
    return s.trim() || null;
  };

  const ifd0 = entries(u32(4));
  const find = (list: Entry[], tag: number) => list.find((e) => e.tag === tag);
  const make = ascii(find(ifd0, TAG_MAKE));
  const model = ascii(find(ifd0, TAG_MODEL));
  const exifPtr = find(ifd0, TAG_EXIF_IFD);
  const exif = exifPtr ? entries(u32(exifPtr.valueAt)) : [];
  const gpsPtr = find(ifd0, TAG_GPS_IFD);
  // A GPS block with latitude (tag 2) means the place is in the photo.
  const location = !!gpsPtr && entries(u32(gpsPtr.valueAt)).some((e) => e.tag === 2 && e.count > 0);
  const camera = model ? (make && !model.toLowerCase().startsWith(make.toLowerCase().split(' ')[0]) ? `${make} ${model}` : model) : make;

  return { location, camera, date: ascii(find(exif, TAG_DATE_ORIGINAL)) ?? ascii(find(ifd0, TAG_DATE)) };
}

/** "2026:03:14 09:26:53" → "14 Mar 2026" */
export function formatExifDate(d: string): string {
  const m = d.match(/^(\d{4}):(\d{2}):(\d{2})/);
  if (!m) return d;
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m[2] - 1];
  return month ? `${+m[3]} ${month} ${m[1]}` : d;
}
