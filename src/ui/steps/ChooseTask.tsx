import { History, Loader2, Plus, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { forget, loadSaved, type SavedEdit } from '../../model/autosave';
import { orderedPdfs, orderedPhotos, useStore, type MediaTask, type PdfTask, type PhotoTask, type Task } from '../../model/store';
import { FORMATS } from '../../engine/formats';
import { plural } from '../../engine/pdfPages';
import { formatClock, formatSize } from '../../lib/time';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FileCard } from '../components/FileCard';
import { MiniPage, TaskDiagram } from '../components/Art';
import { ACCEPT, loadPdfs, loadPhotos } from '../loadSource';

const TASKS: { id: MediaTask; title: string; text: string }[] = [
  { id: 'keep', title: 'Keep only a part', text: 'Cut off the beginning or the end, for example to keep the best 30 seconds' },
  { id: 'remove', title: 'Remove a part', text: 'Take out a section from the middle, like a mistake or a boring bit' },
  { id: 'join', title: 'Join files', text: 'Put two or more files together so they play one after another' },
  { id: 'change', title: 'Change file type', text: "Save it as MP3, MP4 or another type, for example a video's sound as a song" },
];

const BIG_FILE = 2_000_000_000;

const PHOTO_TASKS: { id: PhotoTask; title: string; text: string }[] = [
  { id: 'photo-smaller', title: 'Make file smaller', text: 'So it fits in an email or a chat message' },
  { id: 'photo-resize', title: 'Change size', text: 'Make the picture fewer pixels wide, for a website or a form' },
  { id: 'photo-crop', title: 'Crop or rotate', text: 'Cut away the edges, or turn a sideways photo the right way up' },
  { id: 'photo-type', title: 'Change file type', text: 'Turn iPhone photos into JPG so every computer can open them' },
  { id: 'photo-pdf', title: 'Turn photos into a PDF', text: 'Put several photos into one PDF, one photo per page' },
  { id: 'photo-clean', title: 'Remove hidden details', text: 'Take out where and when the photo was taken before you share it' },
];

const PDF_TASKS: { id: PdfTask; title: string; text: string }[] = [
  { id: 'pdf-join', title: 'Join PDFs', text: 'Put two or more PDFs together into one file' },
  { id: 'pdf-remove', title: 'Remove pages', text: 'Delete blank, wrong or private pages' },
  { id: 'pdf-extract', title: 'Take out some pages', text: 'Save a few pages as their own PDF, like pages 3 to 7' },
  { id: 'pdf-arrange', title: 'Reorder or rotate pages', text: 'Put pages in the right order and turn sideways pages' },
  { id: 'pdf-images', title: 'Turn pages into photos', text: 'Save each page as a JPG or PNG picture' },
];

export function ChooseTask() {
  const kind = useStore((s) => s.kind);
  if (kind === 'photo') return <ChoosePhotoTask />;
  if (kind === 'pdf') return <ChoosePdfTask />;
  return <ChooseMediaTask />;
}

function ChooseMediaTask() {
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

/** Six tasks in three columns, each with its picture on top. */
function TaskGrid<T extends Task>({ tasks, ready, later }: { tasks: { id: T; title: string; text: string }[]; ready: boolean; later?: { title: string; text: string } }) {
  const chooseTask = useStore((s) => s.chooseTask);
  return (
    <>
      <h2 className="mt-8 text-title">What do you want to do?</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-4">
        {tasks.map(({ id, title, text }) => (
          <button
            key={id}
            disabled={!ready}
            onClick={() => chooseTask(id)}
            className="text-left bg-card border-2 border-line rounded-panel p-3 flex flex-col gap-3 cursor-pointer
                       transition-[border-color,box-shadow,transform] hover:border-ink hover:shadow-[0_4px_0_var(--color-ink)] hover:-translate-y-0.5
                       active:translate-y-0 active:shadow-none disabled:opacity-50 disabled:cursor-wait disabled:hover:translate-y-0 disabled:hover:shadow-none disabled:hover:border-line"
          >
            <TaskDiagram task={id} />
            <span className="px-2 pb-2">
              <span className="block display text-[24px] leading-8">{title}</span>
              <span className="block text-muted mt-1">{text}</span>
            </span>
          </button>
        ))}
        {later && (
          <div className="bg-card border-2 border-line rounded-panel p-3 flex flex-col gap-3 opacity-65" aria-disabled>
            <div className="rounded-[18px] h-24 sm:h-32 bg-raised grid place-items-center"><MiniPage /></div>
            <span className="px-2 pb-2">
              <span className="block display text-[24px] leading-8">
                {later.title} <span className="ml-1 align-middle font-sans text-meta font-semibold text-muted bg-raised rounded-full px-2.5 py-0.5">Coming later</span>
              </span>
              <span className="block text-muted mt-1">{later.text}</span>
            </span>
          </div>
        )}
      </div>
    </>
  );
}

/** The card at the top: what's open, with "Add more" and "Pick different". */
function SetCard({ picture, title, line, accept, addLabel, onAdd, problem }: {
  picture: React.ReactNode; title: string; line: React.ReactNode; accept: string; addLabel: string; onAdd(files: File[]): void; problem?: string | null;
}) {
  const startOver = useStore((s) => s.startOver);
  const input = useRef<HTMLInputElement>(null);
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-3 sm:p-4">
        <div className="w-20 h-12 sm:w-24 sm:h-14 shrink-0 relative">{picture}</div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold truncate">{title}</div>
          <div className="text-meta text-muted truncate">{line}</div>
        </div>
        <div className="w-full sm:w-auto sm:ml-auto grid grid-cols-2 sm:flex gap-2">
          <Button onClick={() => input.current?.click()}><Plus /> {addLabel}</Button>
          <Button onClick={startOver}>Start over</Button>
          <input ref={input} type="file" accept={accept} multiple hidden onChange={(e) => { onAdd(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
        </div>
      </div>
      {problem && <p className="px-4 pb-4 -mt-1 flex items-center gap-2 text-meta text-remove-ink font-semibold"><TriangleAlert /> {problem}</p>}
    </Card>
  );
}

function ChoosePhotoTask() {
  const s = useStore();
  const photos = orderedPhotos(s);
  const loading = photos.some((p) => !p.width && !p.error);
  const broken = photos.filter((p) => p.error);
  const ok = photos.filter((p) => p.width);
  const ready = !loading && ok.length > 0;
  const total = photos.reduce((n, p) => n + p.file.size, 0);
  const one = photos.length === 1 ? photos[0] : null;
  const stack = ok.slice(0, 3);

  return (
    <div className="page py-6 sm:py-8">
      <SetCard
        picture={
          stack.length ? (
            stack.map((p, i) => (
              <img
                key={p.id}
                src={p.thumb}
                alt=""
                className="absolute inset-0 w-full h-full object-cover rounded-tile border-2 border-card shadow-[0_0_0_1px_var(--color-line)]"
                style={{ transform: stack.length > 1 ? `rotate(${(i - (stack.length - 1) / 2) * 7}deg)` : undefined, zIndex: i }}
              />
            ))
          ) : (
            <div className="w-full h-full rounded-tile bg-raised grid place-items-center text-muted"><Loader2 className="animate-spin" /></div>
          )
        }
        title={one ? one.file.name : plural(photos.length, 'photo')}
        line={
          loading ? 'Reading photos…'
            : one ? `Photo, ${one.width} × ${one.height} pixels, ${formatSize(one.file.size)}`
            : `${photos.map((p) => p.file.name).join(', ')}, ${formatSize(total)} in all`
        }
        accept={ACCEPT.photo}
        addLabel="Add more photos"
        onAdd={(files) => loadPhotos(s.addPhotos(files))}
        problem={broken.length ? `${plural(broken.length, 'photo')} can't be read and will be left out: ${broken.map((p) => p.file.name).join(', ')}` : null}
      />
      <TaskGrid tasks={PHOTO_TASKS} ready={ready} />
    </div>
  );
}

function ChoosePdfTask() {
  const s = useStore();
  const pdfs = orderedPdfs(s);
  const loading = pdfs.some((d) => !d.pages && !d.error);
  const broken = pdfs.filter((d) => d.error);
  const ok = pdfs.filter((d) => d.pages);
  const ready = !loading && ok.length > 0;
  const pages = ok.reduce((n, d) => n + (d.pages ?? 0), 0);
  const one = pdfs.length === 1 ? pdfs[0] : null;
  const firstThumb = ok[0]?.thumbs[0];

  return (
    <div className="page py-6 sm:py-8">
      <SetCard
        picture={
          firstThumb ? (
            <img src={firstThumb} alt="" className="absolute inset-y-0 left-1/2 -translate-x-1/2 h-full w-auto rounded-md shadow-[0_0_0_1px_var(--color-line)]" />
          ) : (
            <MiniPage className="!h-full !w-10 mx-auto" />
          )
        }
        title={one ? one.file.name : plural(pdfs.length, 'PDF')}
        line={loading ? 'Reading…' : one && !one.error ? `PDF, ${plural(pages, 'page')}, ${formatSize(one.file.size)}` : `${plural(pages, 'page')} in all`}
        accept={ACCEPT.pdf}
        addLabel="Add more PDFs"
        onAdd={(files) => loadPdfs(s.addPdfs(files))}
        problem={broken.length ? broken.map((d) => `${d.file.name}: ${d.error}`).join(' ') : null}
      />
      <TaskGrid tasks={PDF_TASKS} ready={ready} later={{ title: 'Make PDF smaller', text: 'Works best on PDFs full of scanned pages or photos' }} />
    </div>
  );
}

function describeSaved(s: SavedEdit): string {
  if (s.task === 'keep' && s.keep) return `Keep only a part, keeping ${formatClock(s.keep.start)} to ${formatClock(s.keep.end)}`;
  if (s.task === 'remove') return `Remove a part, ${s.removed.length} part${s.removed.length === 1 ? '' : 's'} taken out`;
  return `Change file type, to ${FORMATS[s.format].label}`;
}
