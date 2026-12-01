'use client';

import { useState } from 'react';
import { IconEvents } from './Icons';

const DIETS = ['vegetarian', 'vegan', 'jain', 'halal', 'gluten-free', 'dairy-free', 'nut allergy', 'egg-free', 'shellfish allergy'];

/** Translated strings for this page, keyed as in lib/i18n.ts. {name} and {n} are filled in here. */
export type RsvpStrings = Record<string, string>;

interface Props {
  strings: RsvpStrings;
  dietLabels: string[];
  action: string;
  calendarUrl?: string;
  googleUrl?: string;
  firstName: string;
  closed: boolean;
  current: { status: string; plusOnes: number; diet: string[]; dietNote?: string; answered: boolean };
}

export default function RsvpForm({ strings, dietLabels, action, calendarUrl, googleUrl, firstName, closed, current }: Props) {
  const t = (k: string, v: Record<string, string | number> = {}) => (strings[k] ?? k).replace(/\{(\w+)\}/g, (_, x: string) => String(v[x] ?? ''));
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
        <h2 style={{ fontSize: '1.9rem', fontWeight: 500 }}>{done.attending ? t('thanksYes', { name: firstName }) : t('thanksNo', { name: firstName })}</h2>
        <p className="muted" style={{ maxWidth: 380, margin: '10px auto 20px' }}>
          {done.waitlisted
            ? t('waitlist')
            : done.attending
              ? `${t('saved')}${plus ? ` (${t('people', { n: plus + 1 })})` : ''}`
              : t('miss')}
        </p>
        {done.attending && (calendarUrl || googleUrl) && (
          <div className="head-actions" style={{ justifyContent: 'center' }}>
            {calendarUrl && <a className="btn" href={calendarUrl}><IconEvents /> {t('addCal')}</a>}
            {googleUrl && <a className="btn secondary" href={googleUrl} target="_blank" rel="noreferrer">Google Calendar</a>}
          </div>
        )}
        <button type="button" className="ghost" style={{ marginTop: 16 }} onClick={() => setDone(null)}>{t('change')}</button>
      </div>
    );
  }

  return (
    <form onSubmit={async (e) => {
      e.preventDefault();
      if (attending === null) { setError(t('choose')); return; }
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
        <legend style={{ fontWeight: 650, marginBottom: 12, fontSize: '1.05rem' }}>{t('question')}</legend>
        <div className="choice">
          <label>
            <input type="radio" name="attending" checked={attending === true} onChange={() => setAttending(true)} disabled={closed && current.status !== 'ATTENDING'} />
            <span className="opt">{t('accept')}<small>{t('acceptSub')}</small></span>
          </label>
          <label>
            <input type="radio" name="attending" className="no" checked={attending === false} onChange={() => setAttending(false)} />
            <span className="opt">{t('decline')}<small>{t('declineSub')}</small></span>
          </label>
        </div>
      </fieldset>

      {attending && !closed && (
        <>
          <div className="field" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <label id="plus-label" style={{ fontSize: '1rem', color: 'var(--ink)' }}>{t('guests')}</label>
              <p className="field-hint" style={{ marginTop: 0 }}>{t('guestsHint')}</p>
            </div>
            <div className="stepper" role="group" aria-labelledby="plus-label">
              <button type="button" onClick={() => setPlus(Math.max(0, plus - 1))} aria-label="One fewer guest">−</button>
              <output aria-live="polite" aria-label={`${plus} guests`}>{plus}</output>
              <button type="button" onClick={() => setPlus(Math.min(10, plus + 1))} aria-label="One more guest">+</button>
            </div>
          </div>
          <fieldset className="field" style={{ border: 0, padding: 0 }}>
            <legend style={{ fontWeight: 600, fontSize: '1rem', marginBottom: 10 }}>{t('diet')}</legend>
            <div className="chips diet-chips">
              {DIETS.map((d, i) => (
                <label key={d}>
                  <input type="checkbox" checked={diet.includes(d)} onChange={(e) => setDiet(e.target.checked ? [...diet, d] : diet.filter((x) => x !== d))} />
                  <span className="chip">{dietLabels[i] ?? d}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="field">
            <label htmlFor="note">{t('note')} <span className="muted">{t('optional')}</span></label>
            <input id="note" type="text" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. no onion or garlic" />
          </div>
        </>
      )}

      {error && <div className="notice err" role="alert">{error}</div>}
      <button type="submit" disabled={busy || attending === null} style={{ width: '100%', padding: '15px 18px', fontSize: '1.05rem' }}>
        {busy ? t('sending') : current.answered ? t('update') : t('send')}
      </button>
    </form>
  );
}
