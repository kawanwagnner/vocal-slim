import type { Octave } from '../types';
import { OCTAVES } from '../utils/music';

interface OctaveSelectorProps {
  value: Octave;
  onChange: (octave: Octave) => void;
}

/** Botoes para escolher a oitava. */
export function OctaveSelector({ value, onChange }: OctaveSelectorProps) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {OCTAVES.map((octave) => {
        const active = octave === value;
        return (
          <button
            key={octave}
            type="button"
            onClick={() => onChange(octave)}
            className={`rounded-xl py-3 text-lg font-semibold transition-colors ${
              active
                ? 'bg-indigo-500 text-white'
                : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            {octave}
          </button>
        );
      })}
    </div>
  );
}
