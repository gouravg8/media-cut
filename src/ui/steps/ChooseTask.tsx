import { ArrowRight, Link2, RefreshCw, Scissors, Trash2, TriangleAlert } from 'lucide-react';
import { useStore, type Task } from '../../model/store';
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
  if (!src) return null;
  const ready = !!src.info && !src.error;

  return (
    <div className="w-full max-w-[1000px] mx-auto px-6 py-9">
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

      <h2 className="mt-8 text-[30px] font-bold tracking-tight">What do you want to do?</h2>
      <div className="grid md:grid-cols-2 gap-5 mt-4">
        {TASKS.map(({ id, title, text, eg, Icon, tone }) => (
          <button
            key={id}
            disabled={!ready}
            onClick={() => chooseTask(id)}
            className="group text-left bg-card border border-line rounded-[var(--radius-card)] shadow-[var(--shadow-card)] p-6 flex items-center gap-5 transition cursor-pointer
                       hover:border-primary hover:ring-1 hover:ring-primary hover:shadow-[0_10px_30px_rgba(79,70,229,.18)]
                       focus-visible:outline-3 focus-visible:outline-primary disabled:opacity-50 disabled:cursor-wait"
          >
            <span className={`size-[68px] rounded-2xl grid place-items-center shrink-0 ${tone}`}>
              <Icon className="size-8" />
            </span>
            <span className="min-w-0">
              <span className="block text-[23px] font-bold">{title}</span>
              <span className="block text-muted">{text}</span>
              <span className="block text-faint text-[15px] mt-1">{eg}</span>
            </span>
            <ArrowRight className="ml-auto size-6 text-faint group-hover:text-primary shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
