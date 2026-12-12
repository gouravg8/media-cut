/**
 * Remembers the cuts (never the media) for each file in the browser's own storage,
 * so re-opening the same file offers "Continue where you left off".
 */
import { del, get, set } from 'idb-keyval';
import type { FormatId } from '../engine/formats';
import type { Range } from './edits';
import { useStore, type MediaTask } from './store';

export interface SavedEdit {
  task: Exclude<MediaTask, 'join'>;
  keep: Range | null;
  removed: Range[];
  format: FormatId;
  smaller: boolean;
  savedAt: number;
}

/** Same name + size + modified time ≈ same file. */
export const fileKey = (f: File) => `edit:v1:${f.name}:${f.size}:${f.lastModified}`;

export const loadSaved = (f: File) => get<SavedEdit>(fileKey(f)).catch(() => undefined);
export const forget = (f: File) => del(fileKey(f)).catch(() => {});

export function startAutosave() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return useStore.subscribe((s, prev) => {
    if (s.kind !== 'media' || s.step !== 'edit' || !s.task || s.task === 'join' || !s.sources[0]) return;
    const task = s.task as Exclude<MediaTask, 'join'>;
    const changed =
      s.task !== prev.task || s.keep !== prev.keep || s.removed !== prev.removed || s.format !== prev.format || s.smaller !== prev.smaller;
    if (!changed) return;
    clearTimeout(timer);
    const file = s.sources[0].file;
    const saved: SavedEdit = { task, keep: s.keep, removed: s.removed, format: s.format, smaller: s.smaller, savedAt: Date.now() };
    timer = setTimeout(() => set(fileKey(file), saved).catch(() => {}), 400);
  });
}
