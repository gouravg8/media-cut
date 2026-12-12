/**
 * Thin wrapper around ffmpeg.wasm. Everything runs in a Web Worker inside the browser:
 * input files are mounted read-only (WORKERFS, no copy into memory) and nothing is uploaded.
 */
import { FFmpeg, FFFSType } from '@ffmpeg/ffmpeg';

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

/** Start downloading/compiling the engine early so Save feels instant. */
export function warmUp() {
  getFFmpeg().catch(() => {});
}

/** Kill the worker (used for Cancel). The next call to getFFmpeg() starts a fresh one. */
export function terminate() {
  instance?.terminate();
  instance = null;
  loading = null;
}

export interface RunRequest {
  files: File[];
  /** Build the ffmpeg argument lists once we know where each file is mounted. */
  commands: (inputPaths: string[]) => string[][];
  outputPath: string;
  /** Expected output duration in seconds (for progress). */
  expectedDuration: number;
  onProgress?: (fraction: number) => void;
  onLog?: (line: string) => void;
}

const TIME_RE = /time=\s*(\d+):(\d+):(\d+(?:\.\d+)?)/;

/** Mounts inputs, runs each command in order, returns the output bytes, cleans up. */
export async function run(req: RunRequest): Promise<Uint8Array> {
  const ff = await getFFmpeg();
  const dirs: string[] = [];
  const paths: string[] = [];
  for (const [i, file] of req.files.entries()) {
    const dir = `/in${i}`;
    await ff.createDir(dir).catch(() => {});
    await ff.mount(FFFSType.WORKERFS, { files: [file] }, dir);
    dirs.push(dir);
    paths.push(`${dir}/${file.name}`);
  }

  const commands = req.commands(paths);
  let step = 0;
  const onLog = ({ message }: { message: string }) => {
    req.onLog?.(message);
    const m = TIME_RE.exec(message);
    if (m && req.expectedDuration > 0) {
      const t = +m[1] * 3600 + +m[2] * 60 + +m[3];
      const within = Math.min(1, t / req.expectedDuration);
      req.onProgress?.((step + within) / commands.length);
    }
  };
  ff.on('log', onLog);

  try {
    for (; step < commands.length; step++) {
      const code = await ff.exec(commands[step]);
      if (code !== 0) throw new Error(`ffmpeg exited with code ${code}`);
    }
    req.onProgress?.(1);
    const data = await ff.readFile(req.outputPath);
    if (typeof data === 'string') throw new Error('unexpected text output');
    return data;
  } finally {
    ff.off('log', onLog);
    for (const dir of dirs) await ff.unmount(dir).catch(() => {});
    // Remove any files we wrote (intermediate parts + output) to free memory.
    const list = await ff.listDir('/').catch(() => []);
    for (const node of list) {
      if (!node.isDir && (node.name.startsWith('part') || node.name.startsWith('out') || node.name.endsWith('.txt'))) {
        await ff.deleteFile(`/${node.name}`).catch(() => {});
      }
    }
  }
}
