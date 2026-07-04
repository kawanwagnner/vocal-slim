import { useEffect, useMemo } from 'react';
import { ArrowLeft, MicOff, Volume2 } from 'lucide-react';
import type { PitchStatus, TrainingConfig } from '../types';
import { usePitchDetection } from '../hooks/usePitchDetection';
import { useVocalSession } from '../hooks/useVocalSession';
import { useHeldStatus } from '../hooks/useHeldStatus';
import {
  centsToNearestOctave,
  frequencyToNote,
  getCoachTip,
  getFeedbackLevel,
  getFeedbackMessage,
  getFeedbackStatus,
  isNoteInScale,
  noteToFrequency,
} from '../utils/music';
import { playReferenceTone } from '../utils/audio/tone';
import { PitchCircle } from '../components/PitchCircle';
import { FeedbackText } from '../components/FeedbackText';
import { ToneIndicator } from '../components/ToneIndicator';
import { SessionSummary } from '../components/SessionSummary';
import { AudioMeter } from '../components/AudioMeter';
import { TuningMeter } from '../components/TuningMeter';

interface TrainPageProps {
  config: TrainingConfig;
  onHome: () => void;
  onRestart: () => void;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** Cartão compacto de estatística ao vivo. */
function LiveStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-800/70 px-2 py-2">
      <div className="text-lg font-bold text-white">{value}</div>
      <div className="text-[11px] text-slate-400">{label}</div>
    </div>
  );
}

export function TrainPage({ config, onHome, onRestart }: TrainPageProps) {
  const pitch = usePitchDetection();
  const session = useVocalSession(config);

  const targetFreq = useMemo(
    () => noteToFrequency(config.target.note, config.target.octave),
    [config.target],
  );

  // Deriva a leitura atual a partir da frequencia detectada.
  const reading = useMemo(() => {
    const { frequencyHz, isStable } = pitch;
    if (frequencyHz === null) {
      const status: PitchStatus = 'SILENCE';
      return {
        frequencyHz: null,
        detectedNote: null,
        detectedOctave: null,
        centsDeviation: null,
        status,
        inScale: null as boolean | null,
      };
    }
    const detected = frequencyToNote(frequencyHz);
    // Tolerante a oitava: acertar a nota em qualquer oitava conta como afinado.
    const centsDeviation = centsToNearestOctave(frequencyHz, targetFreq);
    const status = getFeedbackStatus({
      frequencyHz,
      centsDeviation,
      toleranceCents: config.toleranceCents,
      isStable,
    });
    const inScale = isNoteInScale(
      detected.note,
      config.scaleRoot,
      config.scaleType,
    );
    return {
      frequencyHz,
      detectedNote: detected.note,
      detectedOctave: detected.octave,
      centsDeviation,
      status,
      inScale,
    };
  }, [pitch, targetFreq, config]);

  const { addReading, isRunning } = session;

  // Status "firme": só troca depois de persistir, evitando flicker.
  const displayStatus = useHeldStatus(
    session.isRunning ? reading.status : 'SILENCE',
  );
  const showVoice = session.isRunning && displayStatus !== 'SILENCE';

  const level = getFeedbackLevel(
    displayStatus,
    reading.centsDeviation,
    config.toleranceCents,
  );
  const message = getFeedbackMessage(
    displayStatus,
    reading.centsDeviation,
    config.toleranceCents,
  );
  const coachTip = getCoachTip(
    displayStatus,
    reading.centsDeviation,
    config.toleranceCents,
    session.liveStats.holdSeconds,
  );

  // Alimenta a sessao com a leitura (status firme) enquanto o treino roda.
  useEffect(() => {
    if (!isRunning) return;
    addReading({
      frequencyHz: reading.frequencyHz,
      detectedNote: reading.detectedNote,
      detectedOctave: reading.detectedOctave,
      centsDeviation: reading.centsDeviation,
      status: displayStatus,
      inScale: reading.inScale ?? false,
    });
  }, [reading, displayStatus, isRunning, addReading]);

  const handleStart = async () => {
    await pitch.start();
    await session.start();
  };
  const handleStop = () => {
    pitch.stop();
    void session.stop();
  };

  // Resumo ao terminar.
  if (session.summary && !session.isRunning) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center px-6 py-8">
        <SessionSummary
          summary={session.summary}
          onRestart={onRestart}
          onHome={onHome}
        />
      </div>
    );
  }

  // Erro de microfone.
  if (pitch.error) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
        <MicOff size={56} className="text-tune-bad" />
        <p className="max-w-sm text-lg text-slate-200">{pitch.error}</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onHome}
            className="rounded-xl bg-slate-800 px-5 py-3 font-semibold text-slate-200 hover:bg-slate-700"
          >
            Início
          </button>
          <button
            type="button"
            onClick={handleStart}
            className="rounded-xl bg-indigo-500 px-5 py-3 font-semibold text-white hover:bg-indigo-400"
          >
            Tentar de novo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 py-6">
      {/* Topo: alvo + cronometro */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onHome}
          className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-200"
        >
          <ArrowLeft size={16} /> Sair
        </button>
        <div className="text-sm text-slate-400">
          Alvo:{' '}
          <span className="font-bold text-white">
            {config.target.note}
            {config.target.octave}
          </span>
        </div>
        <div className="w-12 text-right font-mono text-sm text-slate-300">
          {formatTime(session.elapsedSeconds)}
        </div>
      </div>

      {/* Botão para ouvir a nota alvo (referência do "professor") */}
      <div className="mt-2 flex justify-center">
        <button
          type="button"
          onClick={() => void playReferenceTone(targetFreq)}
          className="flex items-center gap-2 rounded-full bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
        >
          <Volume2 size={16} /> Ouvir a nota
        </button>
      </div>

      {/* Centro: feedback */}
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <div className="text-center">
          <FeedbackText
            message={session.isRunning ? message : 'Pronto para começar'}
            level={session.isRunning ? level : 'idle'}
          />
          <p className="mt-2 min-h-[1.25rem] text-sm text-slate-400">
            {session.isRunning ? coachTip : 'Toque em Iniciar e cante a nota.'}
          </p>
        </div>

        <PitchCircle
          level={session.isRunning ? level : 'idle'}
          status={showVoice ? displayStatus : 'SILENCE'}
          detectedNote={showVoice ? reading.detectedNote : null}
          detectedOctave={showVoice ? reading.detectedOctave : null}
          frequencyHz={showVoice ? reading.frequencyHz : null}
        />

        {/* Régua de afinação ao vivo */}
        <div className="w-full max-w-xs">
          <TuningMeter
            cents={showVoice ? reading.centsDeviation : null}
            tolerance={config.toleranceCents}
            level={session.isRunning ? level : 'idle'}
          />
        </div>

        <ToneIndicator inScale={showVoice ? reading.inScale : null} />

        {/* Placar ao vivo: parâmetro de desempenho */}
        {session.isRunning && (
          <div className="grid w-full max-w-xs grid-cols-3 gap-2 text-center">
            <LiveStat label="Afinado" value={`${session.liveStats.percentInTune}%`} />
            <LiveStat
              label="Segurando"
              value={`${session.liveStats.holdSeconds.toFixed(1)}s`}
            />
            <LiveStat
              label="Recorde"
              value={`${session.liveStats.bestHoldSeconds.toFixed(1)}s`}
            />
          </div>
        )}
      </div>

      {/* Gráfico sonoro: confirma que o microfone está captando a voz */}
      {pitch.isListening && (
        <div className="mb-4">
          <AudioMeter
            getAnalyser={pitch.getAnalyser}
            active={pitch.isListening}
            volume={pitch.volume}
          />
        </div>
      )}

      {/* Base: iniciar / parar */}
      <button
        type="button"
        onClick={session.isRunning ? handleStop : handleStart}
        className={`w-full rounded-2xl py-4 text-lg font-bold text-white shadow-lg transition-colors ${
          session.isRunning
            ? 'bg-tune-bad shadow-tune-bad/30 hover:bg-red-500'
            : 'bg-indigo-500 shadow-indigo-500/30 hover:bg-indigo-400'
        }`}
      >
        {session.isRunning ? 'Parar treino' : 'Iniciar treino'}
      </button>

      {session.apiEnabled && (
        <p className="mt-2 text-center text-[11px] text-slate-600">
          Sincronizando com o back-end ao finalizar
        </p>
      )}
    </div>
  );
}
