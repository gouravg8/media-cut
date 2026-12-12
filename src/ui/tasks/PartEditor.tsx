import { ArrowLeft, ArrowLeftToLine, ArrowRightToLine, Play, Plus, Square, Undo2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { keptSegments, useStore } from '../../model/store';
import { playableTime, totalLength, type Range } from '../../model/edits';
import { formatClock, formatLength } from '../../lib/time';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Preview } from '../components/Preview';
import { RangeBar } from '../components/RangeBar';
import { SaveCard } from '../components/SaveCard';

/** "Keep only a part" and "Remove a part" share this screen; only the colours and words differ. */
export function PartEditor({ onSave }: { onSave(): void }) {
  const s = useStore();
  const src = s.sources[0];
  const duration = src?.info?.duration ?? 0;
  const isKeep = s.task === 'keep';
  const ranges: Range[] = isKeep ? (s.keep ? [s.keep] : []) : s.removed;
  const current = ranges[Math.min(s.active, ranges.length - 1)];
  const kept = keptSegments(s, duration);
  const newLength = totalLength(kept);

  const player = usePlayer(kept);

  // Space = play/pause, Ctrl/Cmd+Z = undo
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        useStore.getState().undo();
      } else if (e.key === ' ' && tag !== 'BUTTON') {
        e.preventDefault();
        player.toggle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player.toggle]);

  if (!src?.info) return null;

  const change = (i: number, r: Range) => (isKeep ? s.setKeep(r) : s.setRemoved(i, r));
  const setEdge = (edge: 'start' | 'end') => {
    if (!current) return;
    s.checkpoint();
    const t = player.time;
    const r = edge === 'start' ? { start: Math.min(t, current.end - 0.1), end: current.end } : { start: current.start, end: Math.max(t, current.start + 0.1) };
    change(isKeep ? 0 : s.active, r);
  };

  const playResult = () => {
    if (player.mode === 'result' && player.playing) return player.pause();
    // Start a little before the first cut so you can hear/see the join.
    const from = isKeep ? kept[0]?.start ?? 0 : Math.max(0, (current?.start ?? 0) - 3);
    player.playResult(from);
  };

  return (
    <div className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-32 lg:pb-8">
      <div className="flex items-center gap-3">
        <button onClick={() => s.goTo('task')} aria-label="Back" className="size-11 rounded-xl border border-line bg-card grid place-items-center cursor-pointer hover:border-faint">
          <ArrowLeft className="size-5" />
        </button>
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight">{isKeep ? 'Keep only a part' : 'Remove a part'}</h1>
        <p className="ml-auto text-muted hidden md:block">
          {isKeep ? 'Drag the green box over the part you want to keep' : "Drag the red box over the part you don't want"}
        </p>
      </div>
      <p className="md:hidden text-muted mt-2">
        {isKeep ? 'Drag the green box over the part you want to keep.' : "Drag the red box over the part you don't want."}
      </p>

      <div className="grid lg:grid-cols-[1fr_330px] gap-5 mt-4">
        <div className="min-w-0">
          <Preview src={src} media={player.media} time={player.time} playing={player.playing} onToggle={player.toggle} />

          <Card className="mt-4 sm:mt-5 px-4 sm:px-5 pt-3 pb-4">
            <RangeBar
              duration={duration}
              kind={isKeep ? 'keep' : 'remove'}
              ranges={ranges}
              active={s.active}
              thumbs={src.thumbs}
              peaks={src.peaks}
              playhead={player.time}
              onBegin={s.checkpoint}
              onChange={change}
              onSelect={s.setActive}
              onSeek={player.seek}
            />
          </Card>

          {current && (
            <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[17px] sm:text-lg">
              {isKeep ? 'Keep from' : 'Remove from'}
              <Pill keep={isKeep}>{formatClock(current.start, duration < 120)}</Pill> to
              <Pill keep={isKeep}>{formatClock(current.end, duration < 120)}</Pill>
              <span className="text-muted">({formatLength(current.end - current.start)})</span>
              <span className="w-full sm:w-auto sm:ml-auto grid grid-cols-2 sm:flex gap-1">
                <Button variant="ghost" className="!h-10 !px-3 !text-base" onClick={() => setEdge('start')} title="Move the start to where the video is now">
                  <ArrowLeftToLine /> Start at {formatClock(player.time)}
                </Button>
                <Button variant="ghost" className="!h-10 !px-3 !text-base" onClick={() => setEdge('end')} title="Move the end to where the video is now">
                  End at {formatClock(player.time)} <ArrowRightToLine />
                </Button>
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3 mt-4">
            <Button onClick={playResult}>
              {player.mode === 'result' && player.playing ? <><Square className="fill-current" /> Stop</> : <><Play className="fill-current" /> Play result</>}
            </Button>
            <Button onClick={s.undo} disabled={s.history.length === 0}>
              <Undo2 /> Undo
            </Button>
            {!isKeep && (
              <Button className="col-span-2" onClick={s.addRemoved}>
                <Plus /> Remove another part
              </Button>
            )}
          </div>
        </div>

        <SaveCard
          newLength={newLength}
          oldLength={duration}
          hasVideo={src.info.hasVideo}
          onSave={onSave}
          problem={newLength <= 0 ? 'Nothing is left to save. Press Undo or remove less.' : null}
          tip={
            <>
              <b className="block mb-0.5">Tip</b>
              Press <b>Play result</b> to {src.info.hasVideo ? 'watch' : 'hear'} your new file before saving. Made a mistake? Press <b>Undo</b>.
            </>
          }
        >
          <div className="text-[15px] text-muted font-medium">{isKeep ? 'Part being kept' : s.removed.length > 1 ? 'Parts being removed' : 'Part being removed'}</div>
          {isKeep ? (
            <Row color="bg-keep" text={`${formatClock(ranges[0].start)} – ${formatClock(ranges[0].end)}`} extra={formatLength(ranges[0].end - ranges[0].start)} />
          ) : (
            s.removed.map((r, i) => (
              <Row
                key={i}
                color="bg-remove"
                active={i === s.active && s.removed.length > 1}
                text={`${formatClock(r.start)} – ${formatClock(r.end)}`}
                extra={formatLength(r.end - r.start)}
                onClick={() => s.setActive(i)}
                onDelete={() => s.deleteRemoved(i)}
              />
            ))
          )}
        </SaveCard>
      </div>
    </div>
  );
}

function Pill({ keep, children }: { keep: boolean; children: React.ReactNode }) {
  return (
    <span className={`px-3 py-1.5 rounded-[10px] font-bold tabular ${keep ? 'bg-keep-soft text-green-700 dark:text-green-400' : 'bg-remove-soft text-red-700 dark:text-red-400'}`}>
      {children}
    </span>
  );
}

function Row(p: { color: string; text: string; extra?: string; active?: boolean; onClick?(): void; onDelete?(): void }) {
  return (
    <div className={`flex items-center gap-2.5 rounded-lg -mx-2 px-2 py-1 ${p.active ? 'bg-bg' : ''} ${p.onClick ? 'cursor-pointer' : ''}`} onClick={p.onClick}>
      <span className={`size-3 rounded-[4px] shrink-0 ${p.color}`} />
      <span className="tabular">{p.text}</span>
      {p.extra && <span className="ml-auto text-muted text-[15px] whitespace-nowrap">{p.extra}</span>}
      {p.onDelete && (
        <button
          aria-label="Don't remove this part"
          title="Don't remove this part"
          onClick={(e) => {
            e.stopPropagation();
            p.onDelete!();
          }}
          className="size-7 grid place-items-center rounded-md text-faint hover:text-remove hover:bg-remove-soft cursor-pointer"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

/**
 * Controls the preview element. In "result" mode it skips over removed parts
 * while playing, so the user sees/hears exactly what will be saved.
 */
function usePlayer(kept: Range[]) {
  const media = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<'original' | 'result'>('original');
  const keptRef = useRef(kept);
  keptRef.current = kept;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    const el = media.current;
    if (!el) return;
    let raf = 0;
    const tick = () => {
      if (modeRef.current === 'result' && !el.paused) {
        const next = playableTime(el.currentTime, keptRef.current);
        if (next === null) {
          el.pause();
          setMode('original');
        } else if (next - el.currentTime > 0.04) {
          el.currentTime = next;
        }
      }
      setTime(el.currentTime);
      raf = requestAnimationFrame(tick);
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    el.addEventListener('ended', onPause);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('ended', onPause);
    };
  }, []);

  const seek = useCallback((t: number) => {
    if (media.current) media.current.currentTime = t;
    setTime(t);
  }, []);

  const toggle = useCallback(() => {
    const el = media.current;
    if (!el) return;
    setMode('original');
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }, []);

  const pause = useCallback(() => media.current?.pause(), []);

  const playResult = useCallback((from: number) => {
    const el = media.current;
    if (!el) return;
    setMode('result');
    el.currentTime = from;
    el.play().catch(() => {});
  }, []);

  return { media, time, playing, mode, seek, toggle, pause, playResult };
}
