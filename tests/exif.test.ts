import { describe, expect, it } from 'vitest';
import { formatExifDate, readExif } from '../src/engine/exif';

/** A tiny little-endian JPEG with an EXIF block: Make, Model, GPS latitude, DateTimeOriginal. */
function jpegWithExif({ gps = true } = {}): Uint8Array {
  const t: number[] = [];
  const u16 = (v: number) => t.push(v & 255, v >> 8);
  const u32 = (v: number) => t.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24);
  const str = (s: string) => [...s].map((c) => c.charCodeAt(0)).concat(0);
  const make = str('Apple');
  const model = str('iPhone 15');
  const date = str('2026:03:14 09:26:53');

  // Layout (offsets from TIFF start): header 8 | IFD0 | ExifIFD | GPS IFD | strings
  const ifd0Count = gps ? 4 : 3;
  const ifd0 = 8;
  const exifIfd = ifd0 + 2 + ifd0Count * 12 + 4;
  const gpsIfd = exifIfd + 2 + 12 + 4;
  const data = gpsIfd + 2 + 12 + 4;
  const makeAt = data;
  const modelAt = makeAt + make.length;
  const dateAt = modelAt + model.length;
  const rationalAt = dateAt + date.length;

  t.push(0x49, 0x49); u16(42); u32(ifd0);
  u16(ifd0Count);
  u16(0x010f); u16(2); u32(make.length); u32(makeAt);
  u16(0x0110); u16(2); u32(model.length); u32(modelAt);
  u16(0x8769); u16(4); u32(1); u32(exifIfd);
  if (gps) { u16(0x8825); u16(4); u32(1); u32(gpsIfd); }
  u32(0);
  u16(1); u16(0x9003); u16(2); u32(date.length); u32(dateAt); u32(0);
  u16(1); u16(2); u16(5); u32(3); u32(rationalAt); u32(0);
  while (t.length < data) t.push(0);
  t.push(...make, ...model, ...date);
  for (let i = 0; i < 6; i++) u32(1);

  const app1 = [0x45, 0x78, 0x69, 0x66, 0, 0, ...t];
  const len = app1.length + 2;
  return new Uint8Array([0xff, 0xd8, 0xff, 0xe1, len >> 8, len & 255, ...app1, 0xff, 0xda, 0, 2, 0xff, 0xd9]);
}

describe('hidden photo details', () => {
  it('finds the place, the camera and the date', () => {
    expect(readExif(jpegWithExif())).toEqual({ location: true, camera: 'Apple iPhone 15', date: '2026:03:14 09:26:53' });
  });

  it('knows when there is no place in the photo', () => {
    expect(readExif(jpegWithExif({ gps: false }))?.location).toBe(false);
  });

  it('returns nothing for files without EXIF', () => {
    expect(readExif(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBeNull();
    expect(readExif(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2]))).toBeNull();
  });

  it('writes the date the way people say it', () => {
    expect(formatExifDate('2026:03:14 09:26:53')).toBe('14 Mar 2026');
  });
});
