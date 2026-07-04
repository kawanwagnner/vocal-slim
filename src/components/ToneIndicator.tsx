interface ToneIndicatorProps {
  /** null quando em silencio (sem leitura). */
  inScale: boolean | null;
}

/** Indica se a nota cantada esta dentro ou fora da tonalidade. */
export function ToneIndicator({ inScale }: ToneIndicatorProps) {
  if (inScale === null) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-slate-800 px-4 py-1.5 text-sm font-medium text-slate-400">
        Aguardando voz…
      </span>
    );
  }
  return inScale ? (
    <span className="inline-flex items-center gap-2 rounded-full bg-tune-good/15 px-4 py-1.5 text-sm font-semibold text-tune-good">
      ● Dentro do tom
    </span>
  ) : (
    <span className="inline-flex items-center gap-2 rounded-full bg-tune-bad/15 px-4 py-1.5 text-sm font-semibold text-tune-bad">
      ⚠ Fora do tom
    </span>
  );
}
