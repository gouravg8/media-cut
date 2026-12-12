import { describe, expect, it } from 'vitest';
import { formatClock, formatLength, formatSize } from '../src/lib/time';

describe('time formatting', () => {
  it('formats clock times', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(80)).toBe('1:20');
    expect(formatClock(3723)).toBe('1:02:03');
    expect(formatClock(5.34, true)).toBe('0:05.3');
    expect(formatClock(59.99, true)).toBe('1:00.0');
  });
  it('formats lengths in plain words', () => {
    expect(formatLength(222)).toBe('3 min 42 sec');
    expect(formatLength(28)).toBe('28 sec');
    expect(formatLength(120)).toBe('2 min');
    expect(formatLength(3720)).toBe('1 hr 2 min');
    expect(formatLength(4.25)).toBe('4.3 sec');
    expect(formatLength(3)).toBe('3 sec');
  });
  it('formats sizes', () => {
    expect(formatSize(52_000_000)).toBe('52 MB');
    expect(formatSize(1_500_000)).toBe('1.5 MB');
    expect(formatSize(2_100_000_000)).toBe('2.1 GB');
  });
});
