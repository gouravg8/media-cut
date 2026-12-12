/** Several files in one download. Photos and PDFs are already compressed, so they are stored as they are. */
import { zipSync } from 'fflate';
import { uniqueNames } from './photoPlan';

export function makeZip(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const names = uniqueNames(files.map((f) => f.name));
  return zipSync(Object.fromEntries(files.map((f, i) => [names[i], [f.data, { level: 0 }]])));
}
