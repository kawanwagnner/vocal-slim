import type { FeedbackLevel } from '../types';

interface FeedbackTextProps {
  message: string;
  level: FeedbackLevel;
}

const COLOR: Record<FeedbackLevel, string> = {
  good: 'text-tune-good',
  close: 'text-tune-close',
  bad: 'text-tune-bad',
  idle: 'text-slate-400',
};

/** Mensagem principal de feedback, grande e clara. */
export function FeedbackText({ message, level }: FeedbackTextProps) {
  return (
    <p
      className={`text-center text-3xl font-extrabold sm:text-4xl ${COLOR[level]} no-select`}
    >
      {message}
    </p>
  );
}
