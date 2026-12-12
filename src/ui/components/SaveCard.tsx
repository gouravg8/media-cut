import { Check, ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { FORMATS, formatsFor } from '../../engine/formats';
import { formatLength } from '../../lib/time';
import { useStore } from '../../model/store';
import { Button } from './Button';
import { Card } from './Card';

interface Props {
  newLength: number;
  oldLength?: number;
  hasVideo: boolean;
  children?: ReactNode;
  tip?: ReactNode;
  problem?: string | null;
  onSave(): void;
  /** Hide "Save as" (the Change file type screen has its own big choices). */
  hideFormat?: boolean;
}

/** Side panel: what the new file will be like, plus the one Save button. */
export function SaveCard({ newLength, oldLength, hasVideo, children, tip, problem, onSave, hideFormat }: Props) {
  const format = useStore((s) => s.format);
  const smaller = useStore((s) => s.smaller);
  const setFormat = useStore((s) => s.setFormat);
  const setSmaller = useStore((s) => s.setSmaller);

  return (
    <>
      <Card className="p-5 sm:p-6 flex flex-col">
        <h2 className="text-meta text-muted">Your new file</h2>
        <div className="mt-1 text-figure font-semibold">{formatLength(newLength)}</div>
        {oldLength !== undefined && (
          <div className="text-meta text-muted">
            was <span className="line-through">{formatLength(oldLength)}</span>
          </div>
        )}

        {children && <div className="mt-5 border-t border-line pt-4 flex flex-col gap-2">{children}</div>}

        {tip && <p className="mt-5 text-meta text-muted">{tip}</p>}

        <div className="flex-1 min-h-6" />

        {/* Desktop Save; on phones the bottom bar below takes over. */}
        <div className="hidden lg:block">
          {problem && <p className="text-remove-ink text-meta font-semibold mb-3">{problem}</p>}
          <Button variant="primary" size="lg" className="w-full" disabled={!!problem} onClick={onSave}>
            <Check /> Save
          </Button>
        </div>

        <div className="lg:mt-4 text-meta text-muted flex flex-col gap-1">
          {!hideFormat && (
            <label className="min-h-11 flex items-center gap-3">
              Save as
              <span className="relative">
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as typeof format)}
                  className="appearance-none h-10 pl-3 pr-8 border border-line-strong rounded-control text-ink font-semibold bg-card cursor-pointer hover:bg-raised transition-colors"
                >
                  {formatsFor(hasVideo).map((id) => (
                    <option key={id} value={id}>
                      {FORMATS[id].label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-ink" />
              </span>
            </label>
          )}
          <label className="min-h-11 flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={smaller} onChange={(e) => setSmaller(e.target.checked)} className="size-5 accent-ink cursor-pointer" />
            Make file smaller
          </label>
        </div>
      </Card>

      {/* Phones: Save stays one tap away at the bottom of the screen. */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-20 bg-card border-t border-line shadow-[0_-8px_24px_rgb(0_0_0/0.06)] px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        {problem && <p className="text-remove-ink text-meta font-semibold mb-2">{problem}</p>}
        <div className="flex items-center gap-3">
          <div className="min-w-0">
            <div className="text-meta text-muted">New file</div>
            <div className="text-lead font-semibold whitespace-nowrap">{formatLength(newLength)}</div>
          </div>
          <Button variant="primary" className="ml-auto flex-1 max-w-56" disabled={!!problem} onClick={onSave}>
            <Check /> Save
          </Button>
        </div>
      </div>
    </>
  );
}

/** One line in the side panel: a colour swatch, what it is, and how long. */
export function SummaryRow(p: { swatch: string; text: ReactNode; extra?: string; mono?: boolean; active?: boolean; onClick?(): void; action?: ReactNode }) {
  return (
    <div
      className={`min-h-11 flex items-center gap-3 rounded-control -mx-2 px-2 ${p.active ? 'bg-raised' : ''} ${p.onClick ? 'cursor-pointer' : ''}`}
      onClick={p.onClick}
    >
      <span className={`size-3 rounded-[2px] shrink-0 ${p.swatch}`} />
      <span className={`min-w-0 truncate ${p.mono ? 'font-mono' : ''}`}>{p.text}</span>
      {p.extra && <span className="ml-auto text-meta text-muted whitespace-nowrap">{p.extra}</span>}
      {p.action}
    </div>
  );
}
