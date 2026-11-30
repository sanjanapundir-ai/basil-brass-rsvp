'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

/** Emails the host this event's digest now. */
export default function DigestButton({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  async function send() {
    setState('sending');
    const res = await fetch(`/api/events/${encodeURIComponent(eventId)}/digest`, { method: 'POST' });
    setState(res.ok ? 'sent' : 'error');
    if (res.ok) router.refresh();
  }

  return (
    <button type="button" className="secondary small" onClick={send} disabled={state === 'sending' || state === 'sent'}>
      {state === 'sending' ? 'Sending…' : state === 'sent' ? 'Digest sent ✓' : state === 'error' ? 'Failed, retry' : 'Email digest to host'}
    </button>
  );
}
