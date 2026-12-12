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
      <div className="page py-8 sm:py-16 grid place-items-center">
        <Card className="w-full max-w-xl p-6 sm:p-10">
          <TriangleAlert className="size-8 text-remove-ink" />
          <h1 className="text-title font-semibold mt-4">Saving stopped</h1>
          <p className="text-muted mt-2">{error}</p>
          <div className="flex flex-col-reverse sm:flex-row gap-3 mt-8">
            <Button className="w-full sm:flex-1" onClick={() => goTo('edit')}>Go back</Button>
            <Button variant="primary" className="w-full sm:flex-1" onClick={() => { started.current = Date.now(); startSave(); }}>Try again</Button>
          </div>
          <details className="mt-6 text-meta text-muted">
            <summary className="cursor-pointer min-h-11 flex items-center">Technical details</summary>
            <pre className="mt-2 whitespace-pre-wrap break-all font-mono bg-raised rounded-control p-3 max-h-48 overflow-auto">{saveDetails() || 'No details'}</pre>
          </details>
        </Card>
      </div>
    );
  }

  const elapsed = (Date.now() - started.current) / 1000;
  const left = progress > 0.03 ? (elapsed / progress) * (1 - progress) : null;
  const pct = Math.round(progress * 100);

  return (
    <div className="page py-8 sm:py-16 grid place-items-center">
      <Card className="w-full max-w-xl p-6 sm:p-10" aria-live="polite">
        <h1 className="text-title font-semibold">Saving your file</h1>
        <p className="text-muted mt-2">This happens on your computer. Keep this tab open until it's done.</p>
        <div
          className="h-3 rounded-full bg-raised border border-line mt-8 overflow-hidden"
          role="progressbar"
          aria-label="Saving"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full bg-tape origin-left transition-transform duration-300" style={{ transform: `scaleX(${Math.max(0.02, progress)})` }} />
        </div>
        <div className="flex justify-between mt-2 text-meta text-muted">
          <span><span className="font-mono text-ink">{pct}%</span> done</span>
          <span>{left === null ? 'Getting ready' : left < 5 ? 'Almost done' : `About ${formatLength(Math.ceil(left / 5) * 5)} left`}</span>
        </div>
        <Button className="w-full mt-8" onClick={cancelSave}>Cancel</Button>
      </Card>
    </div>
  );
}
