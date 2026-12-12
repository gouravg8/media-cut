import { probeFile } from '../engine/ffmpegClient';
import { audioPeaks, videoThumbnails } from '../engine/visuals';
import { useStore, type Source } from '../model/store';

/** Read a newly opened file: length + type first (fast), then the picture strip or sound wave. */
export async function loadSource(src: Source) {
  const { updateSource } = useStore.getState();
  try {
    const info = await probeFile(src.file);
    if (!info.duration || (!info.hasAudio && !info.hasVideo)) throw new Error('not media');
    updateSource(src.id, { info });
    if (info.hasVideo) {
      const thumbs = await videoThumbnails(src.url, info.duration, 12);
      updateSource(src.id, { thumbs });
    } else {
      const peaks = await audioPeaks(src.file, 240);
      updateSource(src.id, { peaks });
    }
  } catch {
    updateSource(src.id, { error: "We couldn't read this file. Please choose an audio or video file." });
  }
}
