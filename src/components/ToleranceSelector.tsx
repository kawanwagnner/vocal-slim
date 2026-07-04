import { TOLERANCE_OPTIONS } from '../utils/music';

interface ToleranceSelectorProps {
  value: number;
  onChange: (cents: number) => void;
}

/** Escolha do nivel de tolerancia (Facil / Normal / Preciso). */
export function ToleranceSelector({ value, onChange }: ToleranceSelectorProps) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {TOLERANCE_OPTIONS.map((opt) => {
        const active = opt.cents === value;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.cents)}
            className={`flex flex-col items-center rounded-xl py-3 transition-colors ${
              active
                ? 'bg-indigo-500 text-white'
                : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <span className="text-base font-semibold">{opt.label}</span>
            <span className="text-xs opacity-80">{opt.cents} cents</span>
          </button>
        );
      })}
    </div>
  );
}
