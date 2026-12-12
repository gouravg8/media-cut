import { Check, Download, ExternalLink, Lock } from 'lucide-react';
import { useStore } from '../../model/store';
import { formatLength, formatSize } from '../../lib/time';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Thumb } from '../components/FileCard';
import { downloadResult } from '../save';

export function Done() {
  const result = useStore((s) => s.result);
  const main = useStore((s) => s.sources.find((x) => x.id === s.order[0]) ?? s.sources[0]);
  const startOver = useStore((s) => s.startOver);
  const goTo = useStore((s) => s.goTo);
  if (!result) return null;

  return (
    <div className="grid place-items-center px-4 sm:px-6 py-8 sm:py-16">
      <Card className="w-full max-w-[560px] p-6 sm:p-10 text-center">
        <div className="size-24 mx-auto rounded-full bg-keep text-white grid place-items-center ring-[12px] ring-keep-soft">
          <Check className="size-12" strokeWidth={3} />
        </div>
        <h2 className="text-[24px] sm:text-[28px] font-bold mt-7">Done! Your file is saved.</h2>
        <p className="text-muted text-lg mt-1.5">It's in your Downloads folder.</p>

        <div className="flex items-center gap-4 p-3.5 mt-7 text-left border border-line rounded-xl bg-bg">
          {main && <Thumb src={main} className="w-24 h-14 shrink-0" />}
          <div className="min-w-0">
            <div className="font-bold text-lg truncate">{result.name}</div>
            <div className="text-muted text-[15px]">{formatLength(result.duration)} · {formatSize(result.size)}</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mt-7">
          <Button variant="primary" size="lg" className="w-full sm:flex-1 !px-5" onClick={() => window.open(result.url, '_blank')}>
            <ExternalLink /> Open file
          </Button>
          <Button size="lg" className="w-full sm:flex-1 !px-5" onClick={startOver}>Edit another file</Button>
        </div>
        <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 mt-5 text-[15px]">
          <button className="text-primary font-semibold hover:underline cursor-pointer inline-flex items-center gap-1.5" onClick={downloadResult}>
            <Download className="size-4" /> Download again
          </button>
          <button className="text-primary font-semibold hover:underline cursor-pointer" onClick={() => goTo('edit')}>
            Change something
          </button>
        </div>
        <p className="mt-6 text-muted text-[15px] flex items-center justify-center gap-2">
          <Lock className="size-4" /> Your original file was not changed.
        </p>
      </Card>
    </div>
  );
}
