import { Pause, Play, TriangleAlert } from 'lucide-react';
import { useState, type RefObject } from 'react';
import type { Source } from '../../model/store';
import { formatClock } from '../../lib/time';
import { Wave } from './RangeBar';

interface Props {
  src: Source;
  media: RefObject<HTMLVideoElement | null>;
  time: number;
  playing: boolean;
  onToggle(): void;
}

/** Big preview: the video picture, or a large sound wave with a play button for audio. Click anywhere to play/pause. */
export function Preview({ src, media, time, playing, onToggle }: Props) {
  const [failed, setFailed] = useState(false);
  const duration = src.info?.duration ?? 0;
  const isVideo = !!src.info?.hasVideo;

  const playButton = (
    <button
      type="button"
      aria-label={playing ? 'Pause' : 'Play'}
      className={`relative z-10 shrink-0 size-16 sm:size-20 rounded-full grid place-items-center transition-opacity cursor-pointer ${
        isVideo
          ? `bg-white text-[#2B211C] shadow-[0_4px_0_rgb(43_33_28/0.25)] ${playing ? 'opacity-0 hover:opacity-100 focus-visible:opacity-100' : ''}`
          : 'bg-coral text-on-coral pressable'
      }`}
    >
      {playing ? <Pause className="size-8 fill-current" /> : <Play className="size-8 fill-current ml-1" />}
    </button>
  );
  const clock = `${formatClock(time)} / ${formatClock(duration)}`;

  return (
    <div
      className={`relative rounded-panel overflow-hidden cursor-pointer ${
        isVideo ? 'bg-black aspect-video lg:aspect-auto lg:h-[22rem] grid place-items-center' : 'bg-card border border-line px-5 sm:px-9 py-5 sm:py-6'
      }`}
      onClick={onToggle}
    >
      {/* A <video> element plays audio files too; for audio it simply stays invisible. */}
      <video
        ref={media}
        src={src.url}
        preload="auto"
        playsInline
        onError={() => setFailed(true)}
        className={isVideo ? 'absolute inset-0 w-full h-full object-contain' : 'hidden'}
      />

      {failed ? (
        <div className="relative z-10 max-w-md mx-auto my-4 text-center bg-card text-ink rounded-[20px] p-4 sm:p-5">
          <TriangleAlert className="mx-auto text-remove-ink" />
          <p className="font-semibold mt-2">Your browser can't play this file type</p>
          <p className="text-muted text-meta mt-1">You can still choose the parts with the bar below and save them.</p>
        </div>
      ) : isVideo ? (
        playButton
      ) : (
        <>
          <div className="flex items-center justify-between gap-4 text-meta">
            <span className="font-semibold truncate">{src.file.name}</span>
            <span className="text-muted font-semibold whitespace-nowrap">{clock}</span>
          </div>
          <div className="flex items-center gap-5 sm:gap-8 mt-3">
            {playButton}
            {src.peaks && (
              <Wave peaks={src.peaks} progress={duration ? time / duration : 0} playedColor="var(--color-coral)" className="flex-1 min-w-0 h-24 sm:h-36 text-ink" />
            )}
          </div>
        </>
      )}

      {isVideo && (
        <div className="absolute left-4 bottom-4 bg-[#2B211C]/80 text-white px-3 py-1 rounded-full text-meta font-semibold">{clock}</div>
      )}
    </div>
  );
}
