import { describe, expect, it } from 'vitest';
import { buildPlan, chooseMode, type Job } from '../src/engine/buildCommand';
import type { MediaInfo } from '../src/engine/probe';
import { defaultFormatFor, formatsFor, outputFileName } from '../src/engine/formats';

const h264: MediaInfo = { duration: 250, hasVideo: true, hasAudio: true, videoCodec: 'h264', audioCodec: 'aac', width: 1920, height: 1080, fps: 30 };
const mp3: MediaInfo = { duration: 180, hasVideo: false, hasAudio: true, audioCodec: 'mp3' };

const job = (over: Partial<Job>): Job => ({
  clips: [{ path: '/in0/a.mp4', info: h264, segments: [{ start: 0, end: 250 }] }],
  format: 'mp4', smaller: false, outputPath: '/work/out.mp4', workDir: '/work/', ...over,
});

describe('chooseMode', () => {
  it('audio cuts are copied (fast, lossless)', () => {
    expect(chooseMode(job({ clips: [{ path: 'a.mp3', info: mp3, segments: [{ start: 10, end: 20 }] }], format: 'mp3' }))).toBe('copy');
  });
  it('short video results are cut exactly', () => {
    expect(chooseMode(job({ clips: [{ path: 'a', info: h264, segments: [{ start: 10, end: 40 }] }] }))).toBe('encode');
  });
  it('long video results are cut fast', () => {
    expect(chooseMode(job({ clips: [{ path: 'a', info: h264, segments: [{ start: 0, end: 80 }, { start: 108, end: 250 }] }] }))).toBe('copy');
  });
  it('untouched compatible file is just re-packaged (MOV → MP4)', () => {
    expect(chooseMode(job({}))).toBe('copy');
  });
  it('"make file smaller" always re-encodes', () => {
    expect(chooseMode(job({ smaller: true }))).toBe('encode');
  });
  it('incompatible codecs re-encode (h264 → WebM)', () => {
    expect(chooseMode(job({ format: 'webm', outputPath: 'o.webm' }))).toBe('encode');
  });
  it('joining different sizes re-encodes', () => {
    const small = { ...h264, width: 640, height: 360 };
    expect(chooseMode(job({ clips: [
      { path: 'a', info: h264, segments: [{ start: 0, end: 250 }] },
      { path: 'b', info: small, segments: [{ start: 0, end: 250 }] },
    ] }))).toBe('encode');
  });
});

describe('buildPlan', () => {
  it('copy mode with several pieces writes parts and a concat list', () => {
    const plan = buildPlan(job({ clips: [{ path: '/in0/a.mp4', info: h264, segments: [{ start: 0, end: 80 }, { start: 108, end: 250 }] }] }));
    expect(plan.mode).toBe('copy');
    expect(plan.outputDuration).toBe(222);
    expect(plan.commands).toHaveLength(3);
    expect(plan.files[0].content).toBe("file '/work/part0.mp4'\nfile '/work/part1.mp4'\n");
    expect(plan.commands[1]).toEqual(expect.arrayContaining(['-ss', '108.000', '-t', '142.000', '-c', 'copy']));
    expect(plan.commands[2].at(-1)).toBe('/work/out.mp4');
  });
  it('encode mode uses one command with a concat filter', () => {
    const plan = buildPlan(job({ clips: [{ path: '/in0/a.mp4', info: h264, segments: [{ start: 0, end: 10 }, { start: 20, end: 30 }] }] }));
    expect(plan.mode).toBe('encode');
    expect(plan.commands).toHaveLength(1);
    const fc = plan.commands[0][plan.commands[0].indexOf('-filter_complex') + 1];
    expect(fc).toContain('concat=n=2:v=1:a=1[vout][aout]');
    expect(plan.commands[0]).toEqual(expect.arrayContaining(['-c:v', 'libx264', '-c:a', 'aac']));
  });
  it('odd-sized video is trimmed to an even size so H.264 can encode it (1217x970)', () => {
    const odd = { ...h264, width: 1217, height: 970 };
    const plan = buildPlan(job({ clips: [{ path: '/in0/a.webm', info: { ...odd, videoCodec: 'vp8' }, segments: [{ start: 0, end: 20 }] }] }));
    expect(plan.mode).toBe('encode');
    const fc = plan.commands[0][plan.commands[0].indexOf('-filter_complex') + 1];
    expect(fc).toContain('crop=trunc(iw/2)*2:trunc(ih/2)*2:0:0');
  });
  it('video → MP3 keeps only the sound', () => {
    const plan = buildPlan(job({ format: 'mp3', outputPath: 'o.mp3' }));
    expect(plan.mode).toBe('encode');
    const cmd = plan.commands[0];
    expect(cmd).not.toContain('[vout]');
    expect(cmd).toEqual(expect.arrayContaining(['-c:a', 'libmp3lame']));
  });
  it('refuses to save nothing', () => {
    expect(() => buildPlan(job({ clips: [{ path: 'a', info: h264, segments: [] }] }))).toThrow('Nothing left to save');
  });
  it('refuses video output from audio-only files', () => {
    expect(() => buildPlan(job({ clips: [{ path: 'a', info: mp3, segments: [{ start: 0, end: 5 }] }] }))).toThrow();
  });
});

describe('formats', () => {
  it('audio files can only become audio', () => {
    expect(formatsFor(false)).not.toContain('mp4');
    expect(formatsFor(true)).toContain('mp3');
  });
  it('defaults to the same type as the input', () => {
    expect(defaultFormatFor('holiday.MOV', true)).toBe('mov');
    expect(defaultFormatFor('song.mp3', false)).toBe('mp3');
    expect(defaultFormatFor('clip.avi', true)).toBe('mp4');
    expect(defaultFormatFor('voice.aac', false)).toBe('m4a');
  });
  it('names the output file', () => {
    expect(outputFileName('holiday-trip.mp4', 'mp4')).toBe('holiday-trip-edited.mp4');
    expect(outputFileName('song', 'mp3', 'joined')).toBe('song-joined.mp3');
  });
});

describe('lossless audio', () => {
  it('WAV cuts are re-encoded so they are exact', () => {
    const wav: MediaInfo = { duration: 10, hasVideo: false, hasAudio: true, audioCodec: 'pcm_s16le' };
    expect(chooseMode(job({ clips: [{ path: 'a.wav', info: wav, segments: [{ start: 2.5, end: 7.5 }] }], format: 'wav' }))).toBe('encode');
  });
});
