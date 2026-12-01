'use client';

import { IconSpark } from './Icons';

/** Opens the assistant drawer with a question already asked. */
export default function AskButton({ prompt, label = 'Ask', className = 'secondary small' }: { prompt: string; label?: string; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new CustomEvent('bb-ask', { detail: { prompt } }))}>
      <IconSpark /> {label}
    </button>
  );
}
