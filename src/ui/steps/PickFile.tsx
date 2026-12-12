import { FolderOpen, Lock, Sparkles, Upload, UserRound, WifiOff } from 'lucide-react';
import { useRef, useState } from 'react';
import { useStore } from '../../model/store';
import { Button } from '../components/Button';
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
    <div className="flex flex-col items-center px-4 sm:px-6 py-6 sm:py-9 text-center">
      <h1 className="text-[28px] sm:text-[34px] leading-tight font-bold tracking-tight">Edit your audio or video in seconds</h1>
      <p className="text-muted text-[17px] sm:text-[19px] mt-2 max-w-[60ch]">
        Cut, remove a part, join files or change the file type, all on your own computer.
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
        className={`w-full max-w-[860px] mt-6 sm:mt-8 px-5 sm:px-10 py-8 sm:py-14 rounded-[22px] border-[2.5px] border-dashed flex flex-col items-center transition ${
          over ? 'border-primary bg-primary-soft' : 'border-indigo-200 dark:border-indigo-900 bg-card'
        }`}
      >
        <div className="hidden sm:grid size-24 rounded-full bg-primary-soft text-primary place-items-center">
          <Upload className="size-11" />
        </div>
        <h2 className="hidden sm:block text-[28px] font-bold mt-5">Drop your audio or video here</h2>
        <div className="hidden sm:block text-muted my-3.5">or</div>
        <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={() => input.current?.click()}>
          <FolderOpen /> Choose a file
        </Button>
        <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => open(e.target.files)} />
        <div className="mt-6 flex flex-wrap justify-center items-center gap-2.5 text-muted text-[15px]">
          Works with
          {['MP4', 'MOV', 'MP3', 'WAV', 'M4A', 'WebM'].map((t) => (
            <span key={t} className="px-3 py-1 rounded-full bg-bg border border-line font-semibold text-sm">{t}</span>
          ))}
          and more
        </div>
      </div>

      <ul className="grid grid-cols-2 sm:flex sm:flex-wrap justify-center gap-x-4 sm:gap-x-6 gap-y-3 mt-6 sm:mt-8 text-left text-[15px] sm:text-base">
        {[
          [Lock, 'Your file is never uploaded'],
          [UserRound, 'No sign-up needed'],
          [WifiOff, 'Works without internet'],
          [Sparkles, 'Free, no watermark'],
        ].map(([Icon, text]) => {
          const I = Icon as typeof Lock;
          return (
            <li key={text as string} className="flex items-center gap-2.5 text-muted">
              <span className="size-[38px] shrink-0 rounded-[10px] bg-card border border-line grid place-items-center text-keep">
                <I className="size-[19px]" />
              </span>
              {text as string}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
