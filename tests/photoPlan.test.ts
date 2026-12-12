import { describe, expect, it } from 'vitest';
import {
  centeredCrop, cropPixels, defaultPhotoFormat, dragCorner, fileKind, fitWidth, fitWithin, moveCrop, pdfPageFor, photoName,
  rotateCrop, rotatedSize, turn, uniqueNames,
} from '../src/engine/photoPlan';

const f = (name: string, type = '') => ({ name, type });

describe('what kind of file it is', () => {
  it('sorts files into media, photo and pdf', () => {
    expect(fileKind(f('a.mp4', 'video/mp4'))).toBe('media');
    expect(fileKind(f('a.mp3', 'audio/mpeg'))).toBe('media');
    expect(fileKind(f('IMG_2041.HEIC'))).toBe('photo'); // iPhone photos often come with no type
    expect(fileKind(f('a.jpg', 'image/jpeg'))).toBe('photo');
    expect(fileKind(f('lease.PDF'))).toBe('pdf');
    expect(fileKind(f('x.pdf', 'application/pdf'))).toBe('pdf');
  });

  it('keeps PNG and WebP, turns everything else into JPG', () => {
    expect(defaultPhotoFormat(f('a.png'))).toBe('png');
    expect(defaultPhotoFormat(f('a.webp'))).toBe('webp');
    expect(defaultPhotoFormat(f('a.heic'))).toBe('jpg');
    expect(defaultPhotoFormat(f('a.jpeg'))).toBe('jpg');
  });
});

describe('sizes', () => {
  it('never makes a photo bigger', () => {
    expect(fitWithin(4032, 3024, 1600)).toEqual({ w: 1600, h: 1200 });
    expect(fitWithin(3024, 4032, 1600)).toEqual({ w: 1200, h: 1600 });
    expect(fitWithin(800, 600, 1600)).toEqual({ w: 800, h: 600 });
    expect(fitWidth(4032, 3024, 800)).toEqual({ w: 800, h: 600 });
    expect(fitWidth(640, 480, 800)).toEqual({ w: 640, h: 480 });
  });

  it('swaps width and height for a quarter turn', () => {
    expect(rotatedSize(4032, 3024, 90)).toEqual({ w: 3024, h: 4032 });
    expect(rotatedSize(4032, 3024, 180)).toEqual({ w: 4032, h: 3024 });
    expect(turn(0, -90)).toBe(270);
    expect(turn(270, 90)).toBe(0);
  });
});

describe('crop box', () => {
  it('square on a wide photo is the full height, centred', () => {
    const c = centeredCrop(4000, 3000, 'square');
    expect(cropPixels(4000, 3000, c)).toEqual({ w: 3000, h: 3000 });
    expect(c.x).toBeCloseTo(0.125);
    expect(c.y).toBe(0);
    expect(centeredCrop(4000, 3000, 'free')).toEqual({ x: 0, y: 0, w: 1, h: 1 });
  });

  it('dragging a corner keeps the shape and stays inside the photo', () => {
    const start = centeredCrop(4000, 3000, 'square');
    const c = dragCorner(start, 'se', 0.6, 0.5, 4000, 3000, 'square');
    const px = cropPixels(4000, 3000, c);
    expect(Math.abs(px.w - px.h)).toBeLessThanOrEqual(1);
    expect(c.x).toBeCloseTo(start.x); // the opposite corner did not move
    const big = dragCorner(start, 'se', 5, 5, 4000, 3000, 'free');
    expect(big.x + big.w).toBeLessThanOrEqual(1);
    expect(big.y + big.h).toBeLessThanOrEqual(1);
  });

  it('moving the box stops at the edges', () => {
    expect(moveCrop({ x: 0.5, y: 0.5, w: 0.4, h: 0.4 }, 0.5, -1)).toEqual({ x: 0.6, y: 0, w: 0.4, h: 0.4 });
  });

  it('turns with the photo', () => {
    // top-left quarter → after a clockwise turn it is the top-right quarter
    expect(rotateCrop({ x: 0, y: 0, w: 0.5, h: 0.5 }, 1)).toEqual({ x: 0.5, y: 0, w: 0.5, h: 0.5 });
    expect(rotateCrop({ x: 0.1, y: 0.2, w: 0.3, h: 0.4 }, 4)).toEqual({ x: 0.1, y: 0.2, w: 0.3, h: 0.4 });
  });
});

describe('names', () => {
  it('names the new photo after the old one', () => {
    expect(photoName('IMG_2041.heic', 'jpg', 'smaller')).toBe('IMG_2041-smaller.jpg');
    expect(photoName('IMG_2041.heic', 'jpg')).toBe('IMG_2041.jpg');
  });

  it('never repeats a name inside a zip', () => {
    expect(uniqueNames(['a.jpg', 'b.jpg', 'A.jpg', 'a.jpg'])).toEqual(['a.jpg', 'b.jpg', 'A-2.jpg', 'a-3.jpg']);
  });

  it('fits a photo on an A4 page turned the same way', () => {
    const wide = pdfPageFor(4000, 3000);
    expect(wide.pageW).toBeGreaterThan(wide.pageH);
    expect(wide.w / wide.h).toBeCloseTo(4 / 3);
    expect(wide.x).toBeGreaterThanOrEqual(28);
  });
});
