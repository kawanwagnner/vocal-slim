import type {
  DetectedNote,
  FeedbackLevel,
  NoteName,
  PitchStatus,
  ScaleType,
} from '../../types';
import {
  A4_FREQUENCY,
  A4_MIDI,
  NOTES,
  SEMITONES_PER_OCTAVE,
  getScaleNotes,
  noteIndex,
} from './notes';

/**
 * Funcoes puras de teoria musical / afinacao.
 * Referencia: A4 = 440 Hz, MIDI A4 = 69.
 */

function log2(value: number): number {
  return Math.log(value) / Math.log(2);
}

function round(value: number, decimals = 2): number {
  const f = Math.pow(10, decimals);
  return Math.round(value * f) / f;
}

/** Numero MIDI de nota + oitava. Ex.: A4 = 69, C4 = 60. */
export function noteToMidi(note: NoteName, octave: number): number {
  return (octave + 1) * SEMITONES_PER_OCTAVE + noteIndex(note);
}

/** Converte nota + oitava em frequencia (Hz). */
export function noteToFrequency(note: NoteName, octave: number): number {
  const midi = noteToMidi(note, octave);
  return A4_FREQUENCY * Math.pow(2, (midi - A4_MIDI) / SEMITONES_PER_OCTAVE);
}

/** Converte uma frequencia (Hz) na nota ocidental mais proxima. */
export function frequencyToNote(frequencyHz: number): DetectedNote {
  const exactMidi = A4_MIDI + SEMITONES_PER_OCTAVE * log2(frequencyHz / A4_FREQUENCY);
  const midi = Math.round(exactMidi);
  const cents = round((exactMidi - midi) * 100);
  const note = NOTES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / SEMITONES_PER_OCTAVE) - 1;
  const frequency =
    A4_FREQUENCY * Math.pow(2, (midi - A4_MIDI) / SEMITONES_PER_OCTAVE);
  return { note, octave, frequencyHz: round(frequency, 4), cents, midi };
}

/**
 * Desvio em cents entre uma frequencia detectada e uma alvo.
 * Positivo = acima (precisa descer), negativo = abaixo (precisa subir).
 */
export function calculateCentsDeviation(
  detectedHz: number,
  targetHz: number,
): number {
  return round(1200 * log2(detectedHz / targetHz));
}

/**
 * Desvio em cents ate a oitava MAIS PROXIMA da nota alvo. Perdoa erro de oitava:
 * cantar o "C" certo em qualquer oitava conta como afinado. Resultado em
 * [-600, 600] cents. Ideal para iniciantes que ainda nao controlam a oitava.
 */
export function centsToNearestOctave(
  detectedHz: number,
  targetHz: number,
): number {
  if (detectedHz <= 0 || targetHz <= 0) return 0;
  let f = detectedHz;
  while (f / targetHz > Math.SQRT2) f /= 2;
  while (targetHz / f > Math.SQRT2) f *= 2;
  return round(1200 * log2(f / targetHz));
}

/** Indica se uma nota pertence a uma escala/tonalidade. */
export function isNoteInScale(
  note: NoteName,
  root: NoteName,
  type: ScaleType,
): boolean {
  return getScaleNotes(root, type).includes(note);
}

/**
 * Classifica uma leitura de pitch.
 *  - frequencia invalida -> SILENCE
 *  - leitura instavel    -> UNSTABLE
 *  - |cents| <= tolerance -> IN_TUNE
 *  - cents < -tolerance   -> TOO_LOW
 *  - cents > tolerance    -> TOO_HIGH
 */
export function getFeedbackStatus(params: {
  frequencyHz: number | null;
  centsDeviation: number | null;
  toleranceCents: number;
  isStable: boolean;
}): PitchStatus {
  const { frequencyHz, centsDeviation, toleranceCents, isStable } = params;
  if (frequencyHz === null || centsDeviation === null) return 'SILENCE';
  if (!isStable) return 'UNSTABLE';
  if (Math.abs(centsDeviation) <= toleranceCents) return 'IN_TUNE';
  return centsDeviation < 0 ? 'TOO_LOW' : 'TOO_HIGH';
}

/** Nivel de cor para o circulo central a partir do status e do desvio. */
export function getFeedbackLevel(
  status: PitchStatus,
  centsDeviation: number | null,
  toleranceCents: number,
): FeedbackLevel {
  if (status === 'SILENCE') return 'idle';
  if (status === 'IN_TUNE') return 'good';
  if (status === 'UNSTABLE') return 'close';
  // TOO_LOW / TOO_HIGH: "quase" se dentro de ~2x a tolerancia, senao "muito fora".
  const abs = Math.abs(centsDeviation ?? Infinity);
  return abs <= toleranceCents * 2 ? 'close' : 'bad';
}

/**
 * Dica de "professor": frase encorajadora e instrutiva conforme o desempenho.
 */
export function getCoachTip(
  status: PitchStatus,
  centsDeviation: number | null,
  toleranceCents: number,
  holdSeconds: number,
): string {
  const far = Math.abs(centsDeviation ?? 0) > toleranceCents * 2;
  switch (status) {
    case 'SILENCE':
      return 'Cante a nota alvo e segure a voz 🎶';
    case 'UNSTABLE':
      return 'Tente segurar a voz mais firme e contínua.';
    case 'IN_TUNE':
      if (holdSeconds >= 4) return 'Mandou muito bem! Voz firme 👏';
      if (holdSeconds >= 2) return 'Isso! Continue segurando assim…';
      return 'Perfeito! Mantenha a nota.';
    case 'TOO_LOW':
      return far
        ? 'Sua voz está grave demais — suba bastante.'
        : 'Quase! Suba só um tiquinho 👆';
    case 'TOO_HIGH':
      return far
        ? 'Sua voz está aguda demais — desça bastante.'
        : 'Quase! Desça só um tiquinho 👇';
  }
}

/** Mensagem amigavel em pt-BR para o status atual. */
export function getFeedbackMessage(
  status: PitchStatus,
  centsDeviation: number | null,
  toleranceCents: number,
): string {
  switch (status) {
    case 'IN_TUNE':
      return 'Perfeito!';
    case 'SILENCE':
      return 'Silêncio detectado';
    case 'UNSTABLE':
      return 'Instável';
    case 'TOO_LOW': {
      const abs = Math.abs(centsDeviation ?? 0);
      return abs > toleranceCents * 2 ? 'Muito baixo' : 'Sobe um pouco';
    }
    case 'TOO_HIGH': {
      const abs = Math.abs(centsDeviation ?? 0);
      return abs > toleranceCents * 2 ? 'Muito alto' : 'Desce um pouco';
    }
  }
}
