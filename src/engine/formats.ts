/** Output file types, described in plain words, with the ffmpeg settings behind them. */

export type FormatId = 'mp4' | 'webm' | 'mov' | 'mkv' | 'mp3' | 'm4a' | 'wav' | 'ogg' | 'flac';

export interface OutputFormat {
  id: FormatId;
  kind: 'video' | 'audio';
  label: string; // "MP4 video"
  hint: string; // "Works everywhere"
  ext: string;
  mime: string;
  /** Codecs this container can hold without re-encoding (ffprobe codec_name). */
  copyVideo: string[] | 'any';
  copyAudio: string[] | 'any';
  /** Encoder args. `smaller` = the "Make file smaller" checkbox. */
  video?: (smaller: boolean) => string[];
  audio: (smaller: boolean) => string[];
  extra?: string[];
  /** Lossless audio: re-encoding costs no quality, so cuts are always exact. */
  lossless?: boolean;
}

// Browser encoding is single-threaded, so favour speed; "Make file smaller" trades time for size.
const x264 = (smaller: boolean) => [
  '-c:v', 'libx264', '-preset', smaller ? 'veryfast' : 'ultrafast', '-crf', smaller ? '30' : '22', '-pix_fmt', 'yuv420p',
];
const aac = (normal: string, small: string) => (smaller: boolean) => ['-c:a', 'aac', '-b:a', smaller ? small : normal];

export const FORMATS: Record<FormatId, OutputFormat> = {
  mp4: {
    id: 'mp4', kind: 'video', label: 'MP4 video', hint: 'Works everywhere', ext: 'mp4', mime: 'video/mp4',
    copyVideo: ['h264', 'hevc', 'mpeg4', 'av1'], copyAudio: ['aac', 'mp3', 'alac'],
    video: x264, audio: aac('160k', '96k'), extra: ['-movflags', '+faststart'],
  },
  webm: {
    id: 'webm', kind: 'video', label: 'WebM video', hint: 'For websites', ext: 'webm', mime: 'video/webm',
    copyVideo: ['vp8', 'vp9', 'av1'], copyAudio: ['opus', 'vorbis'],
    video: (smaller) => [
      '-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8',
      '-b:v', smaller ? '800k' : '2500k', '-crf', smaller ? '30' : '10', '-pix_fmt', 'yuv420p',
    ],
    audio: (smaller) => ['-c:a', 'libopus', '-b:a', smaller ? '64k' : '128k'],
  },
  mov: {
    id: 'mov', kind: 'video', label: 'MOV video', hint: 'For Apple apps', ext: 'mov', mime: 'video/quicktime',
    copyVideo: ['h264', 'hevc', 'mpeg4', 'prores', 'mjpeg'], copyAudio: ['aac', 'mp3', 'alac', 'pcm_s16le', 'pcm_s24le'],
    video: x264, audio: aac('160k', '96k'), extra: ['-movflags', '+faststart'],
  },
  mkv: {
    id: 'mkv', kind: 'video', label: 'MKV video', hint: 'Keeps everything', ext: 'mkv', mime: 'video/x-matroska',
    copyVideo: 'any', copyAudio: 'any',
    video: x264, audio: aac('160k', '96k'),
  },
  mp3: {
    id: 'mp3', kind: 'audio', label: 'MP3 audio', hint: 'Works everywhere', ext: 'mp3', mime: 'audio/mpeg',
    copyVideo: [], copyAudio: ['mp3'],
    audio: (smaller) => ['-c:a', 'libmp3lame', '-q:a', smaller ? '6' : '2'],
  },
  m4a: {
    id: 'm4a', kind: 'audio', label: 'M4A audio', hint: 'For Apple devices', ext: 'm4a', mime: 'audio/mp4',
    copyVideo: [], copyAudio: ['aac', 'alac'],
    audio: aac('192k', '96k'), extra: ['-movflags', '+faststart'],
  },
  wav: {
    id: 'wav', kind: 'audio', label: 'WAV audio', hint: 'Best quality, big file', ext: 'wav', mime: 'audio/wav',
    copyVideo: [], copyAudio: ['pcm_s16le', 'pcm_s24le', 'pcm_f32le'],
    audio: () => ['-c:a', 'pcm_s16le'], lossless: true,
  },
  ogg: {
    id: 'ogg', kind: 'audio', label: 'OGG audio', hint: 'Free, open format', ext: 'ogg', mime: 'audio/ogg',
    copyVideo: [], copyAudio: ['vorbis', 'opus'],
    audio: (smaller) => ['-c:a', 'libvorbis', '-q:a', smaller ? '2' : '5'],
  },
  flac: {
    id: 'flac', kind: 'audio', label: 'FLAC audio', hint: 'Best quality, smaller than WAV', ext: 'flac', mime: 'audio/flac',
    copyVideo: [], copyAudio: ['flac'],
    audio: () => ['-c:a', 'flac'], lossless: true,
  },
};

export const VIDEO_FORMATS: FormatId[] = ['mp4', 'webm', 'mov', 'mkv'];
export const AUDIO_FORMATS: FormatId[] = ['mp3', 'm4a', 'wav', 'ogg', 'flac'];

/** Which output types make sense for this input: videos can become audio, not the other way round. */
export function formatsFor(hasVideo: boolean): FormatId[] {
  return hasVideo ? [...VIDEO_FORMATS, ...AUDIO_FORMATS] : AUDIO_FORMATS;
}

const EXT_ALIASES: Record<string, FormatId> = {
  mp4: 'mp4', m4v: 'mp4', webm: 'webm', mov: 'mov', mkv: 'mkv',
  mp3: 'mp3', m4a: 'm4a', aac: 'm4a', wav: 'wav', ogg: 'ogg', oga: 'ogg', opus: 'ogg', flac: 'flac',
};

/** Default output = same type as the input when we can write it, else MP4/MP3. */
export function defaultFormatFor(fileName: string, hasVideo: boolean): FormatId {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  const guess = EXT_ALIASES[ext];
  if (guess && formatsFor(hasVideo).includes(guess) && (FORMATS[guess].kind === 'video') === hasVideo) return guess;
  return hasVideo ? 'mp4' : 'mp3';
}

/** "holiday.mov" + mp4 + "edited" → "holiday-edited.mp4" */
export function outputFileName(inputName: string, format: FormatId, suffix = 'edited'): string {
  const dot = inputName.lastIndexOf('.');
  const stem = (dot > 0 ? inputName.slice(0, dot) : inputName) || 'file';
  return `${stem}-${suffix}.${FORMATS[format].ext}`;
}
