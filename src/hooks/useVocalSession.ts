import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  NoteName,
  PitchReading,
  SessionSummary,
  TrainingConfig,
} from '../types';
import { sessionApi } from '../services/sessionApi';

export interface LiveStats {
  /** % do tempo com voz que ficou afinado. */
  percentInTune: number;
  /** Segundos seguidos afinado neste momento (sequencia atual). */
  holdSeconds: number;
  /** Maior sequencia afinada da sessao (recorde). */
  bestHoldSeconds: number;
}

const EMPTY_LIVE_STATS: LiveStats = {
  percentInTune: 0,
  holdSeconds: 0,
  bestHoldSeconds: 0,
};

/** Calcula metricas ao vivo a partir das leituras acumuladas. */
function computeLiveStats(readings: PitchReading[]): LiveStats {
  const voiced = readings.filter((r) => r.status !== 'SILENCE');
  const inTune = voiced.filter((r) => r.status === 'IN_TUNE').length;
  const percentInTune = voiced.length
    ? Math.round((inTune / voiced.length) * 100)
    : 0;

  // Sequencias afinadas (usando os timestamps das leituras).
  let bestMs = 0;
  let streakStart: number | null = null;
  let lastTs = 0;
  let currentMs = 0;
  for (const r of readings) {
    if (r.status === 'IN_TUNE') {
      if (streakStart === null) streakStart = r.timestampMs;
      currentMs = r.timestampMs - streakStart;
      bestMs = Math.max(bestMs, currentMs);
    } else {
      streakStart = null;
      currentMs = 0;
    }
    lastTs = r.timestampMs;
  }
  // Se a ultima leitura nao foi afinada, a sequencia atual zerou.
  const lastInTune =
    readings.length > 0 && readings[readings.length - 1].status === 'IN_TUNE';
  void lastTs;

  return {
    percentInTune,
    holdSeconds: lastInTune ? Math.round((currentMs / 1000) * 10) / 10 : 0,
    bestHoldSeconds: Math.round((bestMs / 1000) * 10) / 10,
  };
}

function buildSummary(
  readings: PitchReading[],
  durationSeconds: number,
): SessionSummary {
  const voiced = readings.filter((r) => r.status !== 'SILENCE');
  const inTune = voiced.filter((r) => r.status === 'IN_TUNE').length;
  const tooHigh = voiced.filter((r) => r.status === 'TOO_HIGH').length;
  const tooLow = voiced.filter((r) => r.status === 'TOO_LOW').length;
  const inScale = voiced.filter((r) => r.inScale).length;
  const voicedCount = voiced.length || 1;

  // Nota mais frequente entre as leituras afinadas (fallback: entre as com voz).
  const pool = voiced.filter((r) => r.status === 'IN_TUNE');
  const counts = new Map<NoteName, number>();
  for (const r of (pool.length ? pool : voiced)) {
    if (r.detectedNote) {
      counts.set(r.detectedNote, (counts.get(r.detectedNote) ?? 0) + 1);
    }
  }
  let mostStableNote: NoteName | null = null;
  let max = 0;
  for (const [note, count] of counts) {
    if (count > max) {
      max = count;
      mostStableNote = note;
    }
  }

  const percentInTune = Math.round((inTune / voicedCount) * 100);
  let recommendation: string;
  if (tooLow > tooHigh * 1.5) {
    recommendation = 'Você tende a cantar abaixo da nota.';
  } else if (tooHigh > tooLow * 1.5) {
    recommendation = 'Você tende a cantar acima da nota.';
  } else if (percentInTune >= 70) {
    recommendation = 'Boa estabilidade!';
  } else {
    recommendation = 'Continue praticando para ganhar estabilidade.';
  }

  return {
    totalReadings: readings.length,
    voicedReadings: voiced.length,
    percentInTune,
    percentTooHigh: Math.round((tooHigh / voicedCount) * 100),
    percentTooLow: Math.round((tooLow / voicedCount) * 100),
    percentInScale: Math.round((inScale / voicedCount) * 100),
    mostStableNote,
    durationSeconds,
    recommendation,
  };
}

/**
 * Gerencia uma sessao de treino: cronometro, armazenamento das leituras em
 * memoria e geracao do resumo ao parar. Integra-se opcionalmente ao back-end.
 */
export function useVocalSession(config: TrainingConfig) {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [liveStats, setLiveStats] = useState<LiveStats>(EMPTY_LIVE_STATS);
  const [summary, setSummary] = useState<SessionSummary | null>(null);

  const readingsRef = useRef<PitchReading[]>([]);
  const startedAtRef = useRef<number>(0);
  const lastStoredRef = useRef<number>(0);
  const sessionIdRef = useRef<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const start = useCallback(async () => {
    readingsRef.current = [];
    startedAtRef.current = performance.now();
    lastStoredRef.current = 0;
    setSummary(null);
    setElapsedSeconds(0);
    setLiveStats(EMPTY_LIVE_STATS);
    setIsRunning(true);

    timerRef.current = setInterval(() => {
      setElapsedSeconds(
        Math.floor((performance.now() - startedAtRef.current) / 1000),
      );
      setLiveStats(computeLiveStats(readingsRef.current));
    }, 250);

    // Best-effort: cria a sessao no back-end se configurado.
    sessionIdRef.current = await sessionApi.start(config);
  }, [config]);

  /** Registra uma leitura (throttle ~100ms para nao inflar a memoria). */
  const addReading = useCallback(
    (reading: Omit<PitchReading, 'timestampMs'>) => {
      if (!isRunning) return;
      const now = performance.now();
      if (now - lastStoredRef.current < 100) return;
      lastStoredRef.current = now;
      readingsRef.current.push({
        ...reading,
        timestampMs: now - startedAtRef.current,
      });
    },
    [isRunning],
  );

  const stop = useCallback(async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    setIsRunning(false);

    const duration = (performance.now() - startedAtRef.current) / 1000;
    const readings = readingsRef.current;
    setSummary(buildSummary(readings, duration));

    // Best-effort: envia medicoes e finaliza no back-end.
    const sessionId = sessionIdRef.current;
    if (sessionId) {
      void sessionApi
        .sendMeasurements(sessionId, readings, config)
        .then(() => sessionApi.finish(sessionId));
    }
  }, [config]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return {
    isRunning,
    elapsedSeconds,
    liveStats,
    summary,
    readingCount: readingsRef.current.length,
    apiEnabled: sessionApi.enabled(),
    start,
    addReading,
    stop,
  };
}
