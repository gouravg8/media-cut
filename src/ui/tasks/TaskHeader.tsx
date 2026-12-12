import { ArrowLeft } from 'lucide-react';
import { useStore } from '../../model/store';

export function TaskHeader({ title, tip }: { title: string; tip?: string }) {
  const goTo = useStore((s) => s.goTo);
  return (
    <div className="flex items-center gap-3">
      <button onClick={() => goTo('task')} aria-label="Back" className="size-11 rounded-xl border border-line bg-card grid place-items-center cursor-pointer hover:border-faint">
        <ArrowLeft className="size-5" />
      </button>
      <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight">{title}</h1>
      {tip && <p className="ml-auto text-muted hidden md:block">{tip}</p>}
    </div>
  );
}
