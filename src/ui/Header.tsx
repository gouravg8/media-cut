import { Check, Lock, Scissors } from 'lucide-react';
import { Fragment } from 'react';

const STEPS = ['Pick a file', 'Choose what to do', 'Adjust & save'];

/** current: 0-based index of the active step; 3 = all done */
export function Header({ current }: { current: number }) {
  return (
    <header className="h-16 sm:h-[76px] shrink-0 px-4 sm:px-6 md:px-10 flex items-center justify-between gap-3 bg-card border-b border-line">
      <div className="flex items-center gap-3 font-bold text-xl lg:w-[340px]">
        <div className="size-[38px] rounded-[11px] bg-gradient-to-br from-indigo-500 to-primary text-white grid place-items-center">
          <Scissors className="size-5" />
        </div>
        <span className="hidden md:inline">Local Media Alter</span>
      </div>

      <p className="lg:hidden text-muted text-[15px] whitespace-nowrap" aria-live="polite">
        {current < STEPS.length ? <>Step {current + 1} of {STEPS.length}: <span className="text-ink font-semibold">{STEPS[current]}</span></> : <span className="text-keep font-semibold">All done</span>}
      </p>

      <ol className="hidden lg:flex items-center gap-3.5 text-muted text-base" aria-label="Progress">
        {STEPS.map((label, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <Fragment key={label}>
              {i > 0 && <li aria-hidden className="w-11 h-0.5 bg-line" />}
              <li className={`flex items-center gap-2.5 ${active ? 'text-ink font-semibold' : ''}`}
                  aria-current={active ? 'step' : undefined}>
                <span
                  className={`size-[30px] rounded-full grid place-items-center text-[15px] font-bold border-2 ${
                    active ? 'bg-primary border-primary text-white'
                    : done ? 'bg-keep-soft border-keep-soft text-keep'
                    : 'bg-card border-line'}`}
                >
                  {done ? <Check className="size-4" strokeWidth={3} /> : i + 1}
                </span>
                {label}
              </li>
            </Fragment>
          );
        })}
      </ol>

      <div className="lg:w-[340px] flex justify-end">
        <span className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-full bg-keep-soft text-green-700 dark:text-green-400 font-semibold text-[15px]">
          <Lock className="size-4" /> <span className="hidden sm:inline">Stays on this computer</span>
        </span>
      </div>
    </header>
  );
}
