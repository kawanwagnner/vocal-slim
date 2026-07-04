import { useState } from 'react';
import type { TrainingConfig } from './types';
import { HomePage } from './pages/HomePage';
import { SelectPage } from './pages/SelectPage';
import { TrainPage } from './pages/TrainPage';

type Screen = 'home' | 'select' | 'train';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [config, setConfig] = useState<TrainingConfig | null>(null);

  const startTraining = (cfg: TrainingConfig) => {
    setConfig(cfg);
    setScreen('train');
  };

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      {screen === 'home' && <HomePage onStart={() => setScreen('select')} />}

      {screen === 'select' && (
        <SelectPage
          onStart={startTraining}
          onBack={() => setScreen('home')}
        />
      )}

      {screen === 'train' && config && (
        // key reinicia o estado dos hooks a cada novo treino/config.
        <TrainPage
          key={`${config.target.note}${config.target.octave}-${config.toleranceCents}`}
          config={config}
          onHome={() => setScreen('home')}
          onRestart={() => setScreen('select')}
        />
      )}
    </div>
  );
}
