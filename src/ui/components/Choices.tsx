import { Check } from 'lucide-react';

export interface Choice<T extends string> {
  id: T;
  label: string;
  hint?: string;
}

/** A row of big choices; the chosen one gets an ink edge and a coral tick. */
export function Choices<T extends string>({ title, options, value, onPick, columns = 3 }: { title: string; options: Choice<T>[]; value: T; onPick(v: T): void; columns?: 2 | 3 | 4 }) {
  const cols = columns === 4 ? 'sm:grid-cols-2 xl:grid-cols-4' : columns === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2';
  return (
    <div className={`grid gap-3 ${cols}`} role="radiogroup" aria-label={title}>
      {options.map((o) => {
        const selected = o.id === value;
        return (
          <button
            key={o.id}
            role="radio"
            aria-checked={selected}
            onClick={() => onPick(o.id)}
            className={`text-left bg-card rounded-[20px] border-2 p-4 flex items-start gap-3 cursor-pointer transition-[border-color,box-shadow] ${
              selected ? 'border-ink shadow-[0_4px_0_var(--color-ink)]' : 'border-line hover:border-line-strong hover:bg-raised'
            }`}
          >
            <span className={`mt-0.5 size-6 rounded-full border-2 grid place-items-center shrink-0 ${selected ? 'bg-coral border-coral text-on-coral' : 'border-line-strong'}`}>
              {selected && <Check className="size-4" strokeWidth={3} />}
            </span>
            <span className="min-w-0">
              <span className="block display text-lead">{o.label}</span>
              {o.hint && <span className="block text-meta text-muted mt-0.5">{o.hint}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
