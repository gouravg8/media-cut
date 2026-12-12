import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import type { Range } from '../../model/edits';
import { formatClock } from '../../lib/time';

interface Props {
  duration: number;
  kind: 'keep' | 'remove';
  ranges: Range[];
  active: number;
  thumbs: string[];
  peaks: number[] | null;
  playhead: number;
  onBegin(): void;
  onChange(i: number, r: Range): void;
  onSelect(i: number): void;
  onSeek(t: number): void;
}

type Drag = { i: number; part: 'start' | 'end' | 'move'; grab: number; origin: Range };

/** The one simple bar: picture strip / sound wave with a green (keep) or red (remove) box and two round handles. */
export function RangeBar(p: Props) {
  const bar = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const pct = (t: number) => `${(Math.min(Math.max(t, 0), p.duration) / p.duration) * 100}%`;

  const timeAt = (clientX: number) => {
    const rect = bar.current!.getBoundingClientRect();
    return (Math.min(Math.max(clientX - rect.left, 0), rect.width) / rect.width) * p.duration;
  };

  const startDrag = (e: PointerEvent, i: number, part: Drag['part']) => {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    p.onBegin();
    p.onSelect(i);
    drag.current = { i, part, grab: timeAt(e.clientX), origin: { ...p.ranges[i] } };
  };

  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const t = timeAt(e.clientX);
    const { start, end } = d.origin;
    if (d.part === 'start') p.onChange(d.i, { start: Math.min(t, end - 0.1), end });
    else if (d.part === 'end') p.onChange(d.i, { start, end: Math.max(t, start + 0.1) });
    else {
      const len = end - start;
      const s = Math.min(Math.max(start + (t - d.grab), 0), p.duration - len);
      p.onChange(d.i, { start: s, end: s + len });
    }
  };

  const endDrag = () => (drag.current = null);

  const onKey = (e: KeyboardEvent, i: number, part: 'start' | 'end') => {
    const step = e.shiftKey ? 5 : 0.5;
    const delta = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    if (!delta) return;
    e.preventDefault();
    p.onBegin();
    const r = p.ranges[i];
    p.onChange(i, part === 'start' ? { start: Math.min(r.start + delta, r.end - 0.1), end: r.end } : { start: r.start, end: Math.max(r.end + delta, r.start + 0.1) });
  };

  const color = p.kind === 'keep' ? 'var(--color-keep)' : 'var(--color-remove)';
  const ticks = Array.from({ length: 6 }, (_, k) => (k / 5) * p.duration);

  return (
    <div className="select-none">
      <div
        ref={bar}
        className="relative h-[72px] mt-9 cursor-pointer touch-none"
        onPointerDown={(e) => p.onSeek(timeAt(e.clientX))}
        onPointerMove={onMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {/* Background: picture strip, sound wave, or a plain bar while loading */}
        <div className="absolute inset-0 rounded-xl overflow-hidden bg-primary-soft flex">
          {p.thumbs.length > 0 ? (
            p.thumbs.map((t, k) => <img key={k} src={t} alt="" draggable={false} className="flex-1 min-w-0 h-full object-cover border-r-2 border-card" />)
          ) : p.peaks ? (
            <Wave peaks={p.peaks} className="w-full h-full px-1 text-wave" />
          ) : null}
        </div>

        {/* Keep: dim what will be cut away */}
        {p.kind === 'keep' && p.ranges[0] && (
          <>
            <div className="absolute inset-y-0 left-0 rounded-l-xl bg-slate-900/55 hatch" style={{ width: pct(p.ranges[0].start) }} />
            <div className="absolute inset-y-0 right-0 rounded-r-xl bg-slate-900/55 hatch" style={{ left: pct(p.ranges[0].end) }} />
          </>
        )}

        {/* Playhead */}
        <div className="absolute -top-2.5 -bottom-2.5 w-[3px] -ml-[1.5px] bg-primary rounded pointer-events-none" style={{ left: pct(p.playhead) }}>
          <div className="absolute -top-1.5 -left-1.5 size-[15px] rounded-full bg-primary" />
        </div>

        {p.ranges.map((r, i) => {
          const isActive = i === p.active;
          const label = p.kind === 'keep' ? 'This part will be kept' : 'This part will be removed';
          return (
            <div key={i} className="absolute -inset-y-1" style={{ left: pct(r.start), width: `calc(${pct(r.end)} - ${pct(r.start)})` }}>
              <div
                className={`absolute inset-0 rounded-[10px] border-[3px] cursor-grab active:cursor-grabbing ${p.kind === 'remove' ? 'bg-red-500/50 hatch' : ''} ${isActive ? '' : 'opacity-70'}`}
                style={{ borderColor: color }}
                onPointerDown={(e) => startDrag(e, i, 'move')}
                title="Drag to move"
              />
              {isActive && (
                <div className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 whitespace-nowrap text-white font-bold text-[15px] px-3 py-1 rounded-lg pointer-events-none"
                     style={{ background: color }}>
                  {label}
                </div>
              )}
              {(['start', 'end'] as const).map((part) => (
                <button
                  key={part}
                  role="slider"
                  aria-label={part === 'start' ? 'Start' : 'End'}
                  aria-valuemin={0}
                  aria-valuemax={p.duration}
                  aria-valuenow={r[part]}
                  aria-valuetext={formatClock(r[part], true)}
                  onPointerDown={(e) => startDrag(e, i, part)}
                  onKeyDown={(e) => onKey(e, i, part)}
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 size-11 grid place-items-center cursor-ew-resize rounded-full focus-visible:outline-3 focus-visible:outline-primary"
                  style={{ left: part === 'start' ? 0 : '100%' }}
                >
                  <span className="size-[26px] rounded-full bg-white border-4 shadow-[0_2px_8px_rgba(0,0,0,.25)]" style={{ borderColor: color }} />
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-faint text-sm mt-2.5 tabular">
        {ticks.map((t) => <span key={t}>{formatClock(t)}</span>)}
      </div>
    </div>
  );
}

export function Wave({ peaks, className = '', progress }: { peaks: number[]; className?: string; progress?: number }) {
  const n = peaks.length;
  return (
    <svg viewBox={`0 0 ${n} 100`} preserveAspectRatio="none" className={className} aria-hidden>
      {peaks.map((v, k) => {
        const h = Math.max(4, v * 90);
        const played = progress !== undefined && k / n < progress;
        return <rect key={k} x={k + 0.15} width={0.7} y={50 - h / 2} height={h} rx={0.3} fill="currentColor" opacity={played ? 1 : progress !== undefined ? 0.45 : 0.9} />;
      })}
    </svg>
  );
}
