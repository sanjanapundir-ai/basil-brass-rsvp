'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface Summary {
  ok: boolean;
  error?: string;
  total?: number;
  applied?: number;
  failed?: number;
  results?: { row: number; guest: string; ok: boolean; error?: string }[];
}

/**
 * Uploads a replies sheet (.xlsx or .csv) to an event.
 * With `fixedEventId` the event is chosen for you (used on the event page);
 * otherwise the dashboard shows a picker.
 */
export default function ReplyUpload({
  events,
  fixedEventId,
}: {
  events: { id: string; name: string }[];
  fixedEventId?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [eventId, setEventId] = useState(fixedEventId ?? events[0]?.id ?? '');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const target = fixedEventId ?? eventId;
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setSummary(null);
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(target)}/replies/bulk`, { method: 'POST', body: form });
      const data: Summary = await res.json();
      setSummary(data);
      if (data.ok) router.refresh();
    } catch {
      setSummary({ ok: false, error: 'The upload did not reach the server. Try again.' });
    } finally {
      setBusy(false);
    }
  }

  if (!fixedEventId && events.length === 0) {
    return <p className="subtle">Upload a guest list first. Replies can only be recorded for an event that exists.</p>;
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="row">
        {!fixedEventId && (
          <div className="field">
            <label htmlFor="replyEvent">Event</label>
            <select id="replyEvent" value={eventId} onChange={(e) => setEventId(e.target.value)}>
              {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.id}: {ev.name}</option>)}
            </select>
          </div>
        )}
        <div className="field" style={{ flex: '2 1 320px' }}>
          <label htmlFor="replyFile">Replies sheet (.xlsx or .csv: guest_id, reply)</label>
          <input id="replyFile" name="file" type="file" accept=".xlsx,.csv" required />
        </div>
        <div className="field">
          <button type="submit" disabled={busy}>{busy ? 'Recording…' : 'Upload replies'}</button>
        </div>
      </div>

      {summary && !summary.ok && <div className="notice err">{summary.error}</div>}
      {summary?.ok && (
        <div className={`notice ${summary.failed ? 'err' : 'ok'}`}>
          {summary.applied} of {summary.total} replies recorded. {summary.failed} failed.
          {summary.failed ? (
            <ul>
              {summary.results!.filter((r) => !r.ok).map((r) => (
                <li key={r.row}>Row {r.row} ({r.guest || 'no guest'}): {r.error}</li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </form>
  );
}
