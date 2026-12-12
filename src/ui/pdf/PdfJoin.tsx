import { ArrowDown, ArrowUp, Plus, TriangleAlert, Undo2, X } from 'lucide-react';
import { useRef } from 'react';
import { plural } from '../../engine/pdfPages';
import { formatSize } from '../../lib/time';
import { orderedPdfs, useStore } from '../../model/store';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { SavePanel, SummaryRow } from '../components/SaveCard';
import { ACCEPT, loadPdfs } from '../loadSource';
import { TaskHeader } from '../tasks/TaskHeader';
import { PageThumb } from './PageThumb';
import { useFlip } from '../motion';

export function PdfJoin({ onSave }: { onSave(): void }) {
  const s = useStore();
  const list = useFlip<HTMLOListElement>();
  const pdfs = orderedPdfs(s);
  const input = useRef<HTMLInputElement>(null);
  const ok = pdfs.filter((d) => d.pages);
  const pages = ok.reduce((n, d) => n + d.pages!, 0);
  const reading = pdfs.some((d) => !d.pages && !d.error);
  const broken = pdfs.find((d) => d.error);

  const problem = broken
    ? `"${broken.file.name}" can't be used. Take it out to continue.`
    : pdfs.length < 2 ? 'Add at least one more PDF to join.' : reading ? 'Reading PDFs…' : null;

  return (
    <div className="page pt-4 sm:pt-6 pb-32 lg:pb-8">
      <TaskHeader title="Join PDFs" tip="Put the PDFs in the order you want them" />

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 mt-4">
        <div className="min-w-0">
          <ol ref={list} className="flex flex-col gap-3">
            {pdfs.map((d, i) => (
              <li key={d.id} className="flex items-center gap-3">
                <span className="w-5 shrink-0 text-right display text-lead text-muted">{i + 1}</span>
                <Card data-flip={d.id} className="flex-1 min-w-0 flex flex-wrap items-center gap-x-4 gap-y-3 p-3 sm:p-4">
                  <PageThumb src={d.thumbs[0]} className="w-12 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold truncate">{d.file.name}</div>
                    <div className={`text-meta flex items-center gap-2 ${d.error ? 'text-remove-ink' : 'text-muted'}`}>
                      {d.error && <TriangleAlert />}
                      {d.error ?? (d.pages ? `${plural(d.pages, 'page')}, ${formatSize(d.file.size)}` : 'Reading…')}
                    </div>
                  </div>
                  <div className="w-full sm:w-auto flex justify-end gap-2">
                    <IconButton label="Move up" disabled={i === 0} onClick={() => s.moveSource(d.id, -1)}><ArrowUp /></IconButton>
                    <IconButton label="Move down" disabled={i === pdfs.length - 1} onClick={() => s.moveSource(d.id, 1)}><ArrowDown /></IconButton>
                    <IconButton label="Take out" danger onClick={() => s.dropSource(d.id)}><X /></IconButton>
                  </div>
                </Card>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-3 mt-6 sm:ml-8">
            <Button onClick={() => input.current?.click()}><Plus /> Add {pdfs.length < 2 ? 'another PDF' : 'more PDFs'}</Button>
            <Button onClick={s.undo} disabled={s.history.length === 0}><Undo2 /> Undo</Button>
            <input ref={input} type="file" accept={ACCEPT.pdf} multiple hidden onChange={(e) => { loadPdfs(s.addPdfs(Array.from(e.target.files ?? []))); e.target.value = ''; }} />
          </div>
        </div>

        <SavePanel label="Your new PDF" figure={plural(pages, 'page')} problem={problem} onSave={onSave} tip="The PDFs follow one another in this order">
          <div className="text-meta text-muted">{plural(pdfs.length, 'PDF')}</div>
          {pdfs.map((d, i) => (
            <SummaryRow key={d.id} swatch={i % 2 ? 'bg-blue' : 'bg-coral'} text={d.file.name} extra={d.pages ? plural(d.pages, 'page') : '…'} />
          ))}
        </SavePanel>
      </div>
    </div>
  );
}
