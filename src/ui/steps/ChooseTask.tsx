import { History, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { forget, loadSaved, type SavedEdit } from '../../model/autosave';
import { useStore, type Task } from '../../model/store';
import { FORMATS } from '../../engine/formats';
import { formatClock } from '../../lib/time';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FileCard } from '../components/FileCard';
import { TaskDiagram } from '../components/Art';

const TASKS: { id: Task; title: string; text: string }[] = [
  { id: 'keep', title: 'Keep only a part', text: 'Cut off the beginning or the end, for example to keep the best 30 seconds' },
  { id: 'remove', title: 'Remove a part', text: 'Take out a section from the middle, like a mistake or a boring bit' },
  { id: 'join', title: 'Join files', text: 'Put two or more files together so they play one after another' },
  { id: 'change', title: 'Change file type', text: "Save it as MP3, MP4 or another type, for example a video's sound as a song" },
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
    <div className="page py-6 sm:py-8">
      <Card>
        <FileCard src={src}>
          <Button onClick={startOver}>Pick a different file</Button>
        </FileCard>
      </Card>

      {src.file.size > BIG_FILE && (
        <p className="mt-4 flex items-center gap-2 text-remove-ink font-semibold">
          <TriangleAlert /> This is a very big file, and saving it may fail in the browser. Files under 2 GB work best.
        </p>
      )}

      {saved && (
        <Card className="mt-4 p-4 sm:p-5 flex flex-wrap items-center gap-4">
          <History className="text-muted" />
          <div className="min-w-0">
            <div className="font-semibold">You were editing this file</div>
            <div className="text-meta text-muted">{describeSaved(saved)}</div>
          </div>
          <div className="w-full sm:w-auto sm:ml-auto grid grid-cols-2 sm:flex gap-2">
            <Button onClick={() => { forget(src.file); setSaved(null); }}>Start fresh</Button>
            <Button variant="primary" onClick={() => resume(saved)}>Continue</Button>
          </div>
        </Card>
      )}

      <h2 className="mt-8 text-title">What do you want to do?</h2>
      <div className="grid md:grid-cols-2 gap-5 mt-4">
        {TASKS.map(({ id, title, text }) => (
          <button
            key={id}
            disabled={!ready}
            onClick={() => chooseTask(id)}
            className="text-left bg-card border-2 border-line rounded-panel p-3 grid sm:grid-cols-[minmax(0,220px)_1fr] items-center gap-x-6 gap-y-3 cursor-pointer
                       transition-[border-color,box-shadow,transform] hover:border-ink hover:shadow-[0_4px_0_var(--color-ink)] hover:-translate-y-0.5
                       active:translate-y-0 active:shadow-none disabled:opacity-50 disabled:cursor-wait disabled:hover:translate-y-0 disabled:hover:shadow-none disabled:hover:border-line"
          >
            <TaskDiagram task={id} />
            <span className="min-w-0 px-2 pb-2 sm:p-0 sm:pr-2">
              <span className="block display text-[26px] leading-8">{title}</span>
              <span className="block text-muted mt-1">{text}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function describeSaved(s: SavedEdit): string {
  if (s.task === 'keep' && s.keep) return `Keep only a part, keeping ${formatClock(s.keep.start)} to ${formatClock(s.keep.end)}`;
  if (s.task === 'remove') return `Remove a part, ${s.removed.length} part${s.removed.length === 1 ? '' : 's'} taken out`;
  return `Change file type, to ${FORMATS[s.format].label}`;
}
