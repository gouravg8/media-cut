import { ArrowDown, ArrowUp, Plus, Undo2, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { fixFormat, orderedSources, useStore } from '../../model/store';
import { formatLength } from '../../lib/time';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { FileCard } from '../components/FileCard';
import { SaveCard, SummaryRow } from '../components/SaveCard';
import { ACCEPT, loadSource } from '../loadSource';
import { TaskHeader } from './TaskHeader';
import { useFlip } from '../motion';

export function JoinFiles({ onSave }: { onSave(): void }) {
  const s = useStore();
  const list = useFlip<HTMLOListElement>();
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
    <div className="page pt-4 sm:pt-6 pb-32 lg:pb-8">
      <TaskHeader title="Join files" tip="Put the files in the order you want them to play" />

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 mt-4">
        <div className="min-w-0">
          <ol ref={list} className="flex flex-col gap-3">
            {files.map((f, i) => (
              <li key={f.id} className="relative flex items-start sm:items-center gap-3">
                <span className="mt-4 sm:mt-0 w-5 shrink-0 text-right display text-lead text-muted">{i + 1}</span>
                <Card data-flip={f.id} className="flex-1 min-w-0">
                  <FileCard src={f}>
                    <IconButton label="Move up" disabled={i === 0} onClick={() => s.moveSource(f.id, -1)}><ArrowUp /></IconButton>
                    <IconButton label="Move down" disabled={i === files.length - 1} onClick={() => s.moveSource(f.id, 1)}><ArrowDown /></IconButton>
                    <IconButton label="Take out" danger onClick={() => s.dropSource(f.id)}><X /></IconButton>
                  </FileCard>
                </Card>
                {/* A dashed seam joins this file to the next one */}
                {i < files.length - 1 && <span aria-hidden className="absolute z-10 left-[78px] sm:left-[90px] -bottom-4 h-5 border-l-[3px] border-dashed border-coral" />}
              </li>
            ))}
          </ol>

          <div className="flex flex-wrap gap-3 mt-6 sm:ml-8">
            <Button className="flex-1 sm:flex-none" onClick={() => input.current?.click()}>
              <Plus /> Add {files.length < 2 ? 'another' : 'more'} file{files.length < 2 ? '' : 's'}
            </Button>
            <Button onClick={s.undo} disabled={s.history.length === 0}>
              <Undo2 /> Undo
            </Button>
            <input ref={input} type="file" accept={ACCEPT.media} multiple hidden onChange={(e) => add(e.target.files)} />
          </div>

          {anyVideo && files.some((f) => f.info && !f.info.hasVideo) && (
            <p className="mt-6 sm:ml-8 text-muted">Audio files show a black picture while they play in the video</p>
          )}
        </div>

        <SaveCard
          newLength={total}
          hasVideo={anyVideo}
          onSave={onSave}
          problem={problem}
          tip={allAudio ? 'The files play one after another with no gap' : 'Videos of different sizes are fitted to the size of the first one'}
        >
          <div className="text-meta text-muted">{files.length} files</div>
          {files.map((f, i) => (
            <SummaryRow
              key={f.id}
              swatch={i % 2 ? 'bg-blue' : 'bg-coral'}
              text={f.file.name}
              extra={f.info ? formatLength(f.info.duration) : '…'}
            />
          ))}
        </SaveCard>
      </div>
    </div>
  );
}
