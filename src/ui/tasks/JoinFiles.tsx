import { ArrowDown, ArrowUp, Plus, Undo2, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { fixFormat, orderedSources, useStore } from '../../model/store';
import { formatLength } from '../../lib/time';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FileCard } from '../components/FileCard';
import { SaveCard } from '../components/SaveCard';
import { loadSource } from '../loadSource';
import { ACCEPT } from '../steps/PickFile';
import { TaskHeader } from './TaskHeader';

export function JoinFiles({ onSave }: { onSave(): void }) {
  const s = useStore();
  const files = orderedSources(s);
  const input = useRef<HTMLInputElement>(null);
  const anyVideo = files.some((f) => f.info?.hasVideo);
  const allAudio = files.every((f) => f.info && !f.info.hasVideo);
  const total = files.reduce((sum, f) => sum + (f.info?.duration ?? 0), 0);
  const reading = files.some((f) => !f.info && !f.error);
  const broken = files.find((f) => f.error);

  useEffect(() => fixFormat(anyVideo), [anyVideo]);

  const add = (list: FileList | null) => {
    for (const file of Array.from(list ?? [])) loadSource(s.addSource(file));
    if (input.current) input.current.value = '';
  };

  const problem = broken
    ? `"${broken.file.name}" can't be read. Take it out to continue.`
    : files.length < 2
      ? 'Add at least one more file to join.'
      : reading
        ? 'Reading files…'
        : null;

  return (
    <div className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-32 lg:pb-8">
      <TaskHeader title="Join files" tip="Put the files in the order you want them to play" />

      <div className="grid lg:grid-cols-[1fr_330px] gap-5 mt-4">
        <div className="min-w-0">
          <ol className="flex flex-col gap-3">
            {files.map((f, i) => (
              <li key={f.id} className="flex items-start sm:items-center gap-2 sm:gap-3">
                <span className="mt-4 sm:mt-0 size-7 sm:size-9 text-sm sm:text-base shrink-0 rounded-full bg-primary-soft text-primary font-bold grid place-items-center">{i + 1}</span>
                <Card className="flex-1 min-w-0">
                  <FileCard src={f}>
                    <IconButton label="Move up" disabled={i === 0} onClick={() => s.moveSource(f.id, -1)}><ArrowUp /></IconButton>
                    <IconButton label="Move down" disabled={i === files.length - 1} onClick={() => s.moveSource(f.id, 1)}><ArrowDown /></IconButton>
                    <IconButton label="Take out" danger onClick={() => s.dropSource(f.id)}><X /></IconButton>
                  </FileCard>
                </Card>
              </li>
            ))}
          </ol>

          <div className="flex flex-wrap gap-3 mt-5 sm:ml-12">
            <Button variant="primary" className="flex-1 sm:flex-none" onClick={() => input.current?.click()}>
              <Plus /> Add {files.length < 2 ? 'another' : 'more'} file{files.length < 2 ? '' : 's'}
            </Button>
            <Button onClick={s.undo} disabled={s.history.length === 0}>
              <Undo2 /> Undo
            </Button>
            <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => add(e.target.files)} />
          </div>

          {anyVideo && files.some((f) => f.info && !f.info.hasVideo) && (
            <p className="mt-5 sm:ml-12 text-muted">Audio files will show a black screen while they play in the video.</p>
          )}
        </div>

        <SaveCard
          newLength={total}
          hasVideo={anyVideo}
          onSave={onSave}
          problem={problem}
          tip={
            <>
              <b className="block mb-0.5">Tip</b>
              {allAudio ? 'The files will play one after another with no gap.' : 'Videos of different sizes are fitted to the size of the first one.'}
            </>
          }
        >
          <div className="text-[15px] text-muted font-medium">{files.length} files</div>
          {files.map((f, i) => (
            <div key={f.id} className="flex items-center gap-2.5">
              <span className="text-faint tabular w-4">{i + 1}</span>
              <span className="truncate">{f.file.name}</span>
              <span className="ml-auto text-muted text-[15px] whitespace-nowrap">{f.info ? formatLength(f.info.duration) : '…'}</span>
            </div>
          ))}
        </SaveCard>
      </div>
    </div>
  );
}

function IconButton(p: { label: string; disabled?: boolean; danger?: boolean; onClick(): void; children: React.ReactNode }) {
  return (
    <button
      aria-label={p.label}
      title={p.label}
      disabled={p.disabled}
      onClick={p.onClick}
      className={`size-11 rounded-xl border border-line bg-card grid place-items-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed [&_svg]:size-5 ${
        p.danger ? 'hover:text-remove hover:border-remove' : 'hover:border-faint'
      }`}
    >
      {p.children}
    </button>
  );
}
