import { useEffect, useRef } from 'react';

interface AudioMeterProps {
  /** Retorna o AnalyserNode ativo (ou null se a captura nao iniciou). */
  getAnalyser: () => AnalyserNode | null;
  /** Captura ativa? Quando false, o grafico fica parado. */
  active: boolean;
  /** Nivel de volume atual (0..1) para a barra. */
  volume: number;
}

/**
 * Gráfico sonoro ao vivo: desenha a forma de onda do microfone num canvas e
 * uma barra de nível. Serve para o usuário confirmar que a voz está sendo
 * captada (a linha se mexe e a barra sobe).
 */
export function AudioMeter({ getAnalyser, active, volume }: AudioMeterProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const bufferRef = useRef<Float32Array<ArrayBuffer> | null>(null);

  useEffect(() => {
    if (!active) return;

    const draw = () => {
      const canvas = canvasRef.current;
      const analyser = getAnalyser();
      if (canvas && analyser) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = window.devicePixelRatio || 1;
          const width = canvas.clientWidth;
          const height = canvas.clientHeight;
          if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
            canvas.width = width * dpr;
            canvas.height = height * dpr;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, width, height);

          if (!bufferRef.current || bufferRef.current.length !== analyser.fftSize) {
            bufferRef.current = new Float32Array(analyser.fftSize);
          }
          const buffer = bufferRef.current;
          analyser.getFloatTimeDomainData(buffer);

          // Cor segue o nível: cinza fraco -> verde quando bem captado.
          const strong = volume > 0.18;
          ctx.lineWidth = 2;
          ctx.strokeStyle = strong ? '#22c55e' : '#64748b';
          ctx.beginPath();
          const step = Math.ceil(buffer.length / width);
          for (let x = 0; x < width; x++) {
            const sample = buffer[x * step] ?? 0;
            const y = height / 2 + sample * (height / 2) * 0.95;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [active, getAnalyser, volume]);

  const level = Math.round(Math.min(1, volume) * 100);
  const barColor =
    volume > 0.18 ? 'bg-tune-good' : volume > 0.06 ? 'bg-tune-close' : 'bg-slate-600';

  return (
    <div className="w-full">
      <canvas
        ref={canvasRef}
        className="h-14 w-full rounded-xl bg-slate-900/60 ring-1 ring-slate-800"
      />
      <div className="mt-2 flex items-center gap-2">
        <span className="text-[11px] text-slate-500">Nível</span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-[width] duration-75 ${barColor}`}
            style={{ width: `${level}%` }}
          />
        </div>
      </div>
      <p className="mt-1 text-center text-[11px] text-slate-500">
        {volume > 0.06
          ? 'Som sendo captado 👍'
          : 'Fale ou cante — se a linha se mexe, está captando.'}
      </p>
    </div>
  );
}
