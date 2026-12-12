import { useLayoutEffect, useRef } from 'react';

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Turn angles that always go the short way round.
 * Stored turns wrap (270 → 0), which would make a picture spin back three quarters;
 * this keeps a running angle per key so it turns one more quarter instead.
 */
export function useSpin() {
  const last = useRef(new Map<string, number>());
  return (key: string, deg: number) => {
    const prev = last.current.get(key);
    const next = prev === undefined ? deg : prev + ((((deg - prev) % 360) + 540) % 360) - 180;
    last.current.set(key, next);
    return next;
  };
}

/**
 * Slide reordered items into their new place instead of jumping.
 * Put the returned ref on the list and `data-flip={key}` on each item.
 */
export function useFlip<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const was = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;
    const box = list.getBoundingClientRect();
    const now = new Map<string, { x: number; y: number }>();
    const reduce = still();
    for (const item of list.querySelectorAll<HTMLElement>('[data-flip]')) {
      item.getAnimations().forEach((a) => a.id === 'flip' && a.cancel());
      const r = item.getBoundingClientRect();
      const at = { x: r.left - box.left, y: r.top - box.top };
      const old = was.current.get(item.dataset.flip!);
      if (old && !reduce) {
        const dx = old.x - at.x;
        const dy = old.y - at.y;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          const a = item.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 320, easing: EASE });
          a.id = 'flip';
        }
      }
      now.set(item.dataset.flip!, at);
    }
    was.current = now;
  });
  return ref;
}
