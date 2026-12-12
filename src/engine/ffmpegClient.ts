/**
 * Thin wrapper around ffmpeg.wasm. Everything runs in a Web Worker inside the browser:
 * input files are mounted read-only (WORKERFS — no copy into memory) and nothing is uploaded.
 */
import { FFmpeg, FFFSType } from '@ffmpeg/ffmpeg';
import type { Plan } from './buildCommand';
import { parseProbe, type MediaInfo } from './probe';

let instance: FFmpeg | null = null;
let loading: Promise<FFmpeg> | null = null;

const asset = (name: string) => new URL(`${import.meta.env.BASE_URL}ffmpeg/${name}`, location.href).href;

export function getFFmpeg(): Promise<FFmpeg> {
  if (instance) return Promise.resolve(instance);
  if (!loading) {
    loading = (async () => {
      const ff = new FFmpeg();
      await ff.load({ coreURL: asset('ffmpeg-core.js'), wasmURL: asset('ffmpeg-core.wasm') });
      instance = ff;
      return ff;
    })().catch((err) => {
      loading = null;
      throw err;
    });
  }
  return loading;
}

/** Start downloading/compiling the engine early so later steps feel instant. */
export function warmUp() {
  getFFmpeg().catch(() => {});
}

/** Kill the worker (used for Cancel). The next call starts a fresh one. */
export function terminate() {
  instance?.terminate();
  instance = null;
  loading = null;
  queue = Promise.resolve();
}

// ffmpeg.wasm runs one thing at a time; serialise our jobs so mounts never interleave.
let queue: Promise<unknown> = Promise.resolve();
function exclusive<T>(fn: (ff: FFmpeg) => Promise<T>): Promise<T> {
  const next = queue.then(async () => fn(await getFFmpeg()));
  queue = next.catch(() => {});
  return next;
}

let mountSeq = 0;
async function withMounted<T>(ff: FFmpeg, files: File[], fn: (paths: string[]) => Promise<T>): Promise<T> {
  const dirs: string[] = [];
  try {
    const paths: string[] = [];
    for (const file of files) {
      const dir = `/in${mountSeq++}`;
      await ff.createDir(dir);
      await ff.mount(FFFSType.WORKERFS, { files: [file] }, dir);
      dirs.push(dir);
      paths.push(`${dir}/${file.name}`);
    }
    return await fn(paths);
  } finally {
    for (const dir of dirs) {
      await ff.unmount(dir).catch(() => {});
      await ff.deleteDir(dir).catch(() => {});
    }
  }
}

/** Length, picture/sound and codecs of a file, via ffprobe inside the worker. */
export function probeFile(file: File): Promise<MediaInfo> {
  return exclusive((ff) =>
    withMounted(ff, [file], async ([path]) => {
      const out = '/probe.json';
      await ff.ffprobe(['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', path, '-o', out]);
      const raw = await ff.readFile(out, 'utf8');
      await ff.deleteFile(out).catch(() => {});
      return parseProbe(JSON.parse(raw as string));
    }),
  );
}

export interface RunRequest {
  files: File[];
  /** Build the plan once we know where each file is mounted. */
  plan: (inputPaths: string[], workDir: string) => Plan;
  onProgress?: (fraction: number) => void;
  onLog?: (line: string) => void;
}

const TIME_RE = /time=\s*(-?\d+):(\d+):(\d+(?:\.\d+)?)/;
const WORK = '/work/';

/** Runs a save: mounts inputs, writes helper files, runs each command, returns the output bytes. */
export function run(req: RunRequest): Promise<Uint8Array> {
  return exclusive((ff) =>
    withMounted(ff, req.files, async (paths) => {
      await ff.createDir(WORK).catch(() => {});
      const plan = req.plan(paths, WORK);
      const outputPath = plan.commands.at(-1)!.at(-1)!;
      let step = 0;
      const report = (seconds: number) => {
        if (plan.outputDuration <= 0 || !Number.isFinite(seconds)) return;
        const within = Math.min(1, Math.max(0, seconds) / plan.outputDuration);
        req.onProgress?.(Math.min(0.99, (step + within) / plan.commands.length));
      };
      // ffmpeg.wasm reports encode position via its own progress event (time in microseconds)…
      const onProgress = ({ time }: { progress: number; time: number }) => report(time / 1_000_000);
      // …and some builds also print classic "time=00:00:05.00" stats lines.
      const onLog = ({ message }: { message: string }) => {
        req.onLog?.(message);
        const m = TIME_RE.exec(message);
        if (m) report(+m[1] * 3600 + +m[2] * 60 + +m[3]);
      };
      ff.on('progress', onProgress);
      ff.on('log', onLog);
      try {
        for (const file of plan.files) await ff.writeFile(file.path, file.content);
        for (; step < plan.commands.length; step++) {
          const code = await ff.exec(plan.commands[step]);
          if (code !== 0) throw new Error(`ffmpeg exited with code ${code}`);
        }
        const data = await ff.readFile(outputPath);
        if (typeof data === 'string') throw new Error('Unexpected text output');
        req.onProgress?.(1);
        return data;
      } finally {
        ff.off('log', onLog);
        ff.off('progress', onProgress);
        for (const node of await ff.listDir(WORK).catch(() => [])) {
          if (!node.isDir) await ff.deleteFile(WORK + node.name).catch(() => {});
        }
      }
    }),
  );
}
