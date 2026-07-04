import type { NoteName, ScaleType, ToleranceOption, Octave } from '../../types';

export const A4_FREQUENCY = 440;
export const A4_MIDI = 69;
export const SEMITONES_PER_OCTAVE = 12;

/** As 12 notas ocidentais, indexadas (C = 0 ... B = 11). */
export const NOTES: NoteName[] = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
];

/** Oitavas disponiveis na tela de selecao. */
export const OCTAVES: Octave[] = [2, 3, 4, 5];

/** Intervalos (em semitons) das escalas suportadas. */
export const SCALE_INTERVALS: Record<ScaleType, number[]> = {
  MAJOR: [0, 2, 4, 5, 7, 9, 11],
  MINOR: [0, 2, 3, 5, 7, 8, 10],
};

/** Opcoes de tolerancia oferecidas ao usuario. */
export const TOLERANCE_OPTIONS: ToleranceOption[] = [
  { id: 'easy', label: 'Fácil', cents: 50 },
  { id: 'normal', label: 'Normal', cents: 35 },
  { id: 'precise', label: 'Preciso', cents: 25 },
];

/** Indice 0-11 de uma nota. */
export function noteIndex(note: NoteName): number {
  return NOTES.indexOf(note);
}

/** Notas que compoem uma escala/tonalidade. */
export function getScaleNotes(root: NoteName, type: ScaleType): NoteName[] {
  const rootIndex = noteIndex(root);
  return SCALE_INTERVALS[type].map((s) => NOTES[(rootIndex + s) % 12]);
}
