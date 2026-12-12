/**
 * Picture strip (video) and sound wave (audio) for the editing bar.
 * Uses the browser's own decoders — fast, and nothing leaves the computer.
 */

/** Grab `count` evenly spaced frames as small JPEG data URLs. Resolves with what it could get. */
export async function videoThumbnails(url: string, duration: number, count: number, height = 90): Promise<string[]> {
  const video = document.createElement('video');
  video.muted = true;
  video.preload = 'auto';
  video.playsInline = true;
  video.src = url;
  try {
    await once(video, 'loadeddata', 8000);
  } catch {
    return [];
  }
  const ratio = video.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : 16 / 9;
  const canvas = document.createElement('canvas');
  canvas.height = height;
  canvas.width = Math.round(height * ratio);
  const ctx = canvas.getContext('2d')!;
  const frames: string[] = [];
  for (let i = 0; i < count; i++) {
    const t = Math.min(duration - 0.05, ((i + 0.5) / count) * duration);
    try {
      video.currentTime = Math.max(0, t);
      await once(video, 'seeked', 5000);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      frames.push(canvas.toDataURL('image/jpeg', 0.7));
    } catch {
      break;
    }
  }
  video.removeAttribute('src');
  video.load();
  return frames;
}

/** Peak levels (0..1) for `buckets` slices of the file. Skips very large files to save memory. */
export async function audioPeaks(file: File, buckets: number): Promise<number[] | null> {
  if (file.size > 300_000_000) return null;
  try {
    const ctx = new OfflineAudioContext(1, 1, 44100);
    const buffer = await ctx.decodeAudioData(await file.arrayBuffer());
    const data = buffer.getChannelData(0);
    const size = Math.max(1, Math.floor(data.length / buckets));
    const peaks: number[] = [];
    let max = 0;
    for (let b = 0; b < buckets; b++) {
      let peak = 0;
      const end = Math.min(data.length, (b + 1) * size);
      for (let i = b * size; i < end; i += 4) {
        const v = Math.abs(data[i]);
        if (v > peak) peak = v;
      }
      peaks.push(peak);
      if (peak > max) max = peak;
    }
    return max > 0 ? peaks.map((p) => p / max) : peaks;
  } catch {
    return null;
  }
}

function once(el: HTMLMediaElement, event: string, timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`timeout waiting for ${event}`));
    }, timeoutMs);
    const ok = () => {
      cleanup();
      resolve();
    };
    const fail = () => {
      cleanup();
      reject(new Error('media error'));
    };
    const cleanup = () => {
      clearTimeout(timer);
      el.removeEventListener(event, ok);
      el.removeEventListener('error', fail);
    };
    el.addEventListener(event, ok);
    el.addEventListener('error', fail);
  });
}
