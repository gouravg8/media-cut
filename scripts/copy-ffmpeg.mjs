// Copies the ffmpeg.wasm core into public/ so the app serves it itself (no CDN → works offline).
import { cpSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'node_modules/@ffmpeg/core/dist/esm');
const dest = join(root, 'public/ffmpeg');

if (!existsSync(src)) {
  console.warn('[copy-ffmpeg] @ffmpeg/core not installed yet, skipping');
  process.exit(0);
}
mkdirSync(dest, { recursive: true });
for (const f of ['ffmpeg-core.js', 'ffmpeg-core.wasm']) cpSync(join(src, f), join(dest, f));
console.log('[copy-ffmpeg] copied ffmpeg core to public/ffmpeg');
