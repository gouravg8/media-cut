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

/** Side panel for audio and video: the new length, plus "Save as" and "Make file smaller". */
export function SaveCard({ newLength, oldLength, hasVideo, children, tip, problem, onSave, hideFormat }: Props) {
  const format = useStore((s) => s.format);
  const smaller = useStore((s) => s.smaller);
  const setFormat = useStore((s) => s.setFormat);
  const setSmaller = useStore((s) => s.setSmaller);

  return (
    <SavePanel
      figure={formatLength(newLength)}
      was={oldLength !== undefined ? formatLength(oldLength) : undefined}
      tip={tip}
      problem={problem}
      onSave={onSave}
      options={
        <>
          {!hideFormat && (
            <SelectRow
              label="Save as"
              value={format}
              onChange={(v) => setFormat(v as typeof format)}
              options={formatsFor(hasVideo).map((id) => ({ value: id, label: FORMATS[id].label }))}
            />
          )}
          <label className="min-h-11 flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={smaller} onChange={(e) => setSmaller(e.target.checked)} className="size-5 accent-coral cursor-pointer" />
            Make file smaller
          </label>
        </>
      }
    >
      {children}
    </SavePanel>
  );
}

interface PanelProps {
  /** "Your new file", "Your new photos", "Your new PDF" */
  label?: string;
  /** The big line: "3 min 42 sec", "1.1 MB", "9 pages" */
  figure: ReactNode;
  /** What it was before, shown crossed out */
  was?: ReactNode;
  children?: ReactNode;
  tip?: ReactNode;
  problem?: string | null;
  options?: ReactNode;
  saveLabel?: string;
  onSave(): void;
}

/** Side panel: what the new file will be like, plus the one Save button (at the bottom of the screen on phones). */
export function SavePanel({ label = 'Your new file', figure, was, children, tip, problem, options, saveLabel = 'Save', onSave }: PanelProps) {
  return (
    <>
      <Card className="p-5 sm:p-6 flex flex-col">
        <h2 className="font-sans font-normal tracking-normal text-meta text-muted">{label}</h2>
        <div className="mt-1 display text-figure break-words">{figure}</div>
        {was !== undefined && (
          <div className="text-meta text-muted">
            was <span className="line-through">{was}</span>
          </div>
        )}

        {children && <div className="mt-5 border-t border-line pt-4 flex flex-col gap-2">{children}</div>}

        {tip && <p className="mt-5 text-meta text-muted">{tip}</p>}

        <div className="flex-1 min-h-6" />

        {/* Desktop Save; on phones the bottom bar below takes over. */}
        <div className="hidden lg:block">
          {problem && <p className="text-remove-ink text-meta font-semibold mb-3">{problem}</p>}
          <Button variant="primary" size="lg" className="w-full" disabled={!!problem} onClick={onSave}>
            <Check /> {saveLabel}
          </Button>
        </div>

        {options && <div className="lg:mt-4 text-meta text-muted flex flex-col gap-1">{options}</div>}
      </Card>

      {/* Phones: Save stays one tap away at the bottom of the screen. */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-20 bg-card border-t border-line shadow-[0_-8px_24px_rgb(0_0_0/0.06)] px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        {problem && <p className="text-remove-ink text-meta font-semibold mb-2">{problem}</p>}
        <div className="flex items-center gap-3">
          <div className="min-w-0">
            <div className="text-meta text-muted">{label.replace(/^Your new /, 'New ').replace(/^./, (c) => c.toUpperCase())}</div>
            <div className="display text-lead whitespace-nowrap truncate">{figure}</div>
          </div>
          <Button variant="primary" className="ml-auto flex-1 max-w-56" disabled={!!problem} onClick={onSave}>
            <Check /> {saveLabel}
          </Button>
        </div>
      </div>
    </>
  );
}

/** "Save as [MP4 video ⌄]" */
export function SelectRow({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange(v: string): void }) {
  return (
    <label className="min-h-11 flex items-center gap-3">
      {label}
      <span className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="appearance-none h-11 pl-4 pr-9 border-2 border-line-strong rounded-control text-ink font-semibold bg-card cursor-pointer hover:bg-raised transition-colors"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-ink" />
      </span>
    </label>
  );
}

/** One line in the side panel: a colour swatch, what it is, and how long. */
export function SummaryRow(p: { swatch: string; text: ReactNode; extra?: string; active?: boolean; onClick?(): void; action?: ReactNode }) {
  return (
    <div
      className={`min-h-11 flex items-center gap-3 rounded-xl -mx-2 px-2 ${p.active ? 'bg-raised' : ''} ${p.onClick ? 'cursor-pointer' : ''}`}
      onClick={p.onClick}
    >
      <span className={`size-3.5 rounded-[4px] shrink-0 ${p.swatch}`} />
      <span className="min-w-0 truncate">{p.text}</span>
      {p.extra && <span className="ml-auto text-meta text-muted whitespace-nowrap">{p.extra}</span>}
      {p.action}
    </div>
  );
}
