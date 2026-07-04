import type { SessionSummary as Summary } from '../types';

interface SessionSummaryProps {
  summary: Summary;
  onRestart: () => void;
  onHome: () => void;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-800 px-4 py-3 text-center">
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="mt-0.5 text-xs text-slate-400">{label}</div>
    </div>
  );
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** Resumo da sessao exibido ao parar o treino. */
export function SessionSummary({
  summary,
  onRestart,
  onHome,
}: SessionSummaryProps) {
  return (
    <div className="w-full max-w-md space-y-5">
      <h2 className="text-center text-2xl font-bold text-white">
        Resumo da sessão
      </h2>

      <div className="rounded-2xl bg-tune-good/10 p-5 text-center">
        <div className="text-5xl font-extrabold text-tune-good">
          {summary.percentInTune}%
        </div>
        <div className="mt-1 text-sm text-slate-300">do tempo afinado</div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Stat label="Acima" value={`${summary.percentTooHigh}%`} />
        <Stat label="Abaixo" value={`${summary.percentTooLow}%`} />
        <Stat label="No tom" value={`${summary.percentInScale}%`} />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Stat
          label="Nota mais estável"
          value={summary.mostStableNote ?? '–'}
        />
        <Stat label="Duração" value={formatDuration(summary.durationSeconds)} />
      </div>

      <p className="rounded-xl bg-slate-800 px-4 py-3 text-center text-base font-medium text-slate-100">
        {summary.recommendation}
      </p>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onHome}
          className="flex-1 rounded-xl bg-slate-800 py-3 font-semibold text-slate-200 hover:bg-slate-700"
        >
          Início
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="flex-1 rounded-xl bg-indigo-500 py-3 font-semibold text-white hover:bg-indigo-400"
        >
          Treinar de novo
        </button>
      </div>
    </div>
  );
}
