'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export interface SampleItem {
  file: string;
  kind: 'roster' | 'replies' | 'invalid';
  eventId: string | null;
  title: string;
  description: string;
  expect: string;
}

type Outcome = { state: 'idle' } | { state: 'running' } | { state: 'done'; pass: boolean; text: string; eventId?: string };

async function runRoster(file: string, timeMode: string, expectRejected: boolean): Promise<Outcome> {
  const blob = await (await fetch(`/samples/${file}`)).blob();
  const form = new FormData();
  form.append('file', new File([blob], file));
  form.append('timeMode', timeMode);
  const res = await fetch('/api/events', { method: 'POST', body: form });
  const data = await res.json();
  if (res.status === 201) {
    return {
      state: 'done',
      pass: !expectRejected,
      eventId: data.event.id,
      text: `Accepted: ${data.event.id}, invitations sent to ${data.event.guests} guests.`,
    };
  }
  const errors: string[] = data.errors ?? [data.error ?? 'Rejected.'];
  return {
    state: 'done',
    pass: expectRejected,
    text: `Rejected (${res.status}): ${errors.join(' ')}`,
  };
}

async function runReplies(file: string, eventId: string): Promise<Outcome> {
  const blob = await (await fetch(`/samples/${file}`)).blob();
  const form = new FormData();
  form.append('file', new File([blob], file));
  const res = await fetch(`/api/events/${encodeURIComponent(eventId)}/replies/bulk`, { method: 'POST', body: form });
  const data = await res.json();
  if (!data.ok) return { state: 'done', pass: false, text: data.error };
  return {
    state: 'done',
    pass: true,
    text: `${data.applied} of ${data.total} replies recorded, ${data.failed} failed.`,
  };
}

export default function SampleSheets({
  items,
  events,
}: {
  items: SampleItem[];
  events: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [timeMode, setTimeMode] = useState<'manual' | 'real'>('manual');
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [runningAll, setRunningAll] = useState(false);

  const setOutcome = (file: string, o: Outcome) => setOutcomes((prev) => ({ ...prev, [file]: o }));

  /** Runs one test sheet. Replies go to the event named on the sheet, which must already exist. */
  async function runOne(item: SampleItem) {
    setOutcome(item.file, { state: 'running' });
    try {
      let result: Outcome;
      if (item.kind === 'roster') {
        result = await runRoster(item.file, timeMode, false);
      } else if (item.kind === 'invalid') {
        result = await runRoster(item.file, timeMode, true);
      } else {
        result = await runReplies(item.file, item.eventId ?? '');
      }
      setOutcome(item.file, result);
    } catch {
      setOutcome(item.file, { state: 'done', pass: false, text: 'The request did not reach the server.' });
    }
    router.refresh();
  }

  /** Runs every sheet in order: rosters and invalid files first, then the replies. */
  async function runAll() {
    setRunningAll(true);
    for (const item of items.filter((i) => i.kind !== 'replies')) await runOne(item);
    for (const item of items.filter((i) => i.kind === 'replies')) await runOne(item);
    setRunningAll(false);
  }

  const groups: { key: SampleItem['kind']; label: string; blurb: string }[] = [
    { key: 'roster', label: 'Guest lists that should be accepted', blurb: 'Run these first. Each creates an event.' },
    { key: 'replies', label: 'Replies to upload', blurb: 'Run after the matching guest list. Each sheet is applied to its event.' },
    { key: 'invalid', label: 'Guest lists that must be rejected', blurb: 'Each has one specific problem. The result should be a rejection that names it.' },
  ];

  return (
    <div>
      <div className="row" style={{ alignItems: 'center', marginBottom: 14 }}>
        <div className="field" style={{ flex: '0 0 260px' }}>
          <label htmlFor="testTiming">Timing for test runs</label>
          <select id="testTiming" value={timeMode} onChange={(e) => setTimeMode(e.target.value as 'manual' | 'real')}>
            <option value="manual">Manual clock (deterministic)</option>
            <option value="real">Real time</option>
          </select>
        </div>
        <div className="field" style={{ flex: '0 0 auto' }}>
          <button type="button" onClick={runAll} disabled={runningAll}>
            {runningAll ? 'Running all…' : 'Run the full test pass'}
          </button>
        </div>
      </div>

      {groups.map((g) => {
        const rows = items.filter((i) => i.kind === g.key);
        return (
          <div key={g.key} style={{ marginBottom: 22 }}>
            <h3 style={{ margin: '0 0 4px', fontSize: '1rem', color: 'var(--basil)' }}>{g.label}</h3>
            <p className="subtle" style={{ margin: '0 0 8px' }}>{g.blurb}</p>
            <table>
              <thead>
                <tr>
                  <th>Sheet</th>
                  <th>What it tests</th>
                  <th>Expected</th>
                  <th>Result</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => {
                  const o = outcomes[item.file] ?? { state: 'idle' };
                  return (
                    <tr key={item.file}>
                      <td>
                        <a href={`/samples/${item.file}`} download>{item.file}</a>
                        {item.eventId && <div className="subtle">{item.eventId}</div>}
                      </td>
                      <td>
                        <strong>{item.title}</strong>
                        <div className="subtle">{item.description}</div>
                      </td>
                      <td className="subtle">{item.expect}</td>
                      <td>
                        {o.state === 'idle' && <span className="pill NO_REPLY">not run</span>}
                        {o.state === 'running' && <span className="pill WAITLISTED">running…</span>}
                        {o.state === 'done' && (
                          <>
                            <span className={`pill ${o.pass ? 'ATTENDING' : 'DECLINED'}`}>{o.pass ? 'as expected' : 'unexpected'}</span>
                            <div className="subtle" style={{ marginTop: 4 }}>{o.text}</div>
                            {o.eventId && <a href={`/events/${encodeURIComponent(o.eventId)}`}>Open {o.eventId}</a>}
                          </>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="secondary"
                          disabled={o.state === 'running' || runningAll}
                          onClick={() => runOne(item)}
                        >
                          {item.kind === 'replies' ? 'Upload to event' : 'Run test'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })}
      {events.length === 0 && <p className="subtle">Run a guest list first. Replies need an event to attach to.</p>}
    </div>
  );
}
