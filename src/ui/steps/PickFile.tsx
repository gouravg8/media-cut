import { FolderOpen } from 'lucide-react';
import { useRef, useState } from 'react';
import { useStore } from '../../model/store';
import { Button } from '../components/Button';
import { LooseFilm } from '../components/Bench';
import { loadSource } from '../loadSource';

export const ACCEPT = 'audio/*,video/*,.mkv,.mov,.m4a,.flac,.ogg,.opus,.webm,.avi,.wmv,.aac';

export function PickFile() {
  const openFile = useStore((s) => s.openFile);
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const open = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    loadSource(openFile(file));
  };

  return (
    <div className="page py-8 sm:py-12">
      <h1 className="text-figure sm:text-display font-semibold max-w-[22ch]">Cut, join or convert your audio and video</h1>
      <p className="text-muted text-body sm:text-lead mt-3 max-w-[60ch]">
        Open a file, choose what to change and save a new copy. It all happens on this computer, even offline, with no sign-up and no watermark.
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          open(e.dataTransfer.files);
        }}
        className={`mat mt-8 rounded-panel p-6 sm:p-12 grid md:grid-cols-[1fr_minmax(0,420px)] gap-10 items-center transition-shadow ${
          over ? 'shadow-[inset_0_0_0_4px_var(--color-tape)]' : ''
        }`}
      >
        <div>
          <h2 className="hidden sm:block text-title font-semibold">{over ? 'Let go to open it' : 'Drop a file on the mat'}</h2>
          <p className="hidden sm:block text-mat-ink mt-1">Or choose one from your computer</p>
          <Button variant="primary" size="lg" className="w-full sm:w-auto sm:mt-6" onClick={() => input.current?.click()}>
            <FolderOpen /> Choose a file
          </Button>
          <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => open(e.target.files)} />
          <p className="text-meta text-mat-ink mt-6">Works with MP4, MOV, MP3, WAV, M4A, WebM and most other audio and video files</p>
        </div>
        <LooseFilm className="mx-2 sm:mx-4" />
      </div>
    </div>
  );
}
