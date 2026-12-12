/** Plain-language helpers for picking PDF pages. Pure, so they are unit-tested. */

/** "1-3, 8" with 10 pages → [0, 1, 2, 7]. Returns an error message for typos or pages that don't exist. */
export function parsePageList(text: string, count: number): number[] | { error: string } {
  const out: number[] = [];
  const parts = text.replace(/\s*(?:-|–|\bto\b)\s*/gi, '-').split(/[\s,;]+/).filter(Boolean);
  for (const part of parts) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) return { error: `“${part}” isn’t a page number. Write pages like 1-3, 8` };
    const a = +m[1];
    const b = m[2] ? +m[2] : a;
    if (a < 1 || b < 1 || a > count || b > count) return { error: `This PDF has pages 1 to ${count}` };
    const [lo, hi] = a <= b ? [a, b] : [b, a];
    for (let i = lo; i <= hi; i++) if (!out.includes(i - 1)) out.push(i - 1);
  }
  return out.sort((x, y) => x - y);
}

/** [3, 4, 10] (0-based) → "4, 5 and 11"; [2, 3, 4, 5, 6] → "3 to 7" */
export function describePages(indices: number[]): string {
  const sorted = [...new Set(indices)].sort((a, b) => a - b).map((i) => i + 1);
  const runs: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    if (j - i >= 2) runs.push(`${sorted[i]} to ${sorted[j]}`);
    else for (let k = i; k <= j; k++) runs.push(String(sorted[k]));
    i = j + 1;
  }
  if (runs.length <= 1) return runs.join('');
  return `${runs.slice(0, -1).join(', ')} and ${runs.at(-1)}`;
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
