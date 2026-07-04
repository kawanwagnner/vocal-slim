import { useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowDown, ArrowUp, Check, Info } from 'lucide-react';
import type { NoteName, Octave, TrainingConfig } from '../types';
import { NoteSelector } from '../components/NoteSelector';
import { OctaveSelector } from '../components/OctaveSelector';
import { ToleranceSelector } from '../components/ToleranceSelector';
import { InfoTip } from '../components/InfoTip';
import { Modal } from '../components/Modal';
import { noteToFrequency } from '../utils/music';

interface SelectPageProps {
  onStart: (config: TrainingConfig) => void;
  onBack: () => void;
}

/** Cabecalho de uma secao, com um icone "?" opcional que abre a explicacao. */
function SectionHeader({ title, help }: { title: string; help?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center gap-1.5">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
        {title}
      </h2>
      {help}
    </div>
  );
}

/** Tela de selecao: nota alvo, oitava, tolerancia e tonalidade. */
export function SelectPage({ onStart, onBack }: SelectPageProps) {
  const [note, setNote] = useState<NoteName>('C');
  const [octave, setOctave] = useState<Octave>(4);
  const [toleranceCents, setToleranceCents] = useState<number>(35);
  const [howOpen, setHowOpen] = useState(false);

  const targetFreq = noteToFrequency(note, octave);

  const handleStart = () => {
    onStart({
      target: { note, octave },
      toleranceCents,
      scaleRoot: 'C',
      scaleType: 'MAJOR',
    });
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 py-8">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 flex items-center gap-1 self-start text-sm text-slate-400 hover:text-slate-200"
      >
        <ArrowLeft size={16} /> Voltar
      </button>

      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Escolha o treino</h1>
          <p className="mt-1 text-sm text-slate-400">
            Na dúvida, deixe como está e toque em Iniciar.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setHowOpen(true)}
          className="mt-1 flex shrink-0 items-center gap-1 rounded-full bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700"
        >
          <Info size={14} /> Como funciona
        </button>
      </div>

      <section className="mt-6">
        <SectionHeader
          title="Nota alvo"
          help={
            <InfoTip title="Nota alvo">
              É a nota que você vai tentar cantar e segurar com a voz. Cada letra
              (C, D, E…) é uma nota diferente. Comece por uma que seja
              confortável, como o <strong className="text-white">C</strong>.
            </InfoTip>
          }
        />
        <NoteSelector value={note} onChange={setNote} />
      </section>

      <section className="mt-6">
        <SectionHeader
          title="Oitava"
          help={
            <InfoTip title="Oitava">
              É o quão grave ou aguda a nota fica. Números{' '}
              <strong className="text-white">menores</strong> deixam o som mais
              grave (voz mais grossa);{' '}
              <strong className="text-white">maiores</strong> deixam mais agudo
              (mais fino). A oitava <strong className="text-white">4</strong>{' '}
              costuma ser confortável para começar.
            </InfoTip>
          }
        />
        <OctaveSelector value={octave} onChange={setOctave} />
      </section>

      <section className="mt-6">
        <SectionHeader
          title="Tolerância"
          help={
            <InfoTip title="Tolerância">
              É o quanto de “quase certo” ainda conta como afinado. No{' '}
              <strong className="text-white">Fácil</strong> a gente perdoa mais;
              no <strong className="text-white">Preciso</strong> você precisa
              acertar bem em cima da nota. Começando? Use{' '}
              <strong className="text-white">Fácil</strong> ou{' '}
              <strong className="text-white">Normal</strong>.
            </InfoTip>
          }
        />
        <ToleranceSelector value={toleranceCents} onChange={setToleranceCents} />
      </section>

      <section className="mt-6">
        <SectionHeader
          title="Tonalidade"
          help={
            <InfoTip title="Tonalidade">
              É um grupo de notas que combinam entre si. Neste treino usamos{' '}
              <strong className="text-white">Dó maior (C major)</strong>. Se você
              cantar uma nota que não faz parte desse grupo, avisamos que você{' '}
              <strong className="text-white">saiu do tom</strong>.
            </InfoTip>
          }
        />
        <div className="rounded-xl bg-slate-800/60 px-4 py-3 text-sm text-slate-300">
          Dó maior (C major) ·{' '}
          <span className="text-slate-400">C D E F G A B</span>
        </div>
      </section>

      <div className="mt-6 rounded-xl bg-slate-800/60 px-4 py-3 text-center text-sm text-slate-300">
        Alvo:{' '}
        <span className="font-semibold text-white">
          {note}
          {octave}
        </span>{' '}
        ({targetFreq.toFixed(1)} Hz)
      </div>

      <button
        type="button"
        onClick={handleStart}
        className="mt-6 w-full rounded-2xl bg-indigo-500 py-4 text-lg font-bold text-white shadow-lg shadow-indigo-500/30 transition-colors hover:bg-indigo-400"
      >
        Iniciar treino
      </button>

      <Modal
        open={howOpen}
        title="Como funciona o treino"
        onClose={() => setHowOpen(false)}
      >
        <ol className="space-y-3">
          <li className="flex gap-3">
            <span className="font-bold text-indigo-400">1.</span>
            <span>
              Toque em <strong className="text-white">Iniciar treino</strong> e
              permita o uso do microfone.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-bold text-indigo-400">2.</span>
            <span>Cante a nota alvo e tente segurar a voz firme.</span>
          </li>
          <li className="flex gap-3">
            <span className="font-bold text-indigo-400">3.</span>
            <span>
              O círculo fica{' '}
              <span className="font-semibold text-tune-good">verde</span> quando
              você acerta,{' '}
              <span className="font-semibold text-tune-close">amarelo</span>{' '}
              quando está quase, e{' '}
              <span className="font-semibold text-tune-bad">vermelho</span>{' '}
              quando está longe.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-bold text-indigo-400">4.</span>
            <span className="inline-flex flex-wrap items-center gap-1">
              A seta <ArrowUp size={16} className="text-tune-good" /> pede para
              subir a voz, a <ArrowDown size={16} className="text-tune-good" />{' '}
              para descer, e o{' '}
              <Check size={16} className="text-tune-good" /> mostra que acertou.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-bold text-indigo-400">5.</span>
            <span>Ao parar, você vê um resumo de como foi.</span>
          </li>
        </ol>
      </Modal>
    </div>
  );
}
