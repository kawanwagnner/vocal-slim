import { useState, type ReactNode } from 'react';
import { HelpCircle } from 'lucide-react';
import { Modal } from './Modal';

interface InfoTipProps {
  /** Titulo exibido no topo do modal. */
  title: string;
  /** Conteudo explicativo do modal. */
  children: ReactNode;
  /** Rotulo de acessibilidade do botao. */
  label?: string;
}

/** Icone de interrogacao que abre um modal explicativo ao ser clicado. */
export function InfoTip({ title, children, label }: InfoTipProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label ?? `O que é ${title}?`}
        className="rounded-full p-0.5 text-slate-500 transition-colors hover:text-indigo-400"
      >
        <HelpCircle size={16} />
      </button>
      <Modal open={open} title={title} onClose={() => setOpen(false)}>
        {children}
      </Modal>
    </>
  );
}
