'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface Result {
  ok: boolean;
  errors?: string[];
  error?: string;
  warnings?: string[];
  event?: { id: string };
}

export default function UploadForm({ defaultTimeMode }: { defaultTimeMode: 'real' | 'manual' }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch('/api/events', { method: 'POST', body: form });
      const data: Result = await res.json();
      setResult(data);
      if (res.status === 201 && data.event) {
        router.push(`/events/${encodeURIComponent(data.event.id)}`);
        router.refresh();
      }
    } catch {
      setResult({ ok: false, error: 'The upload did not reach the server. Check your connection and try again.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="file">Guest list (.xlsx, Basil &amp; Brass template)</label>
        <input id="file" name="file" type="file" accept=".xlsx" required />
      </div>
      <div className="row">
        <div className="field">
          <label htmlFor="timeMode">Timing</label>
          <select id="timeMode" name="timeMode" defaultValue={defaultTimeMode}>
            <option value="real">Real time (reminders follow the clock)</option>
            <option value="manual">Manual clock (advance time by hand)</option>
          </select>
        </div>
        <div className="field">
          <button type="submit" disabled={busy}>{busy ? 'Checking the roster…' : 'Upload and send invitations'}</button>
        </div>
      </div>

      {result && !result.ok && (
        <div className="notice err">
          {result.error ?? 'The roster was not accepted, so no guests have been contacted.'}
          {result.errors && (
            <ul>
              {result.errors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}
        </div>
      )}
      {result?.ok && result.warnings && result.warnings.length > 0 && (
        <div className="notice ok">{result.warnings.join(' ')}</div>
      )}
    </form>
  );
}
