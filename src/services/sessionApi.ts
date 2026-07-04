import type { PitchReading, TrainingConfig } from '../types';
import { apiRequest, isApiConfigured } from './api';

interface StartedSession {
  id: string;
}

/** Converte uma leitura local no formato de medicao esperado pelo back-end. */
function toMeasurementDto(reading: PitchReading, config: TrainingConfig) {
  const dto: Record<string, unknown> = {
    timestampMs: Math.max(0, Math.round(reading.timestampMs)),
    frequencyHz: reading.frequencyHz ?? 0,
    targetNote: config.target.note,
    targetOctave: config.target.octave,
    status: reading.status,
  };
  if (reading.detectedNote) dto.detectedNote = reading.detectedNote;
  if (reading.detectedOctave !== null)
    dto.detectedOctave = reading.detectedOctave;
  if (reading.centsDeviation !== null)
    dto.centsDeviation = reading.centsDeviation;
  return dto;
}

/**
 * Servico de sessao preparado para o back-end. Todas as chamadas sao
 * "best-effort": se a API nao estiver configurada ou falhar, retornam null
 * e o app continua funcionando offline.
 */
export const sessionApi = {
  enabled: isApiConfigured,

  async start(config: TrainingConfig): Promise<string | null> {
    if (!isApiConfigured()) return null;
    try {
      const session = await apiRequest<StartedSession>('/sessions/start', {
        method: 'POST',
        body: JSON.stringify({
          scaleRoot: config.scaleRoot,
          scaleType: config.scaleType,
          toleranceCents: config.toleranceCents,
          targetNotes: [
            { note: config.target.note, octave: config.target.octave },
          ],
        }),
      });
      return session.id;
    } catch {
      return null;
    }
  },

  async sendMeasurements(
    sessionId: string,
    readings: PitchReading[],
    config: TrainingConfig,
  ): Promise<boolean> {
    if (!isApiConfigured() || readings.length === 0) return false;
    const CHUNK = 500;
    try {
      for (let i = 0; i < readings.length; i += CHUNK) {
        const chunk = readings
          .slice(i, i + CHUNK)
          .map((r) => toMeasurementDto(r, config));
        await apiRequest(`/sessions/${sessionId}/measurements`, {
          method: 'POST',
          body: JSON.stringify({ measurements: chunk }),
        });
      }
      return true;
    } catch {
      return false;
    }
  },

  async finish(sessionId: string): Promise<unknown | null> {
    if (!isApiConfigured()) return null;
    try {
      return await apiRequest(`/sessions/${sessionId}/finish`, {
        method: 'POST',
      });
    } catch {
      return null;
    }
  },
};
