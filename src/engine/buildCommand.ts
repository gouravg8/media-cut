/**
 * PURE: turns "what the user wants" into ffmpeg argument lists.
 *
 * Two strategies, picked automatically (the user never sees this):
 *  - copy:   no re-encoding. Instant and lossless, but video cuts snap to the nearest
 *            keyframe. Used for audio, untouched files and long video results.
 *  - encode: frame-exact cuts, re-encoded. Used for short video results, joining
 *            different kinds of files, "Make file smaller" and most type changes.
 */
import type { Range } from '../model/edits';
import { lengthOf, totalLength } from '../model/edits';
import type { MediaInfo } from './probe';
import { FORMATS, type FormatId } from './formats';

export interface Clip {
  path: string;
  info: MediaInfo;
  segments: Range[];
}

export interface Job {
  clips: Clip[];
  format: FormatId;
  smaller: boolean;
  outputPath: string;
  /** Directory for temporary parts and lists, with trailing slash. */
  workDir: string;
}

export interface Plan {
  mode: 'copy' | 'encode';
  /** Text files to write before running (concat lists). */
  files: { path: string; content: string }[];
  commands: string[][];
  outputDuration: number;
}

/** Video results up to this long are cut frame-exact (re-encoding is affordable in the browser). */
export const EXACT_VIDEO_MAX_SECONDS = 60;

const ts = (n: number) => Math.max(0, n).toFixed(3);
const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
const codecOk = (list: string[] | 'any', codec?: string) => list === 'any' || (!!codec && list.includes(codec));

function validate(job: Job) {
  if (job.clips.length === 0) throw new Error('No files to save');
  const f = FORMATS[job.format];
  if (totalLength(job.clips.flatMap((c) => c.segments)) <= 0) throw new Error('Nothing left to save');
  if (f.kind === 'video' && !job.clips.some((c) => c.info.hasVideo)) throw new Error('These files have no picture');
  if (f.kind === 'audio' && !job.clips.some((c) => c.info.hasAudio)) throw new Error('These files have no sound');
}

/** Can every piece be copied into the chosen file type as-is? */
export function canCopy(job: Job): boolean {
  if (job.smaller) return false;
  const f = FORMATS[job.format];
  const first = job.clips[0].info;
  return job.clips.every(({ info }) => {
    if (f.kind === 'video' && (!info.hasVideo || !codecOk(f.copyVideo, info.videoCodec))) return false;
    if (f.kind === 'audio' && !info.hasAudio) return false;
    if (info.hasAudio && !codecOk(f.copyAudio, info.audioCodec)) return false;
    if (job.clips.length > 1) {
      // Joining without re-encoding only works when all files are the same kind.
      const same =
        info.audioCodec === first.audioCodec &&
        info.hasAudio === first.hasAudio &&
        (f.kind === 'audio' ||
          (info.videoCodec === first.videoCodec && info.width === first.width && info.height === first.height));
      if (!same) return false;
    }
    return true;
  });
}

export function chooseMode(job: Job): 'copy' | 'encode' {
  if (!canCopy(job)) return 'encode';
  const f = FORMATS[job.format];
  if (f.lossless) return 'encode'; // WAV/FLAC: exact cuts at no quality cost
  if (f.kind === 'audio') return 'copy'; // MP3/AAC/OGG: lossless copy, accurate to ~25 ms
  const untouched = job.clips.every(
    (c) => c.segments.length === 1 && c.segments[0].start <= 0.001 && c.segments[0].end >= c.info.duration - 0.001,
  );
  if (untouched) return 'copy';
  const out = totalLength(job.clips.flatMap((c) => c.segments));
  return out > EXACT_VIDEO_MAX_SECONDS ? 'copy' : 'encode';
}

interface Piece {
  clip: Clip;
  seg: Range;
}

const piecesOf = (job: Job): Piece[] =>
  job.clips.flatMap((clip) => clip.segments.filter((s) => lengthOf(s) > 0).map((seg) => ({ clip, seg })));

function buildCopy(job: Job, pieces: Piece[]): Pick<Plan, 'commands' | 'files'> {
  const f = FORMATS[job.format];
  const maps = (info: MediaInfo) =>
    f.kind === 'audio'
      ? ['-map', '0:a:0', '-vn']
      : ['-map', '0:v:0', ...(info.hasAudio ? ['-map', '0:a:0'] : [])];

  const cut = ({ clip, seg }: Piece, out: string) => [
    '-hide_banner', '-y',
    '-ss', ts(seg.start), '-i', clip.path, '-t', ts(lengthOf(seg)),
    ...maps(clip.info),
    '-c', 'copy', '-avoid_negative_ts', 'make_zero',
    ...(f.extra ?? []),
    out,
  ];

  if (pieces.length === 1) return { commands: [cut(pieces[0], job.outputPath)], files: [] };

  const parts = pieces.map((_, i) => `${job.workDir}part${i}.${f.ext}`);
  const list = `${job.workDir}list.txt`;
  return {
    files: [{ path: list, content: parts.map((p) => `file '${p}'`).join('\n') + '\n' }],
    commands: [
      ...pieces.map((p, i) => cut(p, parts[i])),
      ['-hide_banner', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', ...(f.extra ?? []), job.outputPath],
    ],
  };
}

function buildEncode(job: Job, pieces: Piece[]): Pick<Plan, 'commands' | 'files'> {
  const f = FORMATS[job.format];
  const wantVideo = f.kind === 'video';
  const wantAudio = job.clips.some((c) => c.info.hasAudio);
  const joining = new Set(pieces.map((p) => p.clip)).size > 1;

  // When joining different files, everything is fitted to the first video's size and frame rate.
  const ref = job.clips.find((c) => c.info.hasVideo)?.info;
  const W = even(ref?.width ?? 1280);
  const H = even(ref?.height ?? 720);
  const fps = Math.min(60, Math.round((ref?.fps ?? 30) * 1000) / 1000);
  const rate = wantVideo ? 48000 : 44100;

  const inputs: string[] = [];
  const filters: string[] = [];
  const labels: string[] = [];

  pieces.forEach(({ clip, seg }, k) => {
    const len = lengthOf(seg);
    inputs.push('-ss', ts(seg.start), '-t', ts(len), '-i', clip.path);

    if (wantVideo) {
      if (clip.info.hasVideo) {
        // H.264/H.265 in 4:2:0 need an even width and height (a 1217x970 file can't be encoded as-is):
        // joins scale to an even size; a single file loses at most one pixel row/column (no-op if already even).
        const fit = joining
          ? `,scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${fps}`
          : ',crop=trunc(iw/2)*2:trunc(ih/2)*2:0:0';
        filters.push(`[${k}:v:0]setpts=PTS-STARTPTS${fit},format=yuv420p[v${k}]`);
      } else {
        filters.push(`color=c=black:s=${W}x${H}:r=${fps}:d=${ts(len)},format=yuv420p[v${k}]`);
      }
      labels.push(`[v${k}]`);
    }
    if (wantAudio) {
      if (clip.info.hasAudio) {
        const fit = joining ? `,aresample=${rate},aformat=sample_rates=${rate}:channel_layouts=stereo` : '';
        filters.push(`[${k}:a:0]asetpts=PTS-STARTPTS${fit}[a${k}]`);
      } else {
        filters.push(`anullsrc=channel_layout=stereo:sample_rate=${rate},atrim=end=${ts(len)}[a${k}]`);
      }
      labels.push(`[a${k}]`);
    }
  });

  const outs = `${wantVideo ? '[vout]' : ''}${wantAudio ? '[aout]' : ''}`;
  filters.push(`${labels.join('')}concat=n=${pieces.length}:v=${wantVideo ? 1 : 0}:a=${wantAudio ? 1 : 0}${outs}`);

  return {
    files: [],
    commands: [[
      '-hide_banner', '-y',
      ...inputs,
      '-filter_complex', filters.join(';'),
      ...(wantVideo ? ['-map', '[vout]', ...f.video!(job.smaller)] : []),
      ...(wantAudio ? ['-map', '[aout]', ...f.audio(job.smaller)] : []),
      ...(f.extra ?? []),
      job.outputPath,
    ]],
  };
}

export function buildPlan(job: Job): Plan {
  validate(job);
  const pieces = piecesOf(job);
  const mode = chooseMode(job);
  const built = mode === 'copy' ? buildCopy(job, pieces) : buildEncode(job, pieces);
  return { mode, ...built, outputDuration: totalLength(pieces.map((p) => p.seg)) };
}
