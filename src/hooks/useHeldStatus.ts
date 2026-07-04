import { useEffect, useRef, useState } from 'react';
import type { PitchStatus } from '../types';

/**
 * Tempo (ms) que um novo status precisa persistir antes de ser exibido.
 * Silencio/instavel exigem mais tempo para evitar piscadas em quedas curtas.
 */
const HOLD_MS: Record<PitchStatus, number> = {
  IN_TUNE: 80,
  TOO_LOW: 120,
  TOO_HIGH: 120,
  UNSTABLE: 280,
  SILENCE: 350,
};

/**
 * Estabiliza o status exibido: só troca quando o novo status se mantém por um
 * tempo mínimo. Excursões curtas (flicker) são descartadas. Resultado: feedback
 * firme, sem ficar pulando entre "silêncio / muito baixo / afinado".
 */
export function useHeldStatus(raw: PitchStatus): PitchStatus {
  const [held, setHeld] = useState<PitchStatus>(raw);
  const heldRef = useRef<PitchStatus>(raw);

  useEffect(() => {
    if (raw === heldRef.current) return; // já é o status exibido
    const timer = setTimeout(() => {
      heldRef.current = raw;
      setHeld(raw);
    }, HOLD_MS[raw]);
    return () => clearTimeout(timer); // raw mudou antes de firmar -> cancela
  }, [raw]);

  return held;
}
