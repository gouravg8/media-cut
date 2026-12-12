import { Check, Film, Music } from 'lucide-react';
import { AUDIO_FORMATS, FORMATS, VIDEO_FORMATS, defaultFormatFor, type FormatId } from '../../engine/formats';
import { useStore } from '../../model/store';
import { Card } from '../components/Card';
import { FileCard } from '../components/FileCard';
import { SaveCard } from '../components/SaveCard';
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
    <div className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-32 lg:pb-8">
      <TaskHeader title="Change file type" tip="Pick the type you need" />

      <div className="grid lg:grid-cols-[1fr_330px] gap-5 mt-4">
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
              <>This is already {article(format)} <b>{FORMATS[format].label}</b>. Tick <b>Make file smaller</b> to shrink it.</>
            ) : hasVideo && FORMATS[format].kind === 'video' && duration > 120 ? (
              <>Changing a long video can take a few minutes. You can keep using your computer meanwhile.</>
            ) : (
              <>Your original file stays as it is. You get a new copy as <b>{FORMATS[format].label}</b>.</>
            )
          }
        >
          <div className="text-[15px] text-muted font-medium">New type</div>
          <div className="flex items-center gap-2.5 font-semibold">
            <span className="size-3 rounded-[4px] bg-primary" /> {FORMATS[format].label}
          </div>
        </SaveCard>
      </div>
    </div>
  );
}

const article = (f: FormatId) => (/^[aeiou]/i.test(FORMATS[f].label) || f === 'mp4' || f === 'mp3' || f === 'm4a' || f === 'mkv' ? 'an' : 'a');

function Group({ title, Icon, children }: { title: string; Icon: typeof Film; children: React.ReactNode }) {
  return (
    <section className="mt-5 sm:mt-6">
      <h2 className="flex items-center gap-2 text-lg font-bold"><Icon className="size-5 text-muted" /> {title}</h2>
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
      className={`text-left bg-card rounded-[var(--radius-card)] border p-4 flex items-center gap-3.5 cursor-pointer transition ${
        selected ? 'border-primary ring-1 ring-primary shadow-[0_8px_24px_rgba(79,70,229,.15)]' : 'border-line hover:border-faint'
      }`}
    >
      <span className={`size-6 rounded-full border-2 grid place-items-center shrink-0 ${selected ? 'bg-primary border-primary text-white' : 'border-line'}`}>
        {selected && <Check className="size-3.5" strokeWidth={3.5} />}
      </span>
      <span className="min-w-0">
        <span className="block font-bold text-lg">{f.label}</span>
        <span className="block text-muted text-[15px]">{f.hint}{current ? ' · current type' : ''}</span>
      </span>
    </button>
  );
}
