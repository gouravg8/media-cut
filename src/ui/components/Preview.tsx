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

/** Big preview: the video picture, or a large sound wave for audio. Click anywhere to play/pause. */
export function Preview({ src, media, time, playing, onToggle }: Props) {
  const [failed, setFailed] = useState(false);
  const duration = src.info?.duration ?? 0;
  const isVideo = !!src.info?.hasVideo;

  return (
    <div
      className={`relative rounded-panel overflow-hidden grid place-items-center cursor-pointer ${isVideo ? 'bg-black aspect-video lg:aspect-auto lg:h-96' : 'bg-card border border-line h-52 sm:h-96'}`}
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

      {!isVideo && src.peaks && (
        <Wave peaks={src.peaks} progress={duration ? time / duration : 0} className="absolute inset-x-4 sm:inset-x-8 inset-y-10 sm:inset-y-16 text-ink" />
      )}

      {failed ? (
        <div className="relative z-10 max-w-md mx-4 text-center bg-card text-ink rounded-xl p-4 sm:p-5">
          <TriangleAlert className="mx-auto text-remove-ink" />
          <p className="font-semibold mt-2">Your browser can't play this file type</p>
          <p className="text-muted text-meta mt-1">You can still choose the parts with the bar below and save them.</p>
        </div>
      ) : (
        <button
          type="button"
          aria-label={playing ? 'Pause' : 'Play'}
          className={`relative z-10 size-16 sm:size-20 rounded-full grid place-items-center transition-opacity cursor-pointer ${
            isVideo ? 'bg-white text-[#1D2A36] shadow-[0_8px_24px_rgb(0_0_0/0.2)]' : 'bg-ink text-bg'
          } ${playing ? 'opacity-0 hover:opacity-100 focus-visible:opacity-100' : ''}`}
        >
          {playing ? <Pause className="size-8 fill-current" /> : <Play className="size-8 fill-current ml-1" />}
        </button>
      )}

      <div className="absolute left-4 bottom-4 bg-black/65 text-white px-2 py-0.5 rounded-sm text-meta font-mono">
        {formatClock(time)} / {formatClock(duration)}
      </div>
    </div>
  );
}
