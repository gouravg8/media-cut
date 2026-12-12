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

/** Side card: what the new file will be like, plus the one big Save button. */
export function SaveCard({ newLength, oldLength, hasVideo, children, tip, problem, onSave, hideFormat }: Props) {
  const format = useStore((s) => s.format);
  const smaller = useStore((s) => s.smaller);
  const setFormat = useStore((s) => s.setFormat);
  const setSmaller = useStore((s) => s.setSmaller);

  return (
    <>
    <Card className="p-5 sm:p-6 flex flex-col">
      <h3 className="text-[15px] text-muted font-semibold uppercase tracking-wider">Your new file</h3>
      <div className="mt-3 text-[34px] font-extrabold tracking-tight leading-tight">{formatLength(newLength)}</div>
      {oldLength !== undefined && (
        <div className="text-muted text-base mt-0.5">
          was <span className="line-through text-faint">{formatLength(oldLength)}</span>
        </div>
      )}

      {children && <div className="mt-4 border-t border-line pt-4 text-base space-y-2">{children}</div>}

      {tip && <div className="mt-5 p-4 rounded-xl bg-primary-soft text-indigo-800 dark:text-indigo-200 text-base leading-normal">{tip}</div>}

      <div className="flex-1 min-h-6" />

      {/* Desktop Save; on phones the bottom bar below takes over. */}
      <div className="hidden lg:block">
        {problem && <p className="text-remove font-medium mb-3">{problem}</p>}
        <Button variant="primary" size="lg" className="w-full" disabled={!!problem} onClick={onSave}>
          <Check /> Save
        </Button>
      </div>

      <div className="lg:mt-4 text-base text-muted flex flex-col gap-2.5">
        {!hideFormat && (
          <label className="flex items-center gap-2.5">
            Save as
            <span className="relative">
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as typeof format)}
                className="appearance-none pl-2.5 pr-8 py-1 border border-line rounded-lg text-ink font-semibold bg-card cursor-pointer"
              >
                {formatsFor(hasVideo).map((id) => (
                  <option key={id} value={id}>
                    {FORMATS[id].label}
                  </option>
                ))}
              </select>
              <ChevronDown className="size-4 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-ink" />
            </span>
          </label>
        )}
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input type="checkbox" checked={smaller} onChange={(e) => setSmaller(e.target.checked)} className="size-[22px] accent-primary cursor-pointer" />
          Make file smaller
        </label>
      </div>
    </Card>

    {/* Phones: Save stays one tap away at the bottom of the screen. */}
    <div className="lg:hidden fixed inset-x-0 bottom-0 z-20 bg-card/95 backdrop-blur border-t border-line px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
      {problem && <p className="text-remove font-medium text-[15px] mb-2">{problem}</p>}
      <div className="flex items-center gap-3">
        <div className="min-w-0">
          <div className="text-muted text-sm">New file</div>
          <div className="font-extrabold text-xl leading-tight whitespace-nowrap">{formatLength(newLength)}</div>
        </div>
        <Button variant="primary" className="ml-auto flex-1 max-w-[220px]" disabled={!!problem} onClick={onSave}>
          <Check /> Save
        </Button>
      </div>
    </div>
    </>
  );
}
