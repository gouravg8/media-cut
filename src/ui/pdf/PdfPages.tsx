import { ArrowLeft, ArrowRight, Check, RotateCw, Undo2, X } from 'lucide-react';
import { useState, type DragEvent } from 'react';
import { describePages, parsePageList, plural } from '../../engine/pdfPages';
import { orderedPdfs, pagesToSave, useStore, type PageItem } from '../../model/store';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { SavePanel, SummaryRow } from '../components/SaveCard';
import { TaskHeader } from '../tasks/TaskHeader';
import { useFlip, useSpin } from '../motion';
import { PageThumb } from './PageThumb';

/** Remove pages, take out some pages, and reorder or rotate pages share this screen. */
export function PdfPages({ onSave }: { onSave(): void }) {
  const s = useStore();
  const task = s.task as 'pdf-remove' | 'pdf-extract' | 'pdf-arrange';
  const pdfs = orderedPdfs(s);
  const thumbOf = (p: PageItem) => pdfs.find((d) => d.id === p.doc)?.thumbs[p.index];
  const several = pdfs.length > 1;
  const nameOf = (p: PageItem) => (several ? `${pdfs.findIndex((d) => d.id === p.doc) + 1}.` : '') + (p.index + 1);
  const marked = s.pages.filter((p) => p.marked);
  const result = pagesToSave(s);
  const [typed, setTyped] = useState('');
  const [typedError, setTypedError] = useState<string | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const list = useFlip<HTMLOListElement>();
  const spin = useSpin();

  const copy = {
    'pdf-remove': { title: 'Remove pages', tip: 'Tap the pages you want to take out' },
    'pdf-extract': { title: 'Take out some pages', tip: 'Tap the pages you want in the new PDF' },
    'pdf-arrange': { title: 'Reorder or rotate pages', tip: 'Drag pages into place, or use the arrows. Turn sideways pages.' },
  }[task];

  const selectTyped = () => {
    if (several) return;
    const r = parsePageList(typed, s.pages.length);
    if ('error' in r) return setTypedError(r.error);
    setTypedError(null);
    s.markPages(r.map((i) => s.pages.find((p) => p.index === i)!.key), true);
    setTyped('');
  };

  const onDrop = (e: DragEvent, target: string) => {
    e.preventDefault();
    if (!dragKey || dragKey === target) return;
    const from = s.pages.findIndex((p) => p.key === dragKey);
    const to = s.pages.findIndex((p) => p.key === target);
    s.movePage(dragKey, to - from);
    setDragKey(null);
  };

  const problem = !result.length ? (task === 'pdf-extract' ? 'Tap at least one page to take out' : 'Every page is marked. Keep at least one page.') : null;
  const turned = s.pages.filter((p) => p.rotate).length;
  const moved = s.pages.some((p, i) => i > 0 && (s.pages[i - 1].doc !== p.doc || s.pages[i - 1].index > p.index));

  return (
    <div className="page pt-4 sm:pt-6 pb-32 lg:pb-8">
      <TaskHeader title={copy.title} tip={copy.tip} />

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 mt-4">
        <div className="min-w-0">
          <Card className="p-3 sm:p-5">
            <ol ref={list} className={`grid gap-x-3 gap-y-4 sm:gap-x-4 ${task === 'pdf-arrange' ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4' : 'grid-cols-3 sm:grid-cols-4 xl:grid-cols-6'}`}>
              {s.pages.map((p, i) => {
                const on = p.marked;
                const tone = task === 'pdf-remove' ? 'remove' : 'keep';
                if (task === 'pdf-arrange') {
                  return (
                    <li
                      key={p.key}
                      data-flip={p.key}
                      draggable
                      onDragStart={() => setDragKey(p.key)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => onDrop(e, p.key)}
                      onDragEnd={() => setDragKey(null)}
                      className={`flex flex-col items-center gap-1.5 cursor-grab active:cursor-grabbing ${dragKey === p.key ? 'opacity-40' : ''}`}
                    >
                      <PageThumb src={thumbOf(p)} rotate={spin(p.key, p.rotate)} className="w-full max-w-36 mx-auto" />
                      <span className="text-meta font-semibold text-muted">Page {nameOf(p)}</span>
                      <span className="flex gap-1">
                        <SmallButton label="Move earlier" disabled={i === 0} onClick={() => s.movePage(p.key, -1)}><ArrowLeft /></SmallButton>
                        <SmallButton label="Turn right" onClick={() => s.rotatePage(p.key, 90)}><RotateCw /></SmallButton>
                        <SmallButton label="Move later" disabled={i === s.pages.length - 1} onClick={() => s.movePage(p.key, 1)}><ArrowRight /></SmallButton>
                      </span>
                    </li>
                  );
                }
                return (
                  <li key={p.key}>
                    <button
                      onClick={() => s.togglePage(p.key)}
                      aria-pressed={on}
                      aria-label={`Page ${nameOf(p)}${on ? (task === 'pdf-remove' ? ', will be removed' : ', will be taken out') : ''}`}
                      className="w-full flex flex-col items-center gap-1.5 cursor-pointer group"
                    >
                      <span className={`relative w-full rounded-lg transition-shadow ${on ? (tone === 'remove' ? 'ring-[3px] ring-remove' : 'ring-[3px] ring-keep') : 'group-hover:ring-2 group-hover:ring-line-strong'}`}>
                        <PageThumb src={thumbOf(p)} className="w-full" />
                        {on && tone === 'remove' && <span className="absolute inset-0 rounded-lg hatch opacity-80 fade-in" />}
                        <span
                          className={`absolute top-1.5 right-1.5 size-8 rounded-full grid place-items-center ${
                            on ? (tone === 'remove' ? 'bg-remove-tag text-white pop' : 'bg-keep-tag text-white pop') : 'bg-white text-[#75625A] shadow-[0_0_0_1px_rgb(43_33_28/0.12)] opacity-0 group-hover:opacity-100'
                          }`}
                        >
                          {tone === 'remove' ? <X className="size-4" strokeWidth={2.5} /> : <Check className="size-4" strokeWidth={2.75} />}
                        </span>
                      </span>
                      <span className={`text-meta font-semibold ${on ? (tone === 'remove' ? 'text-remove-ink' : 'text-keep-ink') : 'text-muted'}`}>Page {nameOf(p)}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </Card>

          <div className="flex flex-wrap items-center gap-3 mt-6">
            <Button onClick={s.undo} disabled={s.history.length === 0}><Undo2 /> Undo</Button>
            {task !== 'pdf-arrange' && marked.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => s.markPages(marked.map((p) => p.key), false)}>Clear all marks</Button>
            )}
            {task !== 'pdf-arrange' && !several && (
              <form
                className="flex flex-wrap items-center gap-2 sm:ml-auto"
                onSubmit={(e) => {
                  e.preventDefault();
                  selectTyped();
                }}
              >
                <label className="text-muted" htmlFor="typed-pages">Or type pages</label>
                <input
                  id="typed-pages"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder="1-3, 8"
                  className="h-11 w-32 px-4 rounded-control border-2 border-line-strong bg-card font-semibold"
                />
                <Button type="submit" size="sm" className="px-4">{task === 'pdf-remove' ? 'Mark' : 'Pick'}</Button>
              </form>
            )}
          </div>
          {typedError && <p className="mt-2 text-remove-ink font-semibold text-meta sm:text-right">{typedError}</p>}
        </div>

        <SavePanel
          label="Your new PDF"
          figure={plural(result.length, 'page')}
          was={task === 'pdf-arrange' ? undefined : plural(s.pages.length, 'page')}
          problem={problem}
          onSave={onSave}
          tip={task === 'pdf-arrange' ? 'Turned pages are saved turned. Your original PDF stays as it is.' : 'Your original PDF stays as it is'}
        >
          {task === 'pdf-arrange' ? (
            turned || moved ? (
              <>
                {moved && <SummaryRow swatch="bg-sun" text="Pages in a new order" />}
                {turned > 0 && <SummaryRow swatch="bg-coral" text={`${plural(turned, 'page')} turned`} />}
              </>
            ) : (
              <div className="text-meta text-muted">No changes yet</div>
            )
          ) : marked.length ? (
            <SummaryRow
              swatch={task === 'pdf-remove' ? 'bg-remove' : 'bg-keep'}
              text={several ? `${plural(marked.length, 'page')} ${task === 'pdf-remove' ? 'removed' : 'taken out'}` : `${marked.length === 1 ? 'Page' : 'Pages'} ${describePages(marked.map((p) => p.index))} ${task === 'pdf-remove' ? 'removed' : 'taken out'}`}
            />
          ) : (
            <div className="text-meta text-muted">No pages {task === 'pdf-remove' ? 'marked' : 'picked'} yet</div>
          )}
        </SavePanel>
      </div>
    </div>
  );
}

function SmallButton({ label, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="size-11 grid place-items-center rounded-full border-2 border-line-strong bg-card text-ink cursor-pointer hover:bg-raised disabled:opacity-35 disabled:cursor-not-allowed [&>svg]:size-[18px]"
      {...rest}
    >
      {children}
    </button>
  );
}
