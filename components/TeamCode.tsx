'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

/** Enter (or forget) the team code on this browser. */
export default function TeamCode({ unlocked }: { unlocked: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function send(method: 'POST' | 'DELETE') {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/team', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: method === 'POST' ? JSON.stringify({ code }) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error ?? 'Could not check the code.');
      setCode('');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not check the code.');
    } finally {
      setBusy(false);
    }
  }

  if (unlocked) {
    return (
      <div className="row" style={{ gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <span>✓ This browser can create events and send emails.</span>
        <button type="button" className="ghost" disabled={busy} onClick={() => send('DELETE')}>Lock this browser</button>
      </div>
    );
  }
  return (
    <form
      className="row"
      style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}
      onSubmit={(e) => { e.preventDefault(); if (code.trim()) send('POST'); }}
    >
      <input
        type="password"
        autoComplete="off"
        placeholder="Team code"
        aria-label="Team code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        style={{ maxWidth: 220 }}
      />
      <button type="submit" disabled={busy || !code.trim()}>{busy ? 'Checking…' : 'Unlock'}</button>
      {error && <span role="alert" className="error-text">{error}</span>}
    </form>
  );
}
