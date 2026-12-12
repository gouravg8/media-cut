import { useEffect } from 'react';
import { warmUp } from '../engine/ffmpegClient';
import { useStore, type Step } from '../model/store';
import { Header } from './Header';
import { ChooseTask } from './steps/ChooseTask';
import { PickFile } from './steps/PickFile';
import { PartEditor } from './tasks/PartEditor';
import { JoinFiles } from './tasks/JoinFiles';
import { ChangeType } from './tasks/ChangeType';
import { Done } from './steps/Done';
import { Saving } from './steps/Saving';
import { startSave } from './save';

const STEP_INDEX: Record<Step, number> = { pick: 0, task: 1, edit: 2, saving: 2, done: 3 };

export function App() {
  const step = useStore((s) => s.step);
  const task = useStore((s) => s.task);

  // Load the media engine in the background right away; it's needed to read the file.
  useEffect(warmUp, []);

  return (
    <div className="min-h-full flex flex-col">
      <Header current={STEP_INDEX[step]} />
      <main className="flex-1">
        {step === 'pick' && <PickFile />}
        {step === 'task' && <ChooseTask />}
        {step === 'edit' && (task === 'keep' || task === 'remove') && <PartEditor onSave={startSave} />}
        {step === 'edit' && task === 'join' && <JoinFiles onSave={startSave} />}
        {step === 'edit' && task === 'change' && <ChangeType onSave={startSave} />}
        {step === 'saving' && <Saving />}
        {step === 'done' && <Done />}
      </main>
    </div>
  );
}
