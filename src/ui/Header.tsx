import { Check, Lock, Scissors } from 'lucide-react';

const STEPS = ['Pick a file', 'Choose what to do', 'Adjust and save'];

/** current: 0-based index of the active step; 3 = all done */
export function Header({ current }: { current: number }) {
  return (
    <header className="shrink-0">
      <div className="page h-[76px] grid grid-cols-[auto_1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div className="flex items-center gap-2.5">
          <span className="size-10 rounded-[14px] bg-coral text-on-coral grid place-items-center -rotate-6" aria-hidden>
            <Scissors />
          </span>
          <span className="hidden md:inline display text-[25px] leading-none">MediaCut</span>
        </div>

        <p className="lg:hidden text-meta text-muted whitespace-nowrap justify-self-center" aria-live="polite">
          {current < STEPS.length ? (
            <>Step {current + 1} of {STEPS.length}: <span className="text-ink font-semibold">{STEPS[current]}</span></>
          ) : (
            <span className="text-ink font-semibold">All done</span>
          )}
        </p>

        <ol className="hidden lg:flex items-center gap-1.5 p-1.5 bg-card border border-line rounded-full text-meta text-muted" aria-label="Progress">
          {STEPS.map((label, i) => {
            const done = i < current;
            const active = i === current;
            return (
              <li
                key={label}
                className={`h-9 flex items-center gap-2 pl-1.5 pr-4 rounded-full ${active ? 'bg-ink text-bg font-semibold' : done ? 'text-ink' : ''}`}
                aria-current={active ? 'step' : undefined}
              >
                <span
                  className={`size-[26px] rounded-full grid place-items-center font-bold text-[14px] ${
                    active ? 'bg-coral text-on-coral' : done ? 'bg-keep-soft text-keep-ink' : 'bg-raised text-muted'
                  }`}
                >
                  {done ? <Check className="size-4" strokeWidth={2.75} /> : i + 1}
                </span>
                {label}
              </li>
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
