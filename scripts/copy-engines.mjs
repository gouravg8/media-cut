// Copies the engines' runtime files into public/ so the app serves them itself (no CDN, so it works offline):
// - the ffmpeg.wasm core (audio and video)
// - pdf.js decoders, standard fonts, character maps and colour profiles (PDF pages)
import { cpSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mod = (p) => join(root, 'node_modules', p);

const ffmpeg = mod('@ffmpeg/core/dist/esm');
if (existsSync(ffmpeg)) {
  const dest = join(root, 'public/ffmpeg');
  mkdirSync(dest, { recursive: true });
  for (const f of ['ffmpeg-core.js', 'ffmpeg-core.wasm']) cpSync(join(ffmpeg, f), join(dest, f));
  console.log('[copy-engines] copied ffmpeg core to public/ffmpeg');
} else {
  console.warn('[copy-engines] @ffmpeg/core not installed yet, skipping');
}

const pdfjs = mod('pdfjs-dist');
if (existsSync(pdfjs)) {
  for (const dir of ['wasm', 'standard_fonts', 'cmaps', 'iccs']) cpSync(join(pdfjs, dir), join(root, 'public/pdfjs', dir), { recursive: true });
  console.log('[copy-engines] copied pdf.js files to public/pdfjs');
} else {
  console.warn('[copy-engines] pdfjs-dist not installed yet, skipping');
}
