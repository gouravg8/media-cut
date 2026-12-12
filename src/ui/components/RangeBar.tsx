import { Scissors } from 'lucide-react';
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

/** The editing bar: a row of frames (or the sound wave) with a green (keep) box or pink-red (remove) stripes, and two round scissor handles. */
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

  const keep = p.kind === 'keep';
  const ticks = Array.from({ length: 6 }, (_, k) => (k / 5) * p.duration);

  return (
    <div className="select-none">
      <div
        ref={bar}
        className="relative h-20 mt-12 cursor-pointer touch-none"
        onPointerDown={(e) => p.onSeek(timeAt(e.clientX))}
        onPointerMove={onMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {/* The file: a row of frames for video, the sound wave for audio */}
        {p.thumbs.length > 0 ? (
          <div className="absolute inset-0 flex gap-1 overflow-hidden">
            {p.thumbs.map((t, k) => <img key={k} src={t} alt="" draggable={false} className="flex-1 min-w-0 h-full object-cover rounded-[10px]" />)}
          </div>
        ) : (
          <div className="absolute inset-0 rounded-[14px] bg-raised text-muted/45 overflow-hidden">
            {p.peaks && <Wave peaks={p.peaks} className="absolute inset-x-2.5 inset-y-2 w-[calc(100%-20px)] h-[calc(100%-16px)]" />}
          </div>
        )}

        {/* Keep: fade what will be cut away */}
        {keep && p.ranges[0] && (
          <>
            <div className="absolute inset-y-0 left-0 rounded-l-[14px] bg-card/75" style={{ width: pct(p.ranges[0].start) }} />
            <div className="absolute inset-y-0 right-0 rounded-r-[14px] bg-card/75" style={{ left: pct(p.ranges[0].end) }} />
          </>
        )}

        {/* Playhead */}
        <div className="absolute -top-3 -bottom-1 w-[3px] -ml-[1.5px] rounded-full bg-ink pointer-events-none" style={{ left: pct(p.playhead) }}>
          <div className="absolute -top-1.5 -left-[5px] size-[13px] rounded-full bg-ink" />
        </div>

        {p.ranges.map((r, i) => {
          const isActive = i === p.active;
          return (
            <div key={i} className="absolute inset-y-0" style={{ left: pct(r.start), width: `calc(${pct(r.end)} - ${pct(r.start)})` }}>
              <div
                className={`absolute cursor-grab active:cursor-grabbing ${
                  keep ? '-inset-1 border-4 border-keep rounded-2xl' : 'inset-0 hatch rounded-[10px]'
                } ${isActive ? '' : 'opacity-60'}`}
                onPointerDown={(e) => startDrag(e, i, 'move')}
                title="Drag to move"
              />
              {!keep && (
                <>
                  <span className={`absolute left-0 -top-3 -bottom-3 border-l-[3px] border-dashed border-remove pointer-events-none ${isActive ? '' : 'opacity-60'}`} />
                  <span className={`absolute right-0 -top-3 -bottom-3 border-r-[3px] border-dashed border-remove pointer-events-none ${isActive ? '' : 'opacity-60'}`} />
                </>
              )}
              {isActive && (
                <div
                  className={`absolute bottom-[calc(100%+16px)] left-1/2 -translate-x-1/2 whitespace-nowrap text-meta font-semibold text-white px-3 py-1 rounded-full pointer-events-none ${
                    keep ? 'bg-keep-tag' : 'bg-remove-tag'
                  }`}
                >
                  {keep ? 'This part will be kept' : 'This part will be removed'}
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
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 size-11 grid place-items-center cursor-ew-resize rounded-full"
                  style={{ left: part === 'start' ? 0 : '100%' }}
                >
                  <span
                    className={`size-10 rounded-full bg-white border-[3px] grid place-items-center shadow-[0_2px_6px_rgb(43_33_28/0.25)] ${
                      keep ? 'border-keep text-[#157347]' : 'border-remove text-[#B3224F]'
                    }`}
                  >
                    <Scissors className="size-[18px]" />
                  </span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-meta text-muted mt-3">
        {ticks.map((t) => <span key={t}>{formatClock(t)}</span>)}
      </div>
    </div>
  );
}

export function Wave({ peaks, className = '', progress, playedColor }: { peaks: number[]; className?: string; progress?: number; playedColor?: string }) {
  const n = peaks.length;
  return (
    <svg viewBox={`0 0 ${n} 100`} preserveAspectRatio="none" className={className} aria-hidden>
      {peaks.map((v, k) => {
        const h = Math.max(4, v * 90);
        const played = progress !== undefined && k / n < progress;
        return <rect key={k} x={k + 0.15} width={0.7} y={50 - h / 2} height={h} rx={0.3} fill={played && playedColor ? playedColor : 'currentColor'} opacity={played || playedColor ? 1 : progress !== undefined ? 0.45 : 0.9} />;
      })}
    </svg>
  );
}
