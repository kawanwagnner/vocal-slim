import { useCallback, useEffect, useRef, useState } from 'react';
import { YIN } from 'pitchfinder';

export interface PitchDetectionState {
  /** Frequencia suavizada em Hz, ou null em silencio. */
  frequencyHz: number | null;
  /** A leitura recente esta estavel (pouca oscilacao)? */
  isStable: boolean;
  /** Captura ativa? */
  isListening: boolean;
  /** Nivel de volume atual (0..1), util para o medidor de audio. */
  volume: number;
  /** Mensagem de erro amigavel (permissao negada, sem suporte etc). */
  error: string | null;
}

const FFT_SIZE = 4096;
const MIN_FREQ = 70; // Hz - abaixo disso ignoramos (ruido/grave demais p/ voz)
const MAX_FREQ = 1100; // Hz - acima disso ignoramos
const RMS_SILENCE = 0.004; // limiar de volume para considerar silencio (sensivel)
const HISTORY_SIZE = 8; // leituras recentes p/ suavizacao e estabilidade
const STABLE_CENTS = 90; // desvio-padrao maximo (cents) p/ considerar estavel
const EMIT_INTERVAL_MS = 60; // throttle de atualizacao de estado
const RELEASE_MS = 220; // segura a nota durante quedas curtas de volume (anti-flicker)
const ATTACK_FRAMES = 2; // frames seguidos p/ confirmar inicio da voz
const OUTLIER_CENTS = 700; // alem disso (apos dobrar oitava) tratamos como erro

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Dobra/divide a frequencia para a mesma oitava da referencia. Corrige os erros
 * de subharmonico do YIN (que as vezes detecta uma oitava abaixo/acima).
 */
function foldToOctaveOf(freq: number, ref: number): number {
  let f = freq;
  while (f / ref > 1.5) f /= 2;
  while (ref / f > 1.5) f *= 2;
  return f;
}

function centsStdDev(freqs: number[]): number {
  if (freqs.length < 2) return 0;
  const ref = freqs[0];
  const cents = freqs.map((f) => 1200 * Math.log2(f / ref));
  const mean = cents.reduce((s, c) => s + c, 0) / cents.length;
  const variance =
    cents.reduce((s, c) => s + (c - mean) ** 2, 0) / cents.length;
  return Math.sqrt(variance);
}

/**
 * Captura o microfone e detecta a frequencia fundamental da voz em tempo real
 * usando o algoritmo YIN (pitchfinder) sobre a Web Audio API.
 *
 * Privacidade: nenhum audio bruto e gravado ou enviado; apenas a frequencia
 * detectada vive em memoria durante a captura.
 */
export function usePitchDetection(): PitchDetectionState & {
  start: () => Promise<void>;
  stop: () => void;
  getAnalyser: () => AnalyserNode | null;
} {
  const [state, setState] = useState<PitchDetectionState>({
    frequencyHz: null,
    isStable: false,
    isListening: false,
    volume: 0,
    error: null,
  });

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const bufferRef = useRef<Float32Array<ArrayBuffer> | null>(null);
  const detectorRef = useRef<((buf: Float32Array) => number | null) | null>(
    null,
  );
  const historyRef = useRef<number[]>([]);
  const lastEmitRef = useRef<number>(0);
  const lastVoicedAtRef = useRef<number>(0);
  const voicedRunRef = useRef<number>(0);

  const cleanup = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close();
    }
    audioCtxRef.current = null;
    analyserRef.current = null;
    detectorRef.current = null;
    historyRef.current = [];
    voicedRunRef.current = 0;
    lastVoicedAtRef.current = 0;
  }, []);

  const tick = useCallback(() => {
    const analyser = analyserRef.current;
    const buffer = bufferRef.current;
    const detect = detectorRef.current;
    if (!analyser || !buffer || !detect) return;

    analyser.getFloatTimeDomainData(buffer);
    const now = performance.now();

    // Volume (RMS) para detectar silencio.
    let sumSquares = 0;
    for (let i = 0; i < buffer.length; i++) sumSquares += buffer[i] * buffer[i];
    const rms = Math.sqrt(sumSquares / buffer.length);

    const history = historyRef.current;

    // 1. Frequencia bruta dentro da faixa vocal.
    let rawFreq: number | null = null;
    if (rms >= RMS_SILENCE) {
      const detected = detect(buffer);
      if (detected && detected >= MIN_FREQ && detected <= MAX_FREQ) {
        rawFreq = detected;
      }
    }

    // 2. Correcao de oitava + rejeicao de outliers contra a mediana atual.
    if (rawFreq !== null && history.length >= 3) {
      const med = median(history);
      const folded = foldToOctaveOf(rawFreq, med);
      const cents = Math.abs(1200 * Math.log2(folded / med));
      rawFreq = cents > OUTLIER_CENTS ? null : folded;
    }

    // 3. Attack: exige alguns frames seguidos antes de aceitar a voz.
    if (rawFreq !== null) {
      voicedRunRef.current += 1;
      if (voicedRunRef.current >= ATTACK_FRAMES) {
        lastVoicedAtRef.current = now;
        history.push(rawFreq);
        if (history.length > HISTORY_SIZE) history.shift();
      }
    } else {
      voicedRunRef.current = 0;
    }

    // 4. Release: so vira silencio depois de RELEASE_MS sem voz (anti-flicker).
    const voiced =
      history.length > 0 && now - lastVoicedAtRef.current <= RELEASE_MS;
    if (!voiced) history.length = 0;

    if (now - lastEmitRef.current >= EMIT_INTERVAL_MS) {
      lastEmitRef.current = now;
      // Volume perceptual (0..1) para o medidor de audio.
      const volume = Math.min(1, Math.sqrt(rms) * 3);
      if (history.length === 0) {
        setState((s) => ({
          ...s,
          frequencyHz: null,
          isStable: false,
          volume,
        }));
      } else {
        const smoothed = median(history);
        const stable =
          history.length >= 3 && centsStdDev(history) <= STABLE_CENTS;
        setState((s) => ({
          ...s,
          frequencyHz: smoothed,
          isStable: stable,
          volume,
        }));
      }
    }

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const start = useCallback(async () => {
    if (state.isListening) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setState((s) => ({
        ...s,
        error: 'Seu navegador não suporta captura de áudio (getUserMedia).',
      }));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          // Mantemos a supressao de ruido desligada para nao distorcer o pitch,
          // mas ligamos o ganho automatico para captar vozes mais baixas.
          noiseSuppression: false,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioCtxRef.current = audioCtx;
      if (audioCtx.state === 'suspended') await audioCtx.resume();

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = FFT_SIZE;
      source.connect(analyser);
      analyserRef.current = analyser;

      bufferRef.current = new Float32Array(analyser.fftSize);
      // probabilityThreshold mais baixo => detecta vozes mais fracas/menos limpas.
      detectorRef.current = YIN({
        sampleRate: audioCtx.sampleRate,
        probabilityThreshold: 0.05,
      });
      historyRef.current = [];
      lastEmitRef.current = 0;
      voicedRunRef.current = 0;
      lastVoicedAtRef.current = 0;

      setState({
        frequencyHz: null,
        isStable: false,
        isListening: true,
        volume: 0,
        error: null,
      });
      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      cleanup();
      const message =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Permissão de microfone negada. Libere o acesso para treinar.'
          : 'Não foi possível acessar o microfone.';
      setState({
        frequencyHz: null,
        isStable: false,
        isListening: false,
        volume: 0,
        error: message,
      });
    }
  }, [state.isListening, tick, cleanup]);

  const stop = useCallback(() => {
    cleanup();
    setState((s) => ({ ...s, isListening: false, frequencyHz: null }));
  }, [cleanup]);

  // Garante limpeza ao desmontar.
  useEffect(() => cleanup, [cleanup]);

  /** Acesso ao AnalyserNode para visualizacoes (ex.: forma de onda). */
  const getAnalyser = useCallback(() => analyserRef.current, []);

  return { ...state, start, stop, getAnalyser };
}
