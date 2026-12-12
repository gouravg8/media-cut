import { describe, expect, it } from 'vitest';
import {
  clampRange, keptFromRemoved, normalize, playableTime, suggestNextRemoveRange, totalLength, MIN_LENGTH,
} from '../src/model/edits';

describe('edits', () => {
  it('removing 1:20–1:48 from 4:10 leaves 3:42', () => {
    const kept = keptFromRemoved([{ start: 80, end: 108 }], 250);
    expect(kept).toEqual([{ start: 0, end: 80 }, { start: 108, end: 250 }]);
    expect(totalLength(kept)).toBe(222);
  });
  it('merges overlapping removals and ignores order', () => {
    const kept = keptFromRemoved([{ start: 50, end: 60 }, { start: 10, end: 20 }, { start: 15, end: 30 }], 100);
    expect(kept).toEqual([{ start: 0, end: 10 }, { start: 30, end: 50 }, { start: 60, end: 100 }]);
  });
  it('removing from the very start or end leaves no empty pieces', () => {
    expect(keptFromRemoved([{ start: 0, end: 10 }, { start: 90, end: 100 }], 100)).toEqual([{ start: 10, end: 90 }]);
  });
  it('removing everything leaves nothing', () => {
    expect(keptFromRemoved([{ start: 0, end: 100 }], 100)).toEqual([]);
  });
  it('drops slivers shorter than the minimum', () => {
    expect(keptFromRemoved([{ start: 0.05, end: 100 }], 100)).toEqual([]);
  });
  it('clamps ranges into the file and fixes reversed handles', () => {
    expect(clampRange({ start: -5, end: 500 }, 100)).toEqual({ start: 0, end: 100 });
    expect(clampRange({ start: 40, end: 20 }, 100)).toEqual({ start: 20, end: 40 });
    const tiny = clampRange({ start: 100, end: 100 }, 100);
    expect(tiny.end - tiny.start).toBeCloseTo(MIN_LENGTH);
  });
  it('normalize merges touching ranges', () => {
    expect(normalize([{ start: 0, end: 5 }, { start: 5, end: 8 }], 10)).toEqual([{ start: 0, end: 8 }]);
  });
  it('suggests the next removal inside the biggest kept stretch', () => {
    const next = suggestNextRemoveRange([{ start: 0, end: 50 }], 100)!;
    expect(next.start).toBeGreaterThan(50);
    expect(next.end).toBeLessThan(100);
    expect(suggestNextRemoveRange([{ start: 0, end: 100 }], 100)).toBeNull();
  });
  it('play result skips removed stretches', () => {
    const kept = [{ start: 0, end: 80 }, { start: 108, end: 250 }];
    expect(playableTime(10, kept)).toBe(10);
    expect(playableTime(90, kept)).toBe(108);
    expect(playableTime(250, kept)).toBeNull();
  });
});
