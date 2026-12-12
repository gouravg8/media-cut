import { FolderOpen, Scissors } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '../components/Button';
import { PickArt } from '../components/Art';
import { ACCEPT, openFiles } from '../loadSource';

export function PickFile() {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  return (
    <div className="page py-8 sm:py-12">
      <h1 className="text-figure sm:text-display max-w-[30ch]">Edit your videos, songs, photos and PDFs</h1>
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
          openFiles(e.dataTransfer.files);
        }}
        className={`cutline relative mt-10 rounded-[32px] p-6 sm:p-12 md:py-14 grid md:grid-cols-[1fr_minmax(0,500px)] gap-10 items-center transition-colors ${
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
          <input
            ref={input}
            type="file"
            accept={ACCEPT.any}
            multiple
            hidden
            onChange={(e) => {
              openFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <p className="text-meta text-muted mt-6 max-w-[44ch]">
            Works with videos, songs and voice notes, photos (including iPhone photos) and PDFs. You can pick several photos or PDFs at once.
          </p>
        </div>
        <PickArt className="hidden md:block" />
      </div>
    </div>
  );
}
