import { Film, Loader2, Music, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Source } from '../../model/store';
import { formatLength, formatSize } from '../../lib/time';
import { Wave } from './RangeBar';

/** A small picture of the file: a video frame, or its sound wave. */
export function Thumb({ src, className = '' }: { src: Source; className?: string }) {
  const thumb = src.thumbs[Math.floor(src.thumbs.length / 3)];
  if (thumb) return <img src={thumb} alt="" className={`object-cover rounded-tile bg-raised ${className}`} />;
  if (src.peaks) {
    return (
      <div className={`rounded-tile bg-raised text-coral px-1.5 ${className}`}>
        <Wave peaks={src.peaks.filter((_, k) => k % 6 === 0)} className="w-full h-full" />
      </div>
    );
  }
  const Icon = src.info?.hasVideo ? Film : Music;
  return (
    <div className={`rounded-tile bg-raised text-muted grid place-items-center ${className}`}>
      <Icon />
    </div>
  );
}

/** "Video, 4 min 10 sec, 52 MB" */
export function describe(src: Source): string {
  if (src.error) return src.error;
  if (!src.info) return 'Reading file…';
  const kind = src.info.hasVideo ? 'Video' : 'Audio';
  return `${kind}, ${formatLength(src.info.duration)}, ${formatSize(src.file.size)}`;
}

export function FileCard({ src, children, className = '' }: { src: Source; children?: ReactNode; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-3 p-3 sm:p-4 ${className}`}>
      <Thumb src={src} className="w-20 h-12 sm:w-24 sm:h-14 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="font-semibold truncate">{src.file.name}</div>
        <div className={`text-meta flex items-center gap-2 ${src.error ? 'text-remove-ink' : 'text-muted'}`}>
          {src.error ? <TriangleAlert /> : !src.info ? <Loader2 className="animate-spin" /> : null}
          {describe(src)}
        </div>
      </div>
      {children && <div className="w-full sm:w-auto sm:ml-auto flex items-center justify-end gap-2 shrink-0">{children}</div>}
    </div>
  );
}
