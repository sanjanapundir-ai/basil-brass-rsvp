'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

/** Host's reply simulator: records a reply as if it arrived by email. */
export function ReplyForm({ eventId, guests }: { eventId: string; guests: { id: string; name: string }[] }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    const res = await fetch(`/api/events/${encodeURIComponent(eventId)}/replies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ guest: form.get('guest'), text: form.get('text') }),
    });
    const data = await res.json();
    setMessage({ ok: data.ok, text: data.ok ? 'Reply recorded.' : data.error });
    setBusy(false);
    if (data.ok) {
      (e.target as HTMLFormElement).text.value = '';
      router.refresh();
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="row">
        <div className="field">
          <label htmlFor="guest">Guest</label>
          <select id="guest" name="guest" required defaultValue="">
            <option value="" disabled>Choose a guest</option>
            {guests.map((g) => <option key={g.id} value={g.id}>{g.id}: {g.name}</option>)}
          </select>
        </div>
        <div className="field" style={{ flex: '2 1 360px' }}>
          <label htmlFor="text">Reply, in their words</label>
          <input id="text" name="text" type="text" placeholder='e.g. "Yes, bringing my wife, we are vegetarian"' />
        </div>
        <div className="field">
          <button type="submit" disabled={busy}>Record reply</button>
        </div>
      </div>
      {message && <div className={`notice ${message.ok ? 'ok' : 'err'}`}>{message.text}</div>}
    </form>
  );
}

/** Manual-time events only: moves the event clock forward. */
export function AdvanceForm({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function advance(minutes: number) {
    setBusy(true);
    const res = await fetch(`/api/events/${encodeURIComponent(eventId)}/advance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ minutes }),
    });
    const data = await res.json();
    setMessage(data.ok ? `Clock advanced ${minutes} minutes.${data.closed ? ' The window has closed.' : ''}` : data.error);
    setBusy(false);
    router.refresh();
  }

  return (
    <div>
      <div className="row" style={{ alignItems: 'center' }}>
        {[15, 30, 60].map((m) => (
          <button key={m} type="button" className="secondary" disabled={busy} onClick={() => advance(m)}>
            +{m} min
          </button>
        ))}
      </div>
      {message && <div className="notice ok">{message}</div>}
    </div>
  );
}

/** Refreshes a real-time event page so reminders and replies appear without a manual reload. */
export function AutoRefresh({ seconds = 20 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  return null;
}
