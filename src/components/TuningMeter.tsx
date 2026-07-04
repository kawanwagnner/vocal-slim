import type { FeedbackLevel } from '../types';

interface TuningMeterProps {
  /** Desvio atual em cents (null em silencio). */
  cents: number | null;
  /** Tolerancia em cents (zona verde). */
  tolerance: number;
  /** Nivel de cor atual. */
  level: FeedbackLevel;
}

const RANGE = 100; // a regua vai de -100 a +100 cents
const DOT_COLOR: Record<FeedbackLevel, string> = {
  good: 'bg-tune-good',
  close: 'bg-tune-close',
  bad: 'bg-tune-bad',
  idle: 'bg-slate-500',
};

/**
 * Régua horizontal de afinação: mostra continuamente se a voz está grave
 * (esquerda) ou aguda (direita) e o quanto. A faixa verde central é a zona
 * "afinado". Dá ao iniciante um parâmetro visual constante de como está indo.
 */
export function TuningMeter({ cents, tolerance, level }: TuningMeterProps) {
  const clamped = Math.max(-RANGE, Math.min(RANGE, cents ?? 0));
  const dotPos = 50 + (clamped / RANGE) * 50; // 0..100%
  const zoneWidth = Math.min(100, (tolerance / RANGE) * 100); // largura da zona verde

  return (
    <div className="w-full">
      <div className="mb-1 flex justify-between text-[11px] text-slate-500">
        <span>♭ grave (suba)</span>
        <span>no tom</span>
        <span>agudo (desça) ♯</span>
      </div>
      <div className="relative h-4 w-full rounded-full bg-slate-800">
        {/* zona afinada */}
        <div
          className="absolute top-0 h-full rounded-full bg-tune-good/25"
          style={{
            left: `${50 - zoneWidth / 2}%`,
            width: `${zoneWidth}%`,
          }}
        />
        {/* linha central */}
        <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-slate-600" />
        {/* marcador atual */}
        {cents !== null && (
          <div
            className={`absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-950 transition-[left] duration-100 ${DOT_COLOR[level]}`}
            style={{ left: `${dotPos}%` }}
          />
        )}
      </div>
    </div>
  );
}
