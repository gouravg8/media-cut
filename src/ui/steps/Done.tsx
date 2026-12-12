import { Download, FolderOpen, Lock } from 'lucide-react';
import { keptSegments, orderedPdfs, orderedSources, useStore, type Source } from '../../model/store';
import { formatLength, formatSize } from '../../lib/time';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Joined, type Piece } from '../components/Art';
import { downloadResult } from '../save';

export function Done() {
  const s = useStore();
  const { result, startOver, goTo } = s;
  if (!result) return null;
  const zip = result.name.endsWith('.zip');

  return (
    <div className="page py-8 sm:py-16 grid place-items-center">
      <Card className="w-full max-w-xl p-4 sm:p-6">
        <Joined pieces={piecesFor(s)} />
        <div className="px-2 sm:px-4 pt-6 pb-2 sm:pb-4">
          <h1 className="text-figure sm:text-display">Saved</h1>
          <p className="mt-1">
            <span className="font-semibold break-all">{result.name}</span> is in your Downloads folder
          </p>
          <p className="text-meta text-muted mt-1">{result.detail ?? formatLength(result.duration)}, {formatSize(result.size)}</p>

          <div className="flex flex-col sm:flex-row gap-3 mt-8">
            {/* A zip can't be shown in the browser, so it only gets downloaded. */}
            {!zip && (
              <Button variant="primary" className="w-full sm:flex-1" onClick={() => window.open(result.url, '_blank')}>
                <FolderOpen /> Open file
              </Button>
            )}
            <Button variant={zip ? 'primary' : 'secondary'} className="w-full sm:flex-1" onClick={startOver}>Edit another file</Button>
          </div>
          <div className="flex flex-wrap gap-x-2 gap-y-1 mt-4 -ml-3">
            <Button variant="ghost" size="sm" onClick={downloadResult}><Download /> Download again</Button>
            <Button variant="ghost" size="sm" onClick={() => goTo('edit')}>Change something</Button>
          </div>
          <p className="mt-6 text-meta text-muted flex items-center gap-2">
            <Lock /> Your original file was not changed
          </p>
        </div>
      </Card>
    </div>
  );
}

/** What the saved file is made of, as pieces of frames (or sound wave) for the joined picture. */
function piecesFor(s: ReturnType<typeof useStore.getState>): Piece[] {
  // Photos and PDFs: the pictures of what was saved; a join shows each PDF as its own piece.
  if (s.kind === 'pdf' && s.task === 'pdf-join') {
    const docs = orderedPdfs(s).filter((d) => d.thumbs[0]).slice(0, 3);
    if (docs.length > 1) return docs.map((d) => ({ thumbs: d.thumbs.slice(0, 2).filter((t): t is string => !!t), peaks: null, whole: true }));
  }
  if (s.kind !== 'media') return [{ thumbs: (s.result?.thumbs ?? []).slice(0, s.kind === 'pdf' ? 4 : 5), peaks: null, whole: true }];

  const sources = orderedSources(s);
  const piece = (src: Source | undefined, from = 0, to = 1, frames = 8): Piece => {
    if (!src) return { thumbs: [], peaks: null };
    const cut = <T,>(list: T[], n: number) => {
      const part = list.slice(Math.floor(list.length * from), Math.max(Math.floor(list.length * from) + 1, Math.ceil(list.length * to)));
      return part.filter((_, k) => k % Math.max(1, Math.ceil(part.length / n)) === 0);
    };
    return { thumbs: cut(src.thumbs, frames), peaks: src.peaks ? cut(src.peaks, frames * 8) : null };
  };
  if (s.task === 'join') return sources.slice(0, 3).map((src) => piece(src, 0, 1, 4));
  const main = s.sources[0];
  const d = main?.info?.duration ?? 0;
  if ((s.task === 'keep' || s.task === 'remove') && d > 0) {
    const kept = keptSegments(s, d).slice(0, 3);
    return kept.map((k) => piece(main, k.start / d, k.end / d, Math.max(2, Math.round(8 / kept.length))));
  }
  return [piece(main)];
}
