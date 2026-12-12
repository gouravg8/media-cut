import { TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../model/store';
import { formatLength } from '../../lib/time';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { cancelSave, saveDetails, startSave } from '../save';

export function Saving() {
  const progress = useStore((s) => s.progress);
  const error = useStore((s) => s.saveError);
  const goTo = useStore((s) => s.goTo);
  const started = useRef(Date.now());
  const [, tick] = useState(0);

  // Re-render every second so "time left" keeps counting even between progress updates.
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  if (error) {
    return (
      <div className="grid place-items-center px-4 sm:px-6 py-8 sm:py-16">
        <Card className="w-full max-w-[560px] p-6 sm:p-10 text-center">
          <div className="size-24 mx-auto rounded-full bg-remove-soft text-remove grid place-items-center">
            <TriangleAlert className="size-12" />
          </div>
          <h2 className="text-[28px] font-bold mt-6">Sorry, that didn't work</h2>
          <p className="text-muted text-lg mt-1.5">{error}</p>
          <div className="flex flex-col-reverse sm:flex-row gap-3 mt-7">
            <Button className="w-full sm:flex-1" onClick={() => goTo('edit')}>Go back</Button>
            <Button variant="primary" className="w-full sm:flex-1" onClick={() => { started.current = Date.now(); startSave(); }}>Try again</Button>
          </div>
          <details className="mt-6 text-left text-sm text-muted">
            <summary className="cursor-pointer">Technical details</summary>
            <pre className="mt-2 whitespace-pre-wrap break-all bg-bg rounded-lg p-3 max-h-48 overflow-auto">{saveDetails() || 'No details'}</pre>
          </details>
        </Card>
      </div>
    );
  }

  const elapsed = (Date.now() - started.current) / 1000;
  const left = progress > 0.03 ? (elapsed / progress) * (1 - progress) : null;
  const pct = Math.round(progress * 100);

  return (
    <div className="grid place-items-center px-4 sm:px-6 py-8 sm:py-16">
      <Card className="w-full max-w-[560px] p-6 sm:p-10 text-center" aria-live="polite">
        <div className="size-24 mx-auto rounded-full border-[9px] border-primary-soft border-t-primary animate-spin" />
        <h2 className="text-[28px] font-bold mt-6">Saving your file…</h2>
        <p className="text-muted text-lg mt-1.5">This happens on your computer. Keep this tab open.</p>
        <div className="h-3.5 rounded-full bg-primary-soft mt-7 overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-primary transition-[width] duration-300" style={{ width: `${Math.max(2, pct)}%` }} />
        </div>
        <div className="flex justify-between mt-2.5 text-muted">
          <span>{pct}% done</span>
          <span>{left === null ? 'Getting ready…' : left < 5 ? 'Almost done' : `about ${formatLength(Math.ceil(left / 5) * 5)} left`}</span>
        </div>
        <Button className="w-full mt-7" onClick={cancelSave}>Cancel</Button>
      </Card>
    </div>
  );
}
