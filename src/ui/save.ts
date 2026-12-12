import { buildPlan, type Clip } from '../engine/buildCommand';
import { run, terminate, warmUp } from '../engine/ffmpegClient';
import { FORMATS, outputFileName } from '../engine/formats';
import { keptSegments, useStore, type Source } from '../model/store';
import { downloadResult } from './download';
import { cancelDocSave, docSaveDetails, startDocSave } from './saveDocs';

export { downloadResult };

let cancelled = false;
let lastLog: string[] = [];

/** What the user asked for, as clips of kept segments in the final order. */
function clipsToSave(): { source: Source; segments: Clip['segments'] }[] {
  const s = useStore.getState();
  const main = s.sources[0];
  const full = (src: Source) => [{ start: 0, end: src.info!.duration }];
  if (s.task === 'join') {
    return s.order.map((id) => s.sources.find((x) => x.id === id)!).filter((x) => x?.info).map((source) => ({ source, segments: full(source) }));
  }
  if (s.task === 'change') return [{ source: main, segments: full(main) }];
  return [{ source: main, segments: keptSegments(s, main.info!.duration) }];
}

function nameFor(): string {
  const s = useStore.getState();
  const main = s.sources.find((x) => x.id === s.order[0]) ?? s.sources[0];
  const name = main.file.name;
  if (s.task === 'join') return outputFileName(name, s.format, 'joined');
  if (s.task === 'change') {
    const sameExt = name.toLowerCase().endsWith(`.${FORMATS[s.format].ext}`);
    return sameExt ? outputFileName(name, s.format, 'converted') : name.replace(/\.[^.]+$/, '') + `.${FORMATS[s.format].ext}`;
  }
  return outputFileName(name, s.format, 'edited');
}

export async function startSave() {
  if (useStore.getState().kind !== 'media') return startDocSave();
  const store = useStore.getState();
  const clips = clipsToSave();
  const { format, smaller } = store;
  cancelled = false;
  lastLog = [];
  store.setProgress(0);
  store.setSaveError(null);
  if (store.result) URL.revokeObjectURL(store.result.url);
  store.setResult(null);
  store.goTo('saving');

  try {
    let duration = 0;
    const bytes = await run({
      files: clips.map((c) => c.source.file),
      plan: (paths, workDir) => {
        const plan = buildPlan({
          clips: clips.map((c, i) => ({ path: paths[i], info: c.source.info!, segments: c.segments })),
          format,
          smaller,
          workDir,
          outputPath: `${workDir}out.${FORMATS[format].ext}`,
        });
        duration = plan.outputDuration;
        return plan;
      },
      onProgress: (p) => useStore.getState().setProgress(p),
      onLog: (line) => {
        lastLog.push(line);
        if (lastLog.length > 40) lastLog.shift();
      },
    });
    if (cancelled) return;
    const blob = new Blob([bytes as BlobPart], { type: FORMATS[format].mime });
    useStore.getState().setResult({ url: URL.createObjectURL(blob), name: nameFor(), size: blob.size, duration });
    useStore.getState().goTo('done');
    downloadResult();
  } catch (err) {
    if (cancelled) return;
    console.error(err, lastLog.join('\n'));
    const msg = err instanceof Error ? err.message : String(err);
    const friendly = /memory|OOM|Aborted/i.test(msg)
      ? 'Your computer ran out of memory for this file. Try a shorter part or tick "Make file smaller".'
      : /Nothing left|no picture|no sound/i.test(msg)
        ? msg
        : 'Something went wrong while saving this file.';
    useStore.getState().setSaveError(friendly);
  }
}

export function cancelSave() {
  if (useStore.getState().kind !== 'media') return cancelDocSave();
  cancelled = true;
  terminate(); // stops the work immediately
  warmUp(); // get a fresh engine ready for the next try
  useStore.getState().goTo('edit');
}

export const saveDetails = () => (useStore.getState().kind === 'media' ? lastLog.slice(-12).join('\n') : docSaveDetails());
