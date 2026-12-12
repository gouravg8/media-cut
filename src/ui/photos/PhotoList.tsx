import { ArrowDown, ArrowRight, ArrowUp, Loader2, Plus, Undo2, X } from 'lucide-react';
import { useRef } from 'react';
import { formatExifDate } from '../../engine/exif';
import { outputSize } from '../../engine/photo';
import { PHOTO_FORMATS, RESIZE_PRESETS, SMALLER_PRESETS, photoTypeLabel, type PhotoFormat, type ResizePreset, type SmallerPreset } from '../../engine/photoPlan';
import { plural } from '../../engine/pdfPages';
import { formatSize } from '../../lib/time';
import { orderedPhotos, useStore, type Photo, type PhotoTask } from '../../model/store';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { Choices } from '../components/Choices';
import { SavePanel, SelectRow } from '../components/SaveCard';
import { ACCEPT, loadPhotos } from '../loadSource';
import { renderOptionsFor } from '../saveDocs';
import { TaskHeader } from '../tasks/TaskHeader';
import { useEstimates } from './useEstimates';
import { useFlip } from '../motion';

type ListTask = Exclude<PhotoTask, 'photo-crop'>;

const COPY: Record<ListTask, { title: string; tip: string }> = {
  'photo-smaller': { title: 'Make file smaller', tip: 'Pick where you will send the photos' },
  'photo-resize': { title: 'Change size', tip: 'Pick how wide the new photos should be' },
  'photo-type': { title: 'Change file type', tip: 'Pick the type you need' },
  'photo-clean': { title: 'Remove hidden details', tip: 'The pictures stay the same; only the hidden details go' },
  'photo-pdf': { title: 'Turn photos into a PDF', tip: 'Put the photos in the order you want the pages' },
};

const formatOptions = (list: PhotoFormat[]) => list.map((f) => ({ value: f, label: PHOTO_FORMATS[f].label }));

/** Make smaller, change size, change type, remove hidden details and photos-into-a-PDF share this screen. */
export function PhotoList({ onSave }: { onSave(): void }) {
  const s = useStore();
  const list = useFlip<HTMLOListElement>();
  const task = s.task as ListTask;
  const photos = orderedPhotos(s).filter((p) => p.width);
  const n = photos.length;
  const input = useRef<HTMLInputElement>(null);
  const measures = task === 'photo-smaller' || task === 'photo-type';
  const settings = `${task}:${s.photoFormat}:${s.smallerPreset}`;
  const sizes = useEstimates(photos, settings, measures);

  const oldTotal = photos.reduce((t, p) => t + p.file.size, 0);
  const known = photos.filter((p) => sizes[p.id] !== undefined);
  const newTotal = known.reduce((t, p) => t + sizes[p.id], 0);
  const allKnown = known.length === n && n > 0;
  const size = (p: Photo) => outputSize(p.width!, p.height!, renderOptionsFor(p));
  const widthOk = s.resizeWidth >= 16 && s.resizeWidth <= 20000;

  const problem = !n ? 'Add at least one photo' : task === 'photo-resize' && !widthOk ? 'Type a width between 16 and 20000 pixels' : null;
  const fmt = PHOTO_FORMATS[s.photoFormat];

  const panel = (() => {
    const label = task === 'photo-pdf' ? 'Your new PDF' : n === 1 ? 'Your new photo' : 'Your new photos';
    const saveAs = (list: PhotoFormat[]) => <SelectRow label="Save as" value={s.photoFormat} onChange={(v) => s.setPhotoFormat(v as PhotoFormat)} options={formatOptions(list)} />;
    switch (task) {
      case 'photo-smaller':
        return { label, figure: allKnown ? formatSize(newTotal) : known.length ? `About ${formatSize((newTotal / known.length) * n)}` : 'Working it out…', was: n > 1 ? `${formatSize(oldTotal)} in all` : formatSize(oldTotal), tip: `Saved as ${fmt.label} so ${n === 1 ? 'it opens' : 'they open'} on any phone or computer`, options: saveAs(['jpg', 'webp']) };
      case 'photo-resize': {
        const one = n === 1 ? size(photos[0]) : null;
        return { label, figure: one ? `${one.w} × ${one.h}` : plural(n, 'photo'), was: one ? `${photos[0].width} × ${photos[0].height}` : undefined, tip: 'Photos that are already smaller stay the size they are', options: saveAs(['jpg', 'png', 'webp']) };
      }
      case 'photo-type': {
        const from = [...new Set(photos.map((p) => photoTypeLabel(p.file)))].join(', ');
        return { label, figure: n === 1 ? fmt.label : `${n} ${fmt.label}s`, was: from, tip: 'Your original photos stay as they are. You get new copies.' };
      }
      case 'photo-clean':
        return { label, figure: plural(n, 'photo'), tip: 'Where and when they were taken, and which camera took them, are left out of the new copies', options: saveAs(['jpg', 'png', 'webp']) };
      case 'photo-pdf':
        return { label, figure: plural(n, 'page'), tip: 'Each photo goes on its own A4 page, turned to fit the photo' };
    }
  })();

  return (
    <div className="page pt-4 sm:pt-6 pb-32 lg:pb-8">
      <TaskHeader title={COPY[task].title} tip={COPY[task].tip} />

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 mt-4">
        <div className="min-w-0">
          {task === 'photo-smaller' && (
            <Section title="How small?">
              <Choices title="How small?" value={s.smallerPreset} onPick={(v: SmallerPreset) => s.setSmallerPreset(v)}
                options={(Object.keys(SMALLER_PRESETS) as SmallerPreset[]).map((id) => ({ id, label: SMALLER_PRESETS[id].label, hint: SMALLER_PRESETS[id].hint }))} />
            </Section>
          )}
          {task === 'photo-resize' && (
            <Section title="How big?">
              <Choices title="How big?" columns={4} value={s.resizePreset}
                onPick={(v: ResizePreset) => s.setResize(v, v === 'custom' ? s.resizeWidth : RESIZE_PRESETS[v].width)}
                options={[
                  ...(Object.keys(RESIZE_PRESETS) as Exclude<ResizePreset, 'custom'>[]).map((id) => ({ id: id as ResizePreset, label: RESIZE_PRESETS[id].label, hint: RESIZE_PRESETS[id].hint })),
                  { id: 'custom', label: 'My own width', hint: 'Type the number of pixels' },
                ]} />
              {s.resizePreset === 'custom' && (
                <label className="mt-4 flex flex-wrap items-center gap-3">
                  Width in pixels
                  <input
                    type="number" inputMode="numeric" min={16} max={20000} value={s.resizeWidth || ''}
                    onChange={(e) => s.setResize('custom', Math.round(+e.target.value))}
                    className="h-12 w-36 px-4 rounded-control border-2 border-line-strong bg-card font-semibold"
                  />
                </label>
              )}
            </Section>
          )}
          {task === 'photo-type' && (
            <Section title="New type">
              <Choices title="New type" value={s.photoFormat} onPick={(v: PhotoFormat) => s.setPhotoFormat(v)}
                options={(Object.keys(PHOTO_FORMATS) as PhotoFormat[]).map((id) => ({ id, label: PHOTO_FORMATS[id].label, hint: PHOTO_FORMATS[id].hint }))} />
            </Section>
          )}

          <Card className="mt-6 px-4 sm:px-5 py-1">
            <ol ref={list}>
              {photos.map((p, i) => (
                <li key={p.id} data-flip={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 border-b border-line last:border-b-0">
                  {task === 'photo-pdf' && <span className="w-5 text-right display text-lead text-muted">{i + 1}</span>}
                  <img src={p.thumb} alt="" className="w-[76px] h-14 rounded-tile object-cover bg-raised shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold truncate">{p.file.name}</div>
                    <div className="text-meta text-muted">{p.width} × {p.height} pixels, {formatSize(p.file.size)}</div>
                  </div>
                  <div className="w-full sm:w-auto flex flex-wrap items-center justify-end gap-2">
                    <RowEnd task={task} p={p} newSize={sizes[p.id]} dims={size(p)} format={s.photoFormat} />
                    {task === 'photo-pdf' && (
                      <>
                        <IconButton label="Move up" disabled={i === 0} onClick={() => s.moveSource(p.id, -1)}><ArrowUp /></IconButton>
                        <IconButton label="Move down" disabled={i === n - 1} onClick={() => s.moveSource(p.id, 1)}><ArrowDown /></IconButton>
                        <IconButton label="Take out" danger onClick={() => s.dropSource(p.id)}><X /></IconButton>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <div className="flex flex-wrap gap-3 mt-6">
            <Button onClick={() => input.current?.click()}><Plus /> Add more photos</Button>
            {task === 'photo-pdf' && <Button onClick={s.undo} disabled={s.history.length === 0}><Undo2 /> Undo</Button>}
            <input ref={input} type="file" accept={ACCEPT.photo} multiple hidden onChange={(e) => { loadPhotos(s.addPhotos(Array.from(e.target.files ?? []))); e.target.value = ''; }} />
          </div>
        </div>

        <SavePanel
          label={panel.label}
          figure={panel.figure}
          was={panel.was}
          tip={panel.tip}
          options={panel.options}
          problem={problem}
          saveLabel={task !== 'photo-pdf' && n > 1 ? `Save ${n} photos` : 'Save'}
          onSave={onSave}
        />
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-lead mb-3">{title}</h2>
      {children}
    </section>
  );
}

/** What happens to this photo, at the end of its row. */
function RowEnd({ task, p, newSize, dims, format }: { task: ListTask; p: Photo; newSize?: number; dims: { w: number; h: number }; format: PhotoFormat }) {
  const arrow = <ArrowRight className="text-muted" aria-label="becomes" />;
  const pill = 'px-3 py-0.5 rounded-full font-bold bg-keep-soft text-keep-ink whitespace-nowrap';
  if (task === 'photo-smaller' || task === 'photo-type') {
    return (
      <>
        {task === 'photo-type' ? <span className="text-muted">{photoTypeLabel(p.file)}</span> : <span className="text-muted line-through">{formatSize(p.file.size)}</span>}
        {arrow}
        {task === 'photo-type' && <span className="font-semibold">{PHOTO_FORMATS[format].ext.toUpperCase()}</span>}
        {newSize !== undefined ? <span className={pill}>{formatSize(newSize)}</span> : <Loader2 className="animate-spin text-muted" aria-label="Working out the new size" />}
      </>
    );
  }
  if (task === 'photo-resize') {
    const same = dims.w === p.width && dims.h === p.height;
    return same ? <span className="text-muted">Already this small</span> : <>{arrow}<span className={pill}>{dims.w} × {dims.h}</span></>;
  }
  if (task === 'photo-clean') {
    const d = p.details;
    const found = [d?.location && 'Location', d?.camera, d?.date && formatExifDate(d.date)].filter(Boolean) as string[];
    if (!found.length) return <span className="text-meta text-muted">{d === null && !/\.jpe?g$/i.test(p.file.name) ? 'Any hidden details are left out' : 'No hidden details found'}</span>;
    return (
      <span className="flex flex-wrap justify-end gap-1.5">
        {found.map((f) => (
          <span key={f} className="px-3 py-0.5 rounded-full border-2 border-line-strong text-meta font-semibold text-remove-ink line-through">{f}</span>
        ))}
      </span>
    );
  }
  return null;
}
