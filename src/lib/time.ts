/** Plain-language time & size formatting for everyday users. */

/** 80 → "1:20", 3723 → "1:02:03". withTenths adds ".5" style precision. */
export function formatClock(seconds: number, withTenths = false): string {
  const s = Math.max(0, seconds);
  const total = withTenths ? Math.round(s * 10) / 10 : Math.floor(s + 1e-6);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const secStr = withTenths
    ? sec.toFixed(1).padStart(4, '0')
    : String(Math.floor(sec)).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${secStr}` : `${m}:${secStr}`;
}

/** 222 → "3 min 42 sec", 28 → "28 sec", 3720 → "1 hr 2 min", 0.4 → "0.4 sec" */
export function formatLength(seconds: number): string {
  const s = Math.max(0, seconds);
  if (s < 10) {
    const r = Math.round(s * 10) / 10;
    return `${Number.isInteger(r) ? r : r.toFixed(1)} sec`;
  }
  const total = Math.round(s);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  if (h > 0) return m > 0 ? `${h} hr ${m} min` : `${h} hr`;
  if (m > 0) return sec > 0 ? `${m} min ${sec} sec` : `${m} min`;
  return `${sec} sec`;
}

/** 52_000_000 → "52 MB" */
export function formatSize(bytes: number): string {
  if (bytes < 1000) return `${bytes} bytes`;
  const units = ['KB', 'MB', 'GB'];
  let v = bytes / 1000;
  let i = 0;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${v >= 10 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}
