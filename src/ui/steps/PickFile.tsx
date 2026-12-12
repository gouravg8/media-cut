import { FolderOpen, Scissors } from 'lucide-react';
import { useRef, useState } from 'react';
import { useStore } from '../../model/store';
import { Button } from '../components/Button';
import { PickArt } from '../components/Art';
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
      <h1 className="text-figure sm:text-display max-w-[30ch]">Cut, join or convert your audio and video</h1>
      <p className="text-muted text-body sm:text-lead mt-3 max-w-[60ch]">
        Open a file, choose what to change and save a new copy. Nothing is uploaded, and it works offline.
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
        className={`cutline relative mt-10 rounded-[32px] p-6 sm:p-12 md:py-16 grid md:grid-cols-[1fr_minmax(0,480px)] gap-10 items-center transition-colors ${
          over ? 'bg-coral-soft' : 'bg-card'
        }`}
      >
        <span aria-hidden className="absolute -top-[25px] left-8 sm:left-12 size-11 rounded-full bg-bg text-coral grid place-items-center">
          <Scissors className="size-6" />
        </span>
        <div>
          <h2 className="hidden sm:block text-title">{over ? 'Let go to open it' : 'Drop a file here'}</h2>
          <p className="hidden sm:block text-muted text-lead mt-1">Or choose one from your computer</p>
          <Button variant="primary" size="lg" className="w-full sm:w-auto sm:mt-6" onClick={() => input.current?.click()}>
            <FolderOpen /> Choose a file
          </Button>
          <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => open(e.target.files)} />
          <p className="text-meta text-muted mt-6 max-w-[42ch]">Works with MP4, MOV, MP3, WAV, M4A, WebM and most other audio and video files</p>
        </div>
        <PickArt className="hidden md:block" />
      </div>
    </div>
  );
}
