'use client';

import { useState } from 'react';
import { IconEvents } from './Icons';

const DIETS = ['vegetarian', 'vegan', 'jain', 'halal', 'gluten-free', 'dairy-free', 'nut allergy', 'egg-free', 'shellfish allergy'];

interface Props {
  action: string;
  calendarUrl?: string;
  googleUrl?: string;
  firstName: string;
  closed: boolean;
  current: { status: string; plusOnes: number; diet: string[]; dietNote?: string; answered: boolean };
}

export default function RsvpForm({ action, calendarUrl, googleUrl, firstName, closed, current }: Props) {
  const [attending, setAttending] = useState<boolean | null>(current.answered ? current.status !== 'DECLINED' : null);
  const [plus, setPlus] = useState(current.plusOnes);
  const [diet, setDiet] = useState<string[]>(current.diet);
  const [note, setNote] = useState(current.dietNote ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<null | { attending: boolean; waitlisted: boolean }>(null);

  if (done) {
    return (
      <div className="thanks" role="status">
        <svg className="seal" viewBox="0 0 96 96" aria-hidden="true">
          <circle cx="48" cy="48" r="44" fill="var(--basil)" />
          <circle cx="48" cy="48" r="38" fill="none" stroke="var(--brass)" strokeDasharray="3 4" />
          {done.attending
            ? <path d="M30 49l12 12 24-26" fill="none" stroke="#f3e8d3" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            : <path d="M48 30v22M48 64h.01" stroke="#f3e8d3" strokeWidth="5" strokeLinecap="round" />}
        </svg>
        <h2 style={{ fontSize: '1.9rem', fontWeight: 500 }}>{done.attending ? `Wonderful, ${firstName}.` : `Thank you, ${firstName}.`}</h2>
        <p className="muted" style={{ maxWidth: 380, margin: '10px auto 20px' }}>
          {done.waitlisted
            ? 'You’re on the waitlist. We’ll write the moment a place opens up.'
            : done.attending
              ? `We’ve saved your place${plus ? ` for ${plus + 1}` : ''}. You can change your answer any time before replies close.`
              : 'We’ll miss you. If your plans change, open this link again.'}
        </p>
        {done.attending && (calendarUrl || googleUrl) && (
          <div className="head-actions" style={{ justifyContent: 'center' }}>
            {calendarUrl && <a className="btn" href={calendarUrl}><IconEvents /> Add to calendar</a>}
            {googleUrl && <a className="btn secondary" href={googleUrl} target="_blank" rel="noreferrer">Google Calendar</a>}
          </div>
        )}
        <button type="button" className="ghost" style={{ marginTop: 16 }} onClick={() => setDone(null)}>Change my answer</button>
      </div>
    );
  }

  return (
    <form onSubmit={async (e) => {
      e.preventDefault();
      if (attending === null) { setError('Please choose an answer.'); return; }
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(action, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ attending, plusOnes: attending ? plus : 0, diet: attending ? diet : [], dietNote: attending ? note : '' }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error ?? 'Something went wrong. Please try again.');
        setDone({ attending, waitlisted: data.status === 'WAITLISTED' });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong.');
      } finally {
        setBusy(false);
      }
    }}>
      <fieldset style={{ border: 0, padding: 0, margin: '0 0 22px' }}>
        <legend style={{ fontWeight: 650, marginBottom: 12, fontSize: '1.05rem' }}>Will you join us?</legend>
        <div className="choice">
          <label>
            <input type="radio" name="attending" checked={attending === true} onChange={() => setAttending(true)} disabled={closed && current.status !== 'ATTENDING'} />
            <span className="opt">Joyfully accept<small>Yes, I’ll be there</small></span>
          </label>
          <label>
            <input type="radio" name="attending" className="no" checked={attending === false} onChange={() => setAttending(false)} />
            <span className="opt">Regretfully decline<small>I can’t make it</small></span>
          </label>
        </div>
      </fieldset>

      {attending && !closed && (
        <>
          <div className="field" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <label id="plus-label" style={{ fontSize: '1rem', color: 'var(--ink)' }}>Guests with you</label>
              <p className="field-hint" style={{ marginTop: 0 }}>Partner, family or friends, not counting you</p>
            </div>
            <div className="stepper" role="group" aria-labelledby="plus-label">
              <button type="button" onClick={() => setPlus(Math.max(0, plus - 1))} aria-label="One fewer guest">−</button>
              <output aria-live="polite" aria-label={`${plus} guests`}>{plus}</output>
              <button type="button" onClick={() => setPlus(Math.min(10, plus + 1))} aria-label="One more guest">+</button>
            </div>
          </div>
          <fieldset className="field" style={{ border: 0, padding: 0 }}>
            <legend style={{ fontWeight: 600, fontSize: '1rem', marginBottom: 10 }}>Any dietary needs?</legend>
            <div className="chips diet-chips">
              {DIETS.map((d) => (
                <label key={d}>
                  <input type="checkbox" checked={diet.includes(d)} onChange={(e) => setDiet(e.target.checked ? [...diet, d] : diet.filter((x) => x !== d))} />
                  <span className="chip">{d[0].toUpperCase() + d.slice(1)}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="field">
            <label htmlFor="note">Anything the chef should know? <span className="muted">(optional)</span></label>
            <input id="note" type="text" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. no onion or garlic" />
          </div>
        </>
      )}

      {error && <div className="notice err" role="alert">{error}</div>}
      <button type="submit" disabled={busy || attending === null} style={{ width: '100%', padding: '15px 18px', fontSize: '1.05rem' }}>
        {busy ? 'Sending…' : current.answered ? 'Update my answer' : 'Send my answer'}
      </button>
    </form>
  );
}
