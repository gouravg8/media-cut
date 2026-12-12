import { useEffect, useState } from 'react';
import { Header } from './Header';
import { getFFmpeg } from '../engine/ffmpegClient';

export function App() {
  const [engine, setEngine] = useState('loading…');
  useEffect(() => {
    getFFmpeg().then(() => setEngine('ready')).catch((e) => setEngine(`failed: ${e}`));
  }, []);
  return (
    <div className="h-full flex flex-col">
      <Header current={0} />
      <main className="flex-1 grid place-items-center text-muted">
        <p data-testid="engine">Media engine: {engine}</p>
      </main>
    </div>
  );
}
