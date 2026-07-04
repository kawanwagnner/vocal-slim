/** Notas ocidentais (sustenidos). */
export type NoteName =
  | 'C'
  | 'C#'
  | 'D'
  | 'D#'
  | 'E'
  | 'F'
  | 'F#'
  | 'G'
  | 'G#'
  | 'A'
  | 'A#'
  | 'B';

export type ScaleType = 'MAJOR' | 'MINOR';

/** Oitavas oferecidas no MVP. */
export type Octave = 2 | 3 | 4 | 5;

/** Status de afinacao de uma leitura. Espelha o enum do back-end. */
export type PitchStatus =
  | 'IN_TUNE'
  | 'TOO_LOW'
  | 'TOO_HIGH'
  | 'UNSTABLE'
  | 'SILENCE';

/** Nivel de cor do feedback visual (circulo central). */
export type FeedbackLevel = 'good' | 'close' | 'bad' | 'idle';

/** Niveis de tolerancia (em cents) oferecidos ao usuario. */
export interface ToleranceOption {
  id: 'easy' | 'normal' | 'precise';
  label: string;
  cents: number;
}

/** Nota alvo escolhida pelo usuario. */
export interface TargetNote {
  note: NoteName;
  octave: Octave;
}

/** Configuracao escolhida na tela de selecao. */
export interface TrainingConfig {
  target: TargetNote;
  toleranceCents: number;
  scaleRoot: NoteName;
  scaleType: ScaleType;
}

/** Resultado de converter uma frequencia na nota mais proxima. */
export interface DetectedNote {
  note: NoteName;
  octave: number;
  frequencyHz: number;
  cents: number;
  midi: number;
}

/** Uma leitura de pitch consolidada usada na tela de treino e na sessao. */
export interface PitchReading {
  timestampMs: number;
  frequencyHz: number | null;
  detectedNote: NoteName | null;
  detectedOctave: number | null;
  centsDeviation: number | null;
  status: PitchStatus;
  inScale: boolean;
}

/** Resumo local da sessao calculado ao parar o treino. */
export interface SessionSummary {
  totalReadings: number;
  voicedReadings: number;
  percentInTune: number;
  percentTooHigh: number;
  percentTooLow: number;
  percentInScale: number;
  mostStableNote: NoteName | null;
  durationSeconds: number;
  recommendation: string;
}
