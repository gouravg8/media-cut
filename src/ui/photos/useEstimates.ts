import { useEffect, useState } from 'react';
import type { Photo } from '../../model/store';
import { savedPhoto } from '../saveDocs';

/**
 * Real new file sizes: each photo is actually saved in the background with the chosen settings,
 * one after another, and measured. Starts again when the settings change.
 */
export function useEstimates(photos: Photo[], settings: string, enabled: boolean): Record<string, number> {
  const [sizes, setSizes] = useState<Record<string, number>>({});
  const ids = photos.map((p) => p.id).join();

  useEffect(() => {
    setSizes({});
    if (!enabled) return;
    let stop = false;
    const timer = setTimeout(async () => {
      for (const p of photos) {
        if (stop) return;
        try {
          const blob = await savedPhoto(p);
          if (!stop) setSizes((s) => ({ ...s, [p.id]: blob.size }));
        } catch {
          // The Save step reports problems; here the size simply stays unknown.
        }
      }
    }, 250);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, enabled, ids]);

  return sizes;
}
