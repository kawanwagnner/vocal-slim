/**
 * Toca uma nota de referencia (tom puro) por um curto periodo, para o usuario
 * ouvir o alvo antes/durante o treino — como um professor dando o tom.
 * Usa um OscillatorNode com envelope suave para evitar "clicks".
 */
let sharedCtx: AudioContext | null = null;

function getContext(): AudioContext {
  if (!sharedCtx || sharedCtx.state === 'closed') {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    sharedCtx = new Ctor();
  }
  return sharedCtx;
}

export async function playReferenceTone(
  frequencyHz: number,
  durationMs = 1200,
): Promise<void> {
  const ctx = getContext();
  if (ctx.state === 'suspended') await ctx.resume();

  const now = ctx.currentTime;
  const dur = durationMs / 1000;

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = frequencyHz;

  const gain = ctx.createGain();
  // Envelope: ataque rapido, sustain e release suave.
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.25, now + 0.02);
  gain.gain.setValueAtTime(0.25, now + dur - 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur);

  return new Promise((resolve) => {
    osc.onended = () => resolve();
  });
}
