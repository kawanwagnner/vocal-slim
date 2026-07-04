import type { NoteName } from '../types';
import { NOTES } from '../utils/music';

interface NoteSelectorProps {
  value: NoteName;
  onChange: (note: NoteName) => void;
}

/** Grade de botoes grandes para escolher a nota alvo. */
export function NoteSelector({ value, onChange }: NoteSelectorProps) {
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
      {NOTES.map((note) => {
        const active = note === value;
        return (
          <button
            key={note}
            type="button"
            onClick={() => onChange(note)}
            className={`rounded-xl py-3 text-lg font-semibold transition-colors ${
              active
                ? 'bg-indigo-500 text-white'
                : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            {note}
          </button>
        );
      })}
    </div>
  );
}
