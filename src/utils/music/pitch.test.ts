import { describe, it, expect } from 'vitest';
import {
  calculateCentsDeviation,
  centsToNearestOctave,
  frequencyToNote,
  getCoachTip,
  getFeedbackLevel,
  getFeedbackMessage,
  getFeedbackStatus,
  isNoteInScale,
  noteToFrequency,
  noteToMidi,
} from './pitch';

describe('noteToFrequency', () => {
  it('A4 = 440 Hz', () => {
    expect(noteToFrequency('A', 4)).toBeCloseTo(440, 5);
  });
  it('C4 ~ 261.63 Hz', () => {
    expect(noteToFrequency('C', 4)).toBeCloseTo(261.6256, 3);
  });
  it('uma oitava acima dobra a frequencia', () => {
    expect(noteToFrequency('A', 5)).toBeCloseTo(880, 5);
  });
});

describe('noteToMidi', () => {
  it('A4 = 69', () => expect(noteToMidi('A', 4)).toBe(69));
  it('C4 = 60', () => expect(noteToMidi('C', 4)).toBe(60));
});

describe('frequencyToNote', () => {
  it('440 Hz -> A4 sem desvio', () => {
    const r = frequencyToNote(440);
    expect(r.note).toBe('A');
    expect(r.octave).toBe(4);
    expect(r.cents).toBeCloseTo(0, 2);
  });
  it('261.63 Hz -> C4', () => {
    const r = frequencyToNote(261.63);
    expect(r.note).toBe('C');
    expect(r.octave).toBe(4);
  });
  it('detecta desvio positivo acima da nota', () => {
    expect(frequencyToNote(445).cents).toBeGreaterThan(0);
  });
});

describe('calculateCentsDeviation', () => {
  it('frequencias iguais -> 0 cents', () => {
    expect(calculateCentsDeviation(440, 440)).toBeCloseTo(0, 5);
  });
  it('um semitom acima -> ~100 cents', () => {
    expect(calculateCentsDeviation(noteToFrequency('A#', 4), 440)).toBeCloseTo(
      100,
      1,
    );
  });
  it('uma oitava acima -> ~1200 cents', () => {
    expect(calculateCentsDeviation(880, 440)).toBeCloseTo(1200, 1);
  });
});

describe('centsToNearestOctave', () => {
  it('perdoa erro de oitava: C3 vs C4 ~ 0 cents', () => {
    const c3 = noteToFrequency('C', 3);
    const c4 = noteToFrequency('C', 4);
    expect(centsToNearestOctave(c3, c4)).toBeCloseTo(0, 1);
  });
  it('mesma oitava continua certo', () => {
    expect(centsToNearestOctave(440, 440)).toBeCloseTo(0, 5);
  });
  it('detecta pequeno desvio dentro da oitava', () => {
    expect(centsToNearestOctave(445, 440)).toBeGreaterThan(0);
    expect(Math.abs(centsToNearestOctave(445, 440))).toBeLessThan(100);
  });
  it('resultado fica entre -600 e 600 cents', () => {
    const v = centsToNearestOctave(311, 440); // entre notas
    expect(v).toBeGreaterThanOrEqual(-600);
    expect(v).toBeLessThanOrEqual(600);
  });
});

describe('isNoteInScale', () => {
  it('E pertence a C maior', () => {
    expect(isNoteInScale('E', 'C', 'MAJOR')).toBe(true);
  });
  it('F# nao pertence a C maior', () => {
    expect(isNoteInScale('F#', 'C', 'MAJOR')).toBe(false);
  });
});

describe('getFeedbackStatus', () => {
  const base = { toleranceCents: 35, isStable: true };
  it('SILENCE sem frequencia', () => {
    expect(
      getFeedbackStatus({ ...base, frequencyHz: null, centsDeviation: null }),
    ).toBe('SILENCE');
  });
  it('UNSTABLE quando instavel', () => {
    expect(
      getFeedbackStatus({
        ...base,
        isStable: false,
        frequencyHz: 440,
        centsDeviation: 5,
      }),
    ).toBe('UNSTABLE');
  });
  it('IN_TUNE dentro da tolerancia', () => {
    expect(
      getFeedbackStatus({ ...base, frequencyHz: 440, centsDeviation: 20 }),
    ).toBe('IN_TUNE');
  });
  it('TOO_LOW abaixo da tolerancia', () => {
    expect(
      getFeedbackStatus({ ...base, frequencyHz: 430, centsDeviation: -60 }),
    ).toBe('TOO_LOW');
  });
  it('TOO_HIGH acima da tolerancia', () => {
    expect(
      getFeedbackStatus({ ...base, frequencyHz: 450, centsDeviation: 60 }),
    ).toBe('TOO_HIGH');
  });
});

describe('getFeedbackLevel', () => {
  it('IN_TUNE -> good', () => {
    expect(getFeedbackLevel('IN_TUNE', 10, 35)).toBe('good');
  });
  it('desvio leve -> close', () => {
    expect(getFeedbackLevel('TOO_HIGH', 50, 35)).toBe('close');
  });
  it('desvio grande -> bad', () => {
    expect(getFeedbackLevel('TOO_LOW', -200, 35)).toBe('bad');
  });
  it('SILENCE -> idle', () => {
    expect(getFeedbackLevel('SILENCE', null, 35)).toBe('idle');
  });
});

describe('getCoachTip', () => {
  it('orienta a subir quando está abaixo', () => {
    expect(getCoachTip('TOO_LOW', -40, 35, 0)).toContain('Suba');
  });
  it('orienta a descer quando está acima', () => {
    expect(getCoachTip('TOO_HIGH', 40, 35, 0)).toContain('Desça');
  });
  it('elogia quando segura a nota por mais tempo', () => {
    expect(getCoachTip('IN_TUNE', 0, 35, 5)).toContain('bem');
  });
  it('pede para cantar em silêncio', () => {
    expect(getCoachTip('SILENCE', null, 35, 0)).toContain('Cante');
  });
});

describe('getFeedbackMessage', () => {
  it('mensagens basicas', () => {
    expect(getFeedbackMessage('IN_TUNE', 0, 35)).toBe('Perfeito!');
    expect(getFeedbackMessage('TOO_LOW', -40, 35)).toBe('Sobe um pouco');
    expect(getFeedbackMessage('TOO_LOW', -200, 35)).toBe('Muito baixo');
    expect(getFeedbackMessage('TOO_HIGH', 40, 35)).toBe('Desce um pouco');
    expect(getFeedbackMessage('TOO_HIGH', 200, 35)).toBe('Muito alto');
    expect(getFeedbackMessage('SILENCE', null, 35)).toBe('Silêncio detectado');
  });
});
