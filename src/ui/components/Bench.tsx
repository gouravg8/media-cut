import type { CSSProperties } from 'react';
import type { Task } from '../../model/store';
import { Wave } from './RangeBar';

/*
 * Objects from the editing bench: a strip of film, tape and the red pencil.
 * They carry the colour of each screen; everything around them stays quiet.
 */

const SCENES: CSSProperties[] = [
  { background: 'radial-gradient(circle at 72% 30%, #FFE8A3 0 9%, transparent 9.5%), radial-gradient(ellipse 70% 34% at 25% 100%, #2F855A 0 60%, transparent 61%), linear-gradient(180deg, #7DD3FC 0%, #BAE6FD 55%, #FDE68A 100%)' },
  { background: 'radial-gradient(circle at 30% 35%, #FFD08A 0 8%, transparent 8.5%), radial-gradient(ellipse 70% 34% at 70% 100%, #1E3A5F 0 60%, transparent 61%), linear-gradient(180deg, #F9A8D4 0%, #FDBA74 60%, #FCD34D 100%)' },
  { background: 'radial-gradient(circle at 50% 38%, #FFF7D6 0 8%, transparent 8.5%), linear-gradient(180deg, #93C5FD 0%, #BFDBFE 50%, #0EA5E9 51%, #0369A1 100%)' },
];

/** A loose strip of holiday film with a piece of tape over its splice: the Pick screen's one object. */
export function LooseFilm({ className = '' }: { className?: string }) {
  const frames = [0, 0, 1, 1, 2, 2, 0];
  return (
    <div className={`relative ${className}`} aria-hidden>
      <div className="film py-4 px-1 -rotate-3 shadow-[0_12px_24px_rgb(0_0_0/0.3)]">
        <div className="flex gap-0.5 h-16">
          {frames.map((f, k) => <div key={k} className="flex-1 rounded-[2px]" style={SCENES[f]} />)}
        </div>
      </div>
      <div className="tape absolute left-[57%] -top-2 w-6 h-28 rotate-3" />
    </div>
  );
}

/** Tiny strip diagrams that show what each task does to a file. */
export function TaskDiagram({ task }: { task: Task }) {
  const cell = 'size-5 rounded-[2px]';
  const strip = (cells: string[]) => (
    <div className="flex gap-0.5 p-1 bg-film rounded-sm">
      {cells.map((c, k) => (
        <i key={k} className={`${cell} ${c === 'a' ? 'bg-frame' : c === 'b' ? 'bg-frame-2' : c === 'x' ? 'pencil' : 'bg-frame opacity-25'}`} />
      ))}
    </div>
  );
  const seam = (left: number) => <span className="tape absolute -top-1 -bottom-1 w-3 rotate-3" style={{ left }} />;

  return (
    <div className="flex flex-col gap-3 items-start" aria-hidden>
      {task === 'keep' && (
        <>
          <div className="flex gap-0.5 p-1 bg-film rounded-sm">
            <i className={`${cell} bg-frame opacity-25`} />
            <i className={`${cell} bg-frame opacity-25`} />
            <span className="flex gap-0.5 outline-2 outline-tape outline-offset-1 rounded-[2px]">
              {[0, 1, 2, 3].map((k) => <i key={k} className={`${cell} bg-frame`} />)}
            </span>
            <i className={`${cell} bg-frame opacity-25`} />
            <i className={`${cell} bg-frame opacity-25`} />
          </div>
          <div className="pl-11">{strip(['a', 'a', 'a', 'a'])}</div>
        </>
      )}
      {task === 'remove' && (
        <>
          {strip(['a', 'a', 'a', 'x', 'x', 'a', 'a', 'a'])}
          <div className="relative">{strip(['a', 'a', 'a', 'a', 'a', 'a'])}{seam(64)}</div>
        </>
      )}
      {task === 'join' && (
        <>
          <div className="flex gap-3">{strip(['a', 'a', 'a'])}{strip(['b', 'b', 'b'])}</div>
          <div className="relative">{strip(['a', 'a', 'a', 'b', 'b', 'b'])}{seam(64)}</div>
        </>
      )}
      {task === 'change' && (
        <>
          {strip(['a', 'a', 'a', 'a', 'a', 'a'])}
          <div className="h-7 w-full max-w-40 px-2 bg-film rounded-sm text-frame">
            <Wave peaks={[0.3, 0.7, 0.45, 0.9, 0.55, 0.25, 0.65, 0.85, 0.35, 0.6, 0.9, 0.3, 0.5, 0.75, 0.28, 0.5]} className="w-full h-full" />
          </div>
        </>
      )}
    </div>
  );
}

export interface Piece {
  thumbs: string[];
  peaks: number[] | null;
}

/**
 * The Done screen's one moment: the pieces of the new file slide together on the mat
 * and a piece of tape is pressed over each seam. Shown once; still with reduced motion.
 */
export function Splice({ pieces }: { pieces: Piece[] }) {
  const n = pieces.length;
  return (
    <div className="mat rounded-panel px-4 sm:px-8 py-8" aria-hidden>
      <div className="flex">
        {pieces.map((p, i) => (
          <div
            key={i}
            className={`relative flex-1 min-w-0 ${n > 1 ? (i === 0 ? 'splice-from-left' : 'splice-from-right') : 'splice-rise'}`}
          >
            <PieceStrip piece={p} />
            {i > 0 && <span className="tape splice-tape absolute -left-3 -top-2 -bottom-2 w-6 z-10" />}
          </div>
        ))}
      </div>
    </div>
  );
}

function PieceStrip({ piece }: { piece: Piece }) {
  if (piece.thumbs.length) {
    return (
      <div className="film py-4 px-0.5">
        <div className="flex gap-0.5 h-12 sm:h-14">
          {piece.thumbs.map((t, k) => <img key={k} src={t} alt="" className="flex-1 min-w-0 h-full object-cover rounded-[2px]" />)}
        </div>
      </div>
    );
  }
  return (
    <div className="bg-film rounded-sm px-2 h-20 sm:h-[88px] text-frame">
      {piece.peaks && <Wave peaks={piece.peaks} className="w-full h-full" />}
    </div>
  );
}
