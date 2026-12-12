/**
 * Runs the exact ffmpeg commands the app generates against the system ffmpeg,
 * then checks the saved files with ffprobe: right length, right streams.
 * Skipped automatically if ffmpeg/ffprobe are not installed.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildPlan, type Clip, type Job } from '../src/engine/buildCommand';
import { parseProbe, type MediaInfo } from '../src/engine/probe';
import type { FormatId } from '../src/engine/formats';
import { keptFromRemoved, type Range } from '../src/model/edits';

const has = (bin: string) => {
  try {
    execFileSync(bin, ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};
const available = has('ffmpeg') && has('ffprobe');
const TMP = join(__dirname, '.tmp');
const f = (name: string) => join(TMP, name);

const ffmpeg = (args: string[]) => execFileSync('ffmpeg', ['-loglevel', 'error', ...args], { stdio: 'pipe' });
const probe = (path: string): MediaInfo =>
  parseProbe(JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', path]).toString()));

let n = 0;
function save(clips: { file: string; segments: Range[] }[], format: FormatId, smaller = false) {
  const work = join(TMP, `work${n++}`) + '/';
  mkdirSync(work, { recursive: true });
  const job: Job = {
    clips: clips.map<Clip>((c) => ({ path: f(c.file), info: probe(f(c.file)), segments: c.segments })),
    format, smaller, outputPath: `${work}out.${format}`, workDir: work,
  };
  const plan = buildPlan(job);
  for (const file of plan.files) writeFileSync(file.path, file.content);
  for (const cmd of plan.commands) ffmpeg(cmd);
  return { plan, out: probe(job.outputPath) };
}

describe.skipIf(!available)('integration with real ffmpeg', () => {
  beforeAll(() => {
    rmSync(TMP, { recursive: true, force: true });
    mkdirSync(TMP, { recursive: true });
    // 20 s video 640x360@30 with sound, keyframe every 2 s
    ffmpeg(['-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=20', '-f', 'lavfi', '-i', 'sine=f=440:d=20',
      '-c:v', 'libx264', '-g', '60', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', f('short.mp4')]);
    // 90 s small video (long enough for the fast path)
    ffmpeg(['-f', 'lavfi', '-i', 'testsrc2=s=160x90:r=25:d=90', '-f', 'lavfi', '-i', 'sine=f=330:d=90',
      '-c:v', 'libx264', '-g', '50', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', f('long.mp4')]);
    // 5 s MOV of a different size
    ffmpeg(['-f', 'lavfi', '-i', 'testsrc=s=320x240:r=25:d=5', '-f', 'lavfi', '-i', 'sine=f=660:d=5',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', f('other.mov')]);
    // 30 s MP3 and 10 s WAV
    ffmpeg(['-f', 'lavfi', '-i', 'sine=f=440:d=30', '-c:a', 'libmp3lame', '-q:a', '4', f('song.mp3')]);
    ffmpeg(['-f', 'lavfi', '-i', 'sine=f=220:d=10', f('voice.wav')]);
    // 4 s WebM with an odd size, like a screen recording (H.264 can't take 1217x970 as-is)
    ffmpeg(['-f', 'lavfi', '-i', 'testsrc2=s=1217x970:r=25:d=4', '-f', 'lavfi', '-i', 'sine=f=500:d=4',
      '-c:v', 'libvpx', '-deadline', 'realtime', '-b:v', '500k', '-c:a', 'libopus', '-shortest', f('odd.webm')]);
  });

  it('reads media info with ffprobe', () => {
    const info = probe(f('short.mp4'));
    expect(info).toMatchObject({ hasVideo: true, hasAudio: true, videoCodec: 'h264', audioCodec: 'aac', width: 640, height: 360 });
    expect(info.duration).toBeCloseTo(20, 0);
    expect(probe(f('song.mp3'))).toMatchObject({ hasVideo: false, hasAudio: true, audioCodec: 'mp3' });
  });

  it('Remove a part (MP3): 30 s minus 10–18 s = 22 s', () => {
    const { plan, out } = save([{ file: 'song.mp3', segments: keptFromRemoved([{ start: 10, end: 18 }], 30) }], 'mp3');
    expect(plan.mode).toBe('copy');
    expect(out.duration).toBeCloseTo(22, 0);
    expect(out.hasVideo).toBe(false);
  });

  it('Keep only a part (WAV): 2.5–7.5 s = 5 s exactly', () => {
    const { out } = save([{ file: 'voice.wav', segments: [{ start: 2.5, end: 7.5 }] }], 'wav');
    expect(Math.abs(out.duration - 5)).toBeLessThan(0.01);
  });

  it('Remove a part (short video): exact cut, 20 s minus 5.5–9.2 s = 16.3 s', () => {
    const { plan, out } = save([{ file: 'short.mp4', segments: keptFromRemoved([{ start: 5.5, end: 9.2 }], 20) }], 'mp4');
    expect(plan.mode).toBe('encode');
    expect(Math.abs(out.duration - 16.3)).toBeLessThan(0.1);
    expect(out).toMatchObject({ hasVideo: true, hasAudio: true, width: 640, height: 360 });
  });

  it('Remove a part (long video): fast cut, within a keyframe of 80 s', () => {
    const { plan, out } = save([{ file: 'long.mp4', segments: keptFromRemoved([{ start: 30, end: 40 }], 90) }], 'mp4');
    expect(plan.mode).toBe('copy');
    expect(Math.abs(out.duration - 80)).toBeLessThan(2.1);
  });

  it('Join files of different sizes: 20 s + 5 s = 25 s at the first file size', () => {
    const { plan, out } = save([
      { file: 'short.mp4', segments: [{ start: 0, end: 20 }] },
      { file: 'other.mov', segments: [{ start: 0, end: 5 }] },
    ], 'mp4');
    expect(plan.mode).toBe('encode');
    expect(Math.abs(out.duration - 25)).toBeLessThan(0.15);
    expect(out).toMatchObject({ width: 640, height: 360, hasAudio: true });
  });

  it('Join MP3 + WAV into MP3: 30 s + 10 s = 40 s', () => {
    const { out } = save([
      { file: 'song.mp3', segments: [{ start: 0, end: 30 }] },
      { file: 'voice.wav', segments: [{ start: 0, end: 10 }] },
    ], 'mp3');
    expect(out.duration).toBeCloseTo(40, 0);
  });

  it('Change file type: video → MP3 keeps only the sound', () => {
    const { out } = save([{ file: 'short.mp4', segments: [{ start: 0, end: 20 }] }], 'mp3');
    expect(out).toMatchObject({ hasVideo: false, hasAudio: true, audioCodec: 'mp3' });
    expect(out.duration).toBeCloseTo(20, 0);
  });

  it('Change file type: odd-sized WebM (1217x970) → MP4 trims to 1216x970', () => {
    const { plan, out } = save([{ file: 'odd.webm', segments: [{ start: 0, end: 4 }] }], 'mp4');
    expect(plan.mode).toBe('encode');
    expect(out).toMatchObject({ videoCodec: 'h264', width: 1216, height: 970, hasAudio: true });
    expect(out.duration).toBeCloseTo(4, 0);
  });
  it('Change file type: MOV → MP4 is a lossless re-package', () => {
    const { plan, out } = save([{ file: 'other.mov', segments: [{ start: 0, end: 5 }] }], 'mp4');
    expect(plan.mode).toBe('copy');
    expect(out).toMatchObject({ videoCodec: 'h264', width: 320, height: 240 });
  });

  it('Change file type: MP4 → WebM, made smaller', () => {
    const { out } = save([{ file: 'short.mp4', segments: [{ start: 0, end: 20 }] }], 'webm', true);
    expect(out).toMatchObject({ videoCodec: 'vp8', audioCodec: 'opus' });
    expect(out.duration).toBeCloseTo(20, 0);
  });

  it('Change file type: WAV → FLAC and OGG', () => {
    expect(save([{ file: 'voice.wav', segments: [{ start: 0, end: 10 }] }], 'flac').out.audioCodec).toBe('flac');
    expect(save([{ file: 'voice.wav', segments: [{ start: 0, end: 10 }] }], 'ogg').out.audioCodec).toBe('vorbis');
  });
});
