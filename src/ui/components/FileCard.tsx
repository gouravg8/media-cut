import { Film, Loader2, Music, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Source } from '../../model/store';
import { formatLength, formatSize } from '../../lib/time';

export function Thumb({ src, className = '' }: { src: Source; className?: string }) {
  const thumb = src.thumbs[Math.floor(src.thumbs.length / 3)];
  if (thumb) return <img src={thumb} alt="" className={`object-cover rounded-[10px] bg-line ${className}`} />;
  const Icon = src.info?.hasVideo ? Film : Music;
  return (
    <div className={`rounded-[10px] bg-primary-soft text-primary grid place-items-center ${className}`}>
      <Icon className="size-7" />
    </div>
  );
}

export function describe(src: Source): string {
  if (src.error) return src.error;
  if (!src.info) return 'Reading file…';
  const kind = src.info.hasVideo ? 'Video' : 'Audio';
  return `${kind} · ${formatLength(src.info.duration)} · ${formatSize(src.file.size)}`;
}

export function FileCard({ src, children, className = '' }: { src: Source; children?: ReactNode; className?: string }) {
  return (
    <div className={`flex items-center gap-4 p-4 ${className}`}>
      <Thumb src={src} className="w-28 h-16 shrink-0" />
      <div className="min-w-0">
        <div className="font-bold text-[19px] truncate">{src.file.name}</div>
        <div className={`text-base flex items-center gap-2 ${src.error ? 'text-remove' : 'text-muted'}`}>
          {src.error ? <TriangleAlert className="size-4" /> : !src.info ? <Loader2 className="size-4 animate-spin" /> : src.info.hasVideo ? <Film className="size-4" /> : <Music className="size-4" />}
          {describe(src)}
        </div>
      </div>
      {children && <div className="ml-auto flex items-center gap-2 shrink-0">{children}</div>}
    </div>
  );
}
