import { plural } from '../../engine/pdfPages';
import { orderedPdfs, useStore } from '../../model/store';
import { Card } from '../components/Card';
import { Choices } from '../components/Choices';
import { SavePanel } from '../components/SaveCard';
import { TaskHeader } from '../tasks/TaskHeader';
import { PageThumb } from './PageThumb';

export function PdfImages({ onSave }: { onSave(): void }) {
  const s = useStore();
  const pdfs = orderedPdfs(s).filter((d) => d.pages);
  const pages = pdfs.flatMap((d) => Array.from({ length: d.pages! }, (_, i) => ({ key: `${d.id}:${i}`, thumb: d.thumbs[i], n: i + 1 })));
  const count = pages.length;

  return (
    <div className="page pt-4 sm:pt-6 pb-32 lg:pb-8">
      <TaskHeader title="Turn pages into photos" tip="Every page becomes its own picture" />

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 mt-4">
        <div className="min-w-0 flex flex-col gap-6">
          <section>
            <h2 className="text-lead mb-3">Type</h2>
            <Choices
              title="Type"
              columns={2}
              value={s.imageFormat}
              onPick={(v: 'jpg' | 'png') => s.setImageFormat(v)}
              options={[
                { id: 'jpg', label: 'JPG photo', hint: 'Small files that open everywhere' },
                { id: 'png', label: 'PNG picture', hint: 'Crisp text and lines, bigger files' },
              ]}
            />
          </section>
          <section>
            <h2 className="text-lead mb-3">How sharp?</h2>
            <Choices
              title="How sharp?"
              columns={2}
              value={s.imageSharp ? 'sharp' : 'normal'}
              onPick={(v: 'normal' | 'sharp') => s.setImageSharp(v === 'sharp')}
              options={[
                { id: 'normal', label: 'Normal', hint: 'Good on screens and in messages' },
                { id: 'sharp', label: 'Extra sharp', hint: 'For printing or zooming in, much bigger files' },
              ]}
            />
          </section>
          <Card className="p-3 sm:p-5">
            <ol className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4">
              {pages.slice(0, 24).map((p) => (
                <li key={p.key} className="flex flex-col items-center gap-1.5">
                  <PageThumb src={p.thumb} className="w-full" />
                  <span className="text-meta font-semibold text-muted">Page {p.n}</span>
                </li>
              ))}
            </ol>
            {count > 24 && <p className="mt-4 text-meta text-muted">And {plural(count - 24, 'more page')}</p>}
          </Card>
        </div>

        <SavePanel
          label={count === 1 ? 'Your new photo' : 'Your new photos'}
          figure={plural(count, 'photo')}
          tip={count > 1 ? `One for each page. They are saved together in one zip file; open it to see the photos.` : undefined}
          problem={count ? null : 'This PDF has no pages'}
          onSave={onSave}
        />
      </div>
    </div>
  );
}
