/**
 * Pure range math. A file's edit is described either as one range to KEEP
 * ("Keep only a part") or as ranges to REMOVE ("Remove a part"); both are
 * turned into the list of kept segments that ffmpeg will stitch together.
 */
export interface Range {
  start: number;
  end: number;
}

/** Shortest piece we allow (seconds). Prevents zero-length cuts. */
export const MIN_LENGTH = 0.1;

const EPS = 1e-6;

export const lengthOf = (r: Range) => Math.max(0, r.end - r.start);
export const totalLength = (rs: Range[]) => rs.reduce((sum, r) => sum + lengthOf(r), 0);

/** Clamp to [0, duration] and make sure start < end with at least MIN_LENGTH. */
export function clampRange(r: Range, duration: number): Range {
  let start = Math.min(Math.max(0, r.start), duration);
  let end = Math.min(Math.max(0, r.end), duration);
  if (end < start) [start, end] = [end, start];
  if (end - start < MIN_LENGTH) {
    end = Math.min(duration, start + MIN_LENGTH);
    start = Math.max(0, end - MIN_LENGTH);
  }
  return { start, end };
}

/** Clamp, sort and merge overlapping/touching ranges; drop slivers. */
export function normalize(ranges: Range[], duration: number): Range[] {
  const sorted = ranges
    .map((r) => clampRange(r, duration))
    .filter((r) => lengthOf(r) >= MIN_LENGTH - EPS)
    .sort((a, b) => a.start - b.start);
  const out: Range[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r.start <= last.end + EPS) last.end = Math.max(last.end, r.end);
    else out.push({ ...r });
  }
  return out;
}

/** Everything in [0, duration] that is not removed. Tiny leftovers are dropped. */
export function keptFromRemoved(removed: Range[], duration: number): Range[] {
  const kept: Range[] = [];
  let cursor = 0;
  for (const r of normalize(removed, duration)) {
    if (r.start - cursor >= MIN_LENGTH) kept.push({ start: cursor, end: r.start });
    cursor = Math.max(cursor, r.end);
  }
  if (duration - cursor >= MIN_LENGTH) kept.push({ start: cursor, end: duration });
  return kept;
}

/** Default selection when a task opens, so the user immediately sees what will happen. */
export function defaultKeepRange(duration: number): Range {
  return clampRange({ start: duration * 0.1, end: duration * 0.9 }, duration);
}

export function defaultRemoveRange(duration: number): Range {
  return clampRange({ start: duration * 0.4, end: duration * 0.55 }, duration);
}

/**
 * For "Remove another part": place a new range in the biggest stretch that is
 * still kept, centred, about 15% of the file long (but no longer than the gap).
 * Returns null if there is no room left.
 */
export function suggestNextRemoveRange(removed: Range[], duration: number): Range | null {
  const gaps = keptFromRemoved(removed, duration);
  if (gaps.length === 0) return null;
  const gap = gaps.reduce((a, b) => (lengthOf(b) > lengthOf(a) ? b : a));
  const gapLen = lengthOf(gap);
  if (gapLen < MIN_LENGTH * 3) return null;
  const len = Math.min(duration * 0.15, gapLen * 0.6);
  const mid = (gap.start + gap.end) / 2;
  return clampRange({ start: mid - len / 2, end: mid + len / 2 }, duration);
}

/**
 * Used by "Play result": if time t falls inside a removed stretch, return where
 * playback should jump to (the start of the next kept segment), or null to stop.
 * Returns t unchanged when it's already inside a kept segment.
 */
export function playableTime(t: number, kept: Range[]): number | null {
  for (const r of kept) {
    if (t < r.start - EPS) return r.start;
    if (t < r.end - EPS) return t;
  }
  return null;
}
