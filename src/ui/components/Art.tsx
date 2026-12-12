import { ArrowRight, Check, FileText, Film, Image as ImageIcon, Music, Plus } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { Task } from '../../model/store';
import { Wave } from './RangeBar';

/*
 * Small pictures that explain the app: a strip of frames, a sound wave and the
 * dashed "cut here" line. They carry the colour of each screen; the rest stays quiet.
 */

const SCENES: CSSProperties[] = [
  { background: 'radial-gradient(circle at 72% 30%, #FFE8A3 0 9%, transparent 9.5%), radial-gradient(ellipse 70% 34% at 25% 100%, #2F855A 0 60%, transparent 61%), linear-gradient(180deg, #7DD3FC 0%, #BAE6FD 55%, #FDE68A 100%)' },
  { background: 'radial-gradient(circle at 30% 35%, #FFD08A 0 8%, transparent 8.5%), radial-gradient(ellipse 70% 34% at 70% 100%, #1E3A5F 0 60%, transparent 61%), linear-gradient(180deg, #F9A8D4 0%, #FDBA74 60%, #FCD34D 100%)' },
  { background: 'radial-gradient(circle at 50% 38%, #FFF7D6 0 8%, transparent 8.5%), linear-gradient(180deg, #93C5FD 0%, #BFDBFE 50%, #0EA5E9 51%, #0369A1 100%)' },
];

const SAMPLE_PEAKS = [0.3, 0.62, 0.44, 0.86, 0.58, 0.3, 0.7, 0.92, 0.4, 0.6, 0.84, 0.36, 0.52, 0.74, 0.28, 0.48, 0.66, 0.34, 0.56, 0.8, 0.42, 0.64];

/** The Pick screen's picture: a video, a voice note, a photo and a PDF, the things MediaCut works on. */
export function PickArt({ className = '' }: { className?: string }) {
  const piece = 'absolute bg-card border border-line rounded-[22px] p-2.5';
  const label = 'flex items-center gap-2 pt-2 px-1 text-meta text-muted truncate';
  return (
    <div className={`relative h-[340px] ${className}`} aria-hidden>
      <div className={`${piece} left-0 top-0 w-[56%] -rotate-4`}>
        <div className="flex gap-1 h-16">
          {[0, 0, 1, 2].map((f, k) => <div key={k} className="flex-1 rounded-tile" style={SCENES[f]} />)}
        </div>
        <div className={label}><Film className="size-[18px]" /> holiday-trip.mp4</div>
      </div>
      <div className="absolute right-0 top-6 w-[42%] rotate-4 bg-raised rounded-[22px] p-2.5">
        <div className="h-16 px-1 text-coral"><Wave peaks={SAMPLE_PEAKS} className="w-full h-full" /></div>
        <div className={label}><Music className="size-[18px]" /> voice-note.m4a</div>
      </div>
      <div className={`${piece} left-[8%] bottom-0 w-[40%] rotate-3`}>
        <div className="h-32 rounded-tile" style={SCENES[1]} />
        <div className={label}><ImageIcon className="size-[18px]" /> IMG_2041.heic</div>
      </div>
      <div className={`${piece} right-[4%] bottom-2 w-[34%] -rotate-3`}>
        <MiniPage className="!w-full !h-32 !p-4 !gap-2.5" picture={2} />
        <div className={label}><FileText className="size-[18px]" /> lease.pdf</div>
      </div>
    </div>
  );
}

/** A tiny PDF page: a title bar, text lines and sometimes a picture. */
export function MiniPage({ className = '', picture, style }: { className?: string; picture?: number; style?: CSSProperties }) {
  return (
    <div className={`relative w-10 h-14 shrink-0 bg-white rounded-md shadow-[0_0_0_1px_rgb(43_33_28/0.08)] p-1.5 flex flex-col gap-1 ${className}`} style={style}>
      <i className="block h-1.5 w-3/5 rounded-full bg-[#CDBBAE]" />
      <i className="block h-1 rounded-full bg-[#E7DCD4]" />
      <i className="block h-1 rounded-full bg-[#E7DCD4]" />
      {picture !== undefined ? <i className="block flex-1 min-h-2 rounded-sm" style={SCENES[picture]} /> : <i className="block h-1 w-4/5 rounded-full bg-[#E7DCD4]" />}
      <i className="block h-1 rounded-full bg-[#E7DCD4]" />
    </div>
  );
}

function MiniPhoto({ scene = 0, className = '', style }: { scene?: number; className?: string; style?: CSSProperties }) {
  return <div className={`shrink-0 rounded-lg border-[3px] border-white ${className}`} style={{ ...SCENES[scene], ...style }} />;
}

const TINT: Record<Task, string> = {
  keep: 'bg-keep-soft', remove: 'bg-remove-soft', join: 'bg-blue-soft', change: 'bg-sun-soft',
  'photo-smaller': 'bg-sun-soft', 'photo-resize': 'bg-blue-soft', 'photo-crop': 'bg-keep-soft', 'photo-type': 'bg-coral-soft',
  'photo-pdf': 'bg-raised', 'photo-clean': 'bg-remove-soft',
  'pdf-join': 'bg-blue-soft', 'pdf-remove': 'bg-remove-soft', 'pdf-extract': 'bg-keep-soft', 'pdf-arrange': 'bg-sun-soft', 'pdf-images': 'bg-coral-soft',
};

/** Tiny pictures that show what each task does to a file. */
export function TaskDiagram({ task, className = '' }: { task: Task; className?: string }) {
  const row = (cells: string[], style?: CSSProperties, cuts: number[] = []) => (
    <div className="relative flex gap-1 h-7" style={style}>
      {cells.map((c, k) => (
        <i
          key={k}
          className={`flex-1 rounded-md ${
            c === 'k' ? 'bg-keep' : c === 'x' ? 'hatch' : c === 'a' ? 'bg-coral' : c === 'b' ? 'bg-blue' : c === 'o' ? 'bg-ink/15' : c === ' ' ? '' : 'bg-card'
          }`}
        />
      ))}
      {cuts.map((at) => <span key={at} className="absolute -top-2 -bottom-2 border-l-[2.5px] border-dashed border-ink/70" style={{ left: `${at}%` }} />)}
    </div>
  );
  const arrow = <ArrowRight className="shrink-0 text-ink/70" />;
  const centred = 'flex items-center justify-center gap-3';

  return (
    <div className={`rounded-[18px] h-24 sm:h-32 px-5 flex flex-col justify-center gap-3 overflow-hidden ${TINT[task]} ${className}`} aria-hidden>
      {task === 'keep' && (
        <>
          {row(['o', 'o', 'k', 'k', 'k', 'o'], undefined, [33, 83.5])}
          {row(['k', 'k', 'k'], { width: '49%', marginLeft: '34%' })}
        </>
      )}
      {task === 'remove' && (
        <>
          {row(['w', 'w', 'x', 'x', 'w', 'w'], undefined, [33, 67])}
          {row(['w', 'w', 'w', 'w'], { width: '66%' })}
        </>
      )}
      {task === 'join' && (
        <>
          {row(['a', 'a', 'a', ' ', 'b', 'b'])}
          {row(['a', 'a', 'a', 'b', 'b', ' '])}
        </>
      )}
      {task === 'change' && (
        <>
          {row(['w', 'w', 'w', 'w', 'w', 'w'])}
          <div className="h-7 text-sun"><Wave peaks={SAMPLE_PEAKS.slice(0, 16)} className="w-full h-full" /></div>
        </>
      )}

      {task === 'photo-smaller' && <div className={centred}><MiniPhoto scene={1} className="w-24 h-16" />{arrow}<MiniPhoto scene={1} className="w-12 h-8" /></div>}
      {task === 'photo-resize' && (
        <div className="relative mx-auto w-36 h-20">
          <MiniPhoto className="absolute inset-0 opacity-40" />
          <MiniPhoto className="absolute left-0 bottom-0 w-24 h-14" />
        </div>
      )}
      {task === 'photo-crop' && (
        <div className="relative mx-auto w-36 h-20">
          <MiniPhoto scene={2} className="absolute inset-0" />
          <span className="absolute left-[28%] top-[14%] w-[44%] h-[72%] border-[2.5px] border-dashed border-ink rounded-sm" />
        </div>
      )}
      {task === 'photo-type' && (
        <div className={centred}>
          <span className="h-9 px-3 rounded-full border-2 border-line-strong bg-card font-semibold text-meta grid place-items-center">HEIC</span>
          {arrow}
          <span className="h-9 px-3 rounded-full bg-[#2B211C] text-white font-semibold text-meta grid place-items-center">JPG</span>
        </div>
      )}
      {task === 'photo-pdf' && (
        <div className={centred}>
          <div className="relative w-16 h-14">
            <MiniPhoto className="absolute left-0 top-0 w-12 h-9 -rotate-6" />
            <MiniPhoto scene={2} className="absolute left-3 top-4 w-12 h-9 rotate-3" />
          </div>
          {arrow}
          <div className="w-11 h-16 bg-white rounded-md p-1.5 flex flex-col gap-1 shadow-[0_0_0_1px_rgb(43_33_28/0.08)]">
            <i className="flex-1 rounded-sm" style={SCENES[0]} />
            <i className="flex-1 rounded-sm" style={SCENES[2]} />
          </div>
        </div>
      )}
      {task === 'photo-clean' && (
        <div className={centred}>
          <MiniPhoto scene={1} className="w-24 h-16" />
          <span className="h-8 px-3 rounded-full border-2 border-line-strong bg-card text-meta font-semibold text-remove-ink line-through grid place-items-center">Location</span>
        </div>
      )}

      {task === 'pdf-join' && <div className={centred}><MiniPage /><MiniPage />{<Plus className="shrink-0 text-ink/70" />}<MiniPage className="ring-[3px] ring-blue" /></div>}
      {task === 'pdf-remove' && (
        <div className={centred}>
          <MiniPage /><div className="relative"><MiniPage /><span className="absolute inset-0 rounded-md hatch" /></div><MiniPage /><MiniPage />
        </div>
      )}
      {task === 'pdf-extract' && (
        <div className={centred}>
          <MiniPage className="opacity-45" /><MiniPage className="ring-[3px] ring-keep" /><MiniPage className="ring-[3px] ring-keep" /><MiniPage className="opacity-45" />
        </div>
      )}
      {task === 'pdf-arrange' && <div className={centred}><MiniPage /><MiniPage className="rotate-90" /><MiniPage /></div>}
      {task === 'pdf-images' && (
        <div className={centred}>
          <MiniPage />{arrow}
          <div className="relative w-16 h-14">
            <MiniPhoto className="absolute left-0 top-0 w-12 h-9" />
            <MiniPhoto scene={2} className="absolute left-3 top-4 w-12 h-9" />
          </div>
        </div>
      )}
    </div>
  );
}

export interface Piece {
  thumbs: string[];
  peaks: number[] | null;
  /** Show whole pictures (PDF pages, photos) instead of filling frames */
  whole?: boolean;
}

/**
 * The Done screen's one moment: the pieces of the new file slide together along
 * a dashed seam and a tick pops in. Shown once; still with reduced motion.
 */
export function Joined({ pieces }: { pieces: Piece[] }) {
  const n = pieces.length;
  return (
    <div className="bg-keep-soft rounded-[20px] px-4 sm:px-10 py-10" aria-hidden>
      <div className="relative flex max-w-md mx-auto">
        {pieces.map((p, i) => (
          <div
            key={i}
            className={`relative flex-1 min-w-0 ${n > 1 ? (i === 0 ? 'join-from-left' : 'join-from-right') : 'join-rise'}`}
          >
            <PieceStrip piece={p} first={i === 0} last={i === n - 1} />
            {i > 0 && <span className="absolute left-0 -top-5 -bottom-5 border-l-[3px] border-dashed border-keep" />}
          </div>
        ))}
        <span
          className="join-tick absolute top-1/2 size-12 rounded-full bg-keep text-white grid place-items-center border-4 border-keep-soft"
          style={{ left: n > 1 ? `${100 / n}%` : '100%' }}
        >
          <Check className="size-6" strokeWidth={3} />
        </span>
      </div>
    </div>
  );
}

function PieceStrip({ piece, first, last }: { piece: Piece; first: boolean; last: boolean }) {
  const round = `${first ? 'rounded-l-2xl' : ''} ${last ? 'rounded-r-2xl' : ''}`;
  if (piece.thumbs.length && piece.whole) {
    return (
      <div className={`bg-card p-1.5 ${round}`}>
        <div className="flex justify-center gap-1.5 h-20 sm:h-24">
          {piece.thumbs.map((t, k) => <img key={k} src={t} alt="" className="h-full w-auto min-w-0 object-contain rounded-md shadow-[0_0_0_1px_var(--color-line)] bg-white" />)}
        </div>
      </div>
    );
  }
  if (piece.thumbs.length) {
    return (
      <div className={`bg-card p-1.5 ${round}`}>
        <div className="flex gap-1 h-12 sm:h-14">
          {piece.thumbs.map((t, k) => <img key={k} src={t} alt="" className="flex-1 min-w-0 h-full object-cover rounded-lg" />)}
        </div>
      </div>
    );
  }
  return (
    <div className={`bg-card px-3 h-[60px] sm:h-[68px] text-coral ${round}`}>
      {piece.peaks && <Wave peaks={piece.peaks} className="w-full h-full" />}
    </div>
  );
}
