/** Reads media details (length, has picture/sound, codecs) using ffprobe inside ffmpeg.wasm. */

export interface MediaInfo {
  duration: number;
  hasVideo: boolean;
  hasAudio: boolean;
  videoCodec?: string;
  audioCodec?: string;
  width?: number;
  height?: number;
  fps?: number;
}

interface ProbeStream {
  codec_type?: string;
  codec_name?: string;
  width?: number;
  height?: number;
  r_frame_rate?: string;
  avg_frame_rate?: string;
  duration?: string;
  disposition?: { attached_pic?: number };
}
interface ProbeJson {
  format?: { duration?: string };
  streams?: ProbeStream[];
}

function parseRate(rate?: string): number | undefined {
  if (!rate) return undefined;
  const [n, d] = rate.split('/').map(Number);
  const v = d ? n / d : n;
  return Number.isFinite(v) && v > 0 && v < 1000 ? v : undefined;
}

/** Pure: ffprobe JSON (-show_format -show_streams) → MediaInfo. Cover art in MP3/M4A is not "video". */
export function parseProbe(json: ProbeJson): MediaInfo {
  const streams = json.streams ?? [];
  const video = streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  const audio = streams.find((s) => s.codec_type === 'audio');
  const durations = [json.format?.duration, video?.duration, audio?.duration]
    .map((d) => (d === undefined ? NaN : Number(d)))
    .filter((d) => Number.isFinite(d) && d > 0);
  return {
    duration: durations[0] ?? 0,
    hasVideo: !!video,
    hasAudio: !!audio,
    videoCodec: video?.codec_name,
    audioCodec: audio?.codec_name,
    width: video?.width,
    height: video?.height,
    fps: parseRate(video?.avg_frame_rate) ?? parseRate(video?.r_frame_rate),
  };
}
