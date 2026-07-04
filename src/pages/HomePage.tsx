import { Mic } from 'lucide-react';

interface HomePageProps {
  onStart: () => void;
}

/** Tela inicial: apresentacao e CTA para comecar. */
export function HomePage({ onStart }: HomePageProps) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-400">
        <Mic size={40} />
      </div>
      <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
        Vocal Slim
      </h1>
      <p className="mt-1 text-sm font-medium uppercase tracking-widest text-indigo-400">
        Afinômetro
      </p>
      <p className="mt-6 max-w-sm text-lg text-slate-300">
        Cante uma nota e veja se você está afinado em tempo real.
      </p>
      <button
        type="button"
        onClick={onStart}
        className="mt-10 w-full max-w-xs rounded-2xl bg-indigo-500 py-4 text-lg font-bold text-white shadow-lg shadow-indigo-500/30 transition-colors hover:bg-indigo-400"
      >
        Começar treino
      </button>
      <p className="mt-6 max-w-xs text-xs text-slate-500">
        Usamos seu microfone apenas para detectar a frequência da voz. Nenhum
        áudio é gravado ou enviado.
      </p>
    </div>
  );
}
