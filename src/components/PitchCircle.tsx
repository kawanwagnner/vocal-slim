import { ArrowDown, ArrowUp, Check } from 'lucide-react';
import type { FeedbackLevel, PitchStatus } from '../types';

interface PitchCircleProps {
  level: FeedbackLevel;
  status: PitchStatus;
  detectedNote: string | null;
  detectedOctave: number | null;
  frequencyHz: number | null;
}

const LEVEL_STYLES: Record<FeedbackLevel, string> = {
  good: 'bg-tune-good/15 border-tune-good text-tune-good shadow-[0_0_60px] shadow-tune-good/40',
  close: 'bg-tune-close/15 border-tune-close text-tune-close shadow-[0_0_50px] shadow-tune-close/30',
  bad: 'bg-tune-bad/15 border-tune-bad text-tune-bad shadow-[0_0_50px] shadow-tune-bad/30',
  idle: 'bg-slate-700/20 border-slate-600 text-slate-400',
};

/** Seta indicando a direcao da correcao. */
function DirectionArrow({ status }: { status: PitchStatus }) {
  if (status === 'TOO_LOW') return <ArrowUp size={44} strokeWidth={2.5} />; // subir
  if (status === 'TOO_HIGH') return <ArrowDown size={44} strokeWidth={2.5} />; // descer
  if (status === 'IN_TUNE') return <Check size={44} strokeWidth={2.5} />;
  return null;
}

/** Circulo grande central com cor e nota detectada. */
export function PitchCircle({
  level,
  status,
  detectedNote,
  detectedOctave,
  frequencyHz,
}: PitchCircleProps) {
  const animate = level === 'good' ? 'animate-pulse-soft' : '';
  return (
    <div
      className={`mx-auto flex aspect-square w-60 max-w-[70vw] flex-col items-center justify-center rounded-full border-4 transition-colors duration-200 sm:w-72 ${LEVEL_STYLES[level]} ${animate} no-select`}
    >
      <DirectionArrow status={status} />
      <div className="mt-1 text-6xl font-bold tracking-tight text-white">
        {detectedNote ?? '–'}
        {detectedNote && detectedOctave !== null ? (
          <span className="align-top text-2xl text-slate-400">
            {detectedOctave}
          </span>
        ) : null}
      </div>
      <div className="mt-1 text-sm text-slate-400">
        {frequencyHz !== null ? `${frequencyHz.toFixed(1)} Hz` : '— Hz'}
      </div>
    </div>
  );
}
