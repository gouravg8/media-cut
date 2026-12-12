import { Check, Lock, Scissors } from 'lucide-react';
import { Fragment } from 'react';

const STEPS = ['Pick a file', 'Choose what to do', 'Adjust and save'];

/** current: 0-based index of the active step; 3 = all done */
export function Header({ current }: { current: number }) {
  return (
    <header className="shrink-0 border-b border-line">
      <div className="page h-16 grid grid-cols-[auto_1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div className="flex items-center gap-3 font-semibold text-lead">
          <span className="size-9 rounded-control bg-ink text-bg grid place-items-center" aria-hidden>
            <Scissors />
          </span>
          <span className="hidden md:inline">Local Media Alter</span>
        </div>

        <p className="lg:hidden text-meta text-muted whitespace-nowrap justify-self-center" aria-live="polite">
          {current < STEPS.length ? (
            <>Step {current + 1} of {STEPS.length}: <span className="text-ink font-semibold">{STEPS[current]}</span></>
          ) : (
            <span className="text-ink font-semibold">All done</span>
          )}
        </p>

        <ol className="hidden lg:flex items-center gap-3 text-meta text-muted" aria-label="Progress">
          {STEPS.map((label, i) => {
            const done = i < current;
            const active = i === current;
            return (
              <Fragment key={label}>
                {i > 0 && <li aria-hidden className="w-8 h-px bg-line-strong" />}
                <li className={`flex items-center gap-2 ${active ? 'text-ink font-semibold' : ''}`} aria-current={active ? 'step' : undefined}>
                  <span
                    className={`size-7 rounded-full grid place-items-center font-semibold border ${
                      active ? 'bg-ink border-ink text-bg' : done ? 'border-ink text-ink' : 'border-line-strong'
                    }`}
                  >
                    {done ? <Check className="size-4" strokeWidth={2.5} /> : i + 1}
                  </span>
                  {label}
                </li>
              </Fragment>
            );
          })}
        </ol>

        <p className="justify-self-end flex items-center gap-2 text-meta text-muted" title="Your file stays on this computer">
          <Lock />
          <span className="hidden sm:inline">Your file stays on this computer</span>
        </p>
      </div>
    </header>
  );
}
