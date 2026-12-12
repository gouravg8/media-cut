import { ArrowLeft } from 'lucide-react';
import { useStore } from '../../model/store';
import { IconButton } from '../components/Button';

export function TaskHeader({ title, tip }: { title: string; tip?: string }) {
  const goTo = useStore((s) => s.goTo);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <IconButton label="Back" onClick={() => goTo('task')}>
        <ArrowLeft />
      </IconButton>
      <h1 className="text-title font-semibold">{title}</h1>
      {tip && <p className="w-full md:w-auto md:ml-auto text-muted">{tip}</p>}
    </div>
  );
}
