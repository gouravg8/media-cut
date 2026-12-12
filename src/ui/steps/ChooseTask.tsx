import { ArrowRight, History, Link2, RefreshCw, Scissors, Trash2, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { forget, loadSaved, type SavedEdit } from '../../model/autosave';
import { useStore, type Task } from '../../model/store';
import { FORMATS } from '../../engine/formats';
import { formatClock } from '../../lib/time';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FileCard } from '../components/FileCard';

const TASKS: { id: Task; title: string; text: string; eg: string; Icon: typeof Scissors; tone: string }[] = [
  { id: 'keep', title: 'Keep only a part', text: 'Cut off the beginning or the end', eg: 'e.g. keep just the best 30 seconds', Icon: Scissors, tone: 'bg-keep-soft text-keep' },
  { id: 'remove', title: 'Remove a part', text: 'Delete a section from the middle', eg: 'e.g. remove a boring bit or a mistake', Icon: Trash2, tone: 'bg-remove-soft text-remove' },
  { id: 'join', title: 'Join files', text: 'Put two or more files together', eg: 'e.g. combine 3 clips into one video', Icon: Link2, tone: 'bg-amber-soft text-amber' },
  { id: 'change', title: 'Change file type', text: 'Make it MP3, MP4 and more', eg: 'e.g. turn this video into an MP3 song', Icon: RefreshCw, tone: 'bg-primary-soft text-primary' },
];

const BIG_FILE = 2_000_000_000;

export function ChooseTask() {
  const src = useStore((s) => s.sources[0]);
  const chooseTask = useStore((s) => s.chooseTask);
  const startOver = useStore((s) => s.startOver);
  const resume = useStore((s) => s.resume);
  const [saved, setSaved] = useState<SavedEdit | null>(null);
  const ready = !!src?.info && !src.error;

  // Offer to continue if this exact file was edited before.
  useEffect(() => {
    setSaved(null);
    if (src && ready) loadSaved(src.file).then((x) => setSaved(x ?? null));
  }, [src?.id, ready]);

  if (!src) return null;

  return (
    <div className="w-full max-w-[1000px] mx-auto px-4 sm:px-6 py-5 sm:py-9">
      <Card>
        <FileCard src={src}>
          <button className="text-primary font-semibold hover:underline cursor-pointer" onClick={startOver}>
            Pick a different file
          </button>
        </FileCard>
      </Card>

      {src.file.size > BIG_FILE && (
        <p className="mt-4 flex items-center gap-2 text-amber font-medium">
          <TriangleAlert className="size-5" /> This is a very big file. Saving may fail in the browser. Files under 2 GB work best.
        </p>
      )}

      {saved && (
        <Card className="mt-5 p-4 sm:p-5 flex flex-wrap items-center gap-4 border-primary/40 bg-primary-soft">
          <span className="size-12 rounded-xl bg-card text-primary grid place-items-center shrink-0">
            <History className="size-6" />
          </span>
          <div className="min-w-0">
            <div className="font-bold text-lg">Welcome back! You were editing this file.</div>
            <div className="text-muted">{describeSaved(saved)}</div>
          </div>
          <div className="w-full sm:w-auto sm:ml-auto grid grid-cols-2 sm:flex gap-2.5">
            <Button onClick={() => { forget(src.file); setSaved(null); }}>Start fresh</Button>
            <Button variant="primary" onClick={() => resume(saved)}>Continue</Button>
          </div>
        </Card>
      )}

      <h2 className="mt-6 sm:mt-8 text-[24px] sm:text-[30px] font-bold tracking-tight">What do you want to do?</h2>
      <div className="grid md:grid-cols-2 gap-3 sm:gap-5 mt-4">
        {TASKS.map(({ id, title, text, eg, Icon, tone }) => (
          <button
            key={id}
            disabled={!ready}
            onClick={() => chooseTask(id)}
            className="group text-left bg-card border border-line rounded-[var(--radius-card)] shadow-[var(--shadow-card)] p-4 sm:p-6 flex items-center gap-4 sm:gap-5 transition cursor-pointer
                       hover:border-primary hover:ring-1 hover:ring-primary hover:shadow-[0_10px_30px_rgba(79,70,229,.18)]
                       focus-visible:outline-3 focus-visible:outline-primary disabled:opacity-50 disabled:cursor-wait"
          >
            <span className={`size-12 sm:size-[68px] rounded-xl sm:rounded-2xl grid place-items-center shrink-0 ${tone}`}>
              <Icon className="size-6 sm:size-8" />
            </span>
            <span className="min-w-0">
              <span className="block text-[20px] sm:text-[23px] font-bold leading-snug">{title}</span>
              <span className="block text-muted">{text}</span>
              <span className="block text-faint text-[15px] mt-1">{eg}</span>
            </span>
            <ArrowRight className="hidden sm:block ml-auto size-6 text-faint group-hover:text-primary shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}

function describeSaved(s: SavedEdit): string {
  if (s.task === 'keep' && s.keep) return `Keep only a part · keeping ${formatClock(s.keep.start)} – ${formatClock(s.keep.end)}`;
  if (s.task === 'remove') return `Remove a part · ${s.removed.length} part${s.removed.length === 1 ? '' : 's'} removed`;
  return `Change file type · to ${FORMATS[s.format].label}`;
}
