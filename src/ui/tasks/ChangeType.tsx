import { Check, Film, Music } from 'lucide-react';
import { AUDIO_FORMATS, FORMATS, VIDEO_FORMATS, defaultFormatFor, type FormatId } from '../../engine/formats';
import { useStore } from '../../model/store';
import { Card } from '../components/Card';
import { FileCard } from '../components/FileCard';
import { SaveCard, SummaryRow } from '../components/SaveCard';
import { TaskHeader } from './TaskHeader';

export function ChangeType({ onSave }: { onSave(): void }) {
  const src = useStore((s) => s.sources[0]);
  const format = useStore((s) => s.format);
  const setFormat = useStore((s) => s.setFormat);
  if (!src?.info) return null;
  const { hasVideo, duration } = src.info;
  const current = defaultFormatFor(src.file.name, hasVideo);
  const same = format === current;

  return (
    <div className="page pt-4 sm:pt-6 pb-32 lg:pb-8">
      <TaskHeader title="Change file type" tip="Pick the type you need" />

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 mt-4">
        <div className="min-w-0">
          <Card><FileCard src={src} /></Card>

          {hasVideo && (
            <Group title="Keep it a video" Icon={Film}>
              {VIDEO_FORMATS.map((id) => <Choice key={id} id={id} selected={format === id} current={current === id} onPick={setFormat} />)}
            </Group>
          )}
          <Group title={hasVideo ? 'Just the sound' : 'Audio types'} Icon={Music}>
            {AUDIO_FORMATS.map((id) => <Choice key={id} id={id} selected={format === id} current={current === id} onPick={setFormat} />)}
          </Group>
        </div>

        <SaveCard
          newLength={duration}
          hasVideo={hasVideo}
          onSave={onSave}
          hideFormat
          tip={
            same ? (
              <>This is already {article(format)} <b className="font-semibold text-ink">{FORMATS[format].label}</b>. Tick <b className="font-semibold text-ink">Make file smaller</b> to shrink it.</>
            ) : hasVideo && FORMATS[format].kind === 'video' && duration > 120 ? (
              <>Changing a long video can take a few minutes. You can keep using your computer meanwhile.</>
            ) : (
              <>Your original file stays as it is. You get a new copy as <b className="font-semibold text-ink">{FORMATS[format].label}</b>.</>
            )
          }
        >
          <div className="text-meta text-muted">New type</div>
          <SummaryRow swatch="bg-ink" text={FORMATS[format].label} />
        </SaveCard>
      </div>
    </div>
  );
}

const article = (f: FormatId) => (/^[aeiou]/i.test(FORMATS[f].label) || f === 'mp4' || f === 'mp3' || f === 'm4a' || f === 'mkv' ? 'an' : 'a');

function Group({ title, Icon, children }: { title: string; Icon: typeof Film; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="flex items-center gap-2 text-lead font-semibold"><Icon className="text-muted" /> {title}</h2>
      <div className="grid sm:grid-cols-2 gap-3 mt-3" role="radiogroup" aria-label={title}>{children}</div>
    </section>
  );
}

function Choice({ id, selected, current, onPick }: { id: FormatId; selected: boolean; current: boolean; onPick(id: FormatId): void }) {
  const f = FORMATS[id];
  return (
    <button
      role="radio"
      aria-checked={selected}
      onClick={() => onPick(id)}
      className={`text-left bg-card rounded-xl border p-4 flex items-center gap-4 cursor-pointer transition-[border-color,box-shadow] ${
        selected ? 'border-ink shadow-[inset_0_0_0_1px_var(--color-ink)]' : 'border-line hover:border-line-strong hover:bg-raised'
      }`}
    >
      <span className={`size-6 rounded-full border-2 grid place-items-center shrink-0 ${selected ? 'bg-ink border-ink text-bg' : 'border-line-strong'}`}>
        {selected && <Check className="size-4" strokeWidth={3} />}
      </span>
      <span className="min-w-0">
        <span className="block font-semibold">{f.label}</span>
        <span className="block text-meta text-muted">{f.hint}{current ? ', current type' : ''}</span>
      </span>
    </button>
  );
}
