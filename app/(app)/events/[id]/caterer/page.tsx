import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IconDownload } from '@/components/Icons';
import PrintButton from '@/components/PrintButton';
import { getEvent } from '@/lib/engine';
import { eventInsights } from '@/lib/insights';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Caterer pack' };

/** A print-ready A4 sheet for the caterer. The host forwards it; the app never contacts the caterer. */
export default async function CatererPack(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const ev = await getEvent(decodeURIComponent(params.id));
  if (!ev) notFound();
  const i = eventInsights(ev);
  const parties = ev.guests.filter((g) => g.status === 'ATTENDING').sort((a, b) => Number(b.vip) - Number(a.vip) || a.name.localeCompare(b.name));
  const seats = parties.reduce((n, g) => n + 1 + g.plusOnes, 0);
  const diet = Object.entries(i.diet).sort((a, b) => b[1] - a[1]);
  const notes = parties.filter((g) => g.dietNote);
  const dated = ev.eventDate ? new Date(ev.eventDate).toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) : null;

  return (
    <>
      <div className="page-head no-print">
        <div>
          <nav className="crumbs" aria-label="Breadcrumb"><Link href="/events">Events</Link><span aria-hidden>/</span><Link href={`/events/${encodeURIComponent(ev.id)}`}>{ev.id}</Link><span aria-hidden>/</span><span>Caterer pack</span></nav>
          <h1>Caterer pack</h1>
          <p className="lead">{ev.closed ? 'Final numbers.' : `Provisional: replies are still open. Forecast at close is ${i.forecast.expected} (range ${i.forecast.low}–${i.forecast.high}).`}</p>
        </div>
        <div className="head-actions">
          <a className="btn secondary" href={`/api/events/${encodeURIComponent(ev.id)}/caterer`}><IconDownload /> CSV</a>
          <PrintButton />
        </div>
      </div>

      <article className="print-sheet">
        <span className="eyebrow">Basil &amp; Brass · Catering brief · {ev.id}</span>
        <h1 style={{ margin: '10px 0 4px' }}>{ev.name}</h1>
        <p style={{ textAlign: 'center', color: '#6b746f', margin: 0 }}>{[dated, ev.venue].filter(Boolean).join(' · ') || ' '}</p>
        {!ev.closed && <p style={{ textAlign: 'center', color: '#8a5a00', fontWeight: 600, marginTop: 8 }}>Provisional · replies still open</p>}
        <hr className="rule" />
        <div className="print-total">
          <div><b>{seats}</b>guests confirmed</div>
          <div><b>{parties.length}</b>parties</div>
          <div><b>{diet.reduce((n, [, c]) => n + c, 0)}</b>dietary needs</div>
        </div>
        <hr className="rule" />
        <h2 style={{ textAlign: 'center', fontWeight: 450, marginBottom: 12 }}>Dietary requirements</h2>
        {diet.length ? (
          <table style={{ maxWidth: 420, margin: '0 auto 8px' }}>
            <tbody>{diet.map(([d, n]) => <tr key={d}><td>{d[0].toUpperCase() + d.slice(1)}</td><td className="num"><b>{n}</b></td></tr>)}</tbody>
          </table>
        ) : <p style={{ textAlign: 'center', color: '#6b746f' }}>None stated.</p>}
        {notes.length > 0 && (
          <ul style={{ maxWidth: 520, margin: '12px auto', color: '#48524d' }}>
            {notes.map((g) => <li key={g.id}><b>{g.name}:</b> {g.dietNote}</li>)}
          </ul>
        )}
        <p style={{ textAlign: 'center', fontSize: 12, color: '#6b746f' }}>Counts are one per confirmed guest who named a requirement. Plus-ones were not asked separately.</p>
        <hr className="rule" />
        <h2 style={{ textAlign: 'center', fontWeight: 450, marginBottom: 12 }}>Guest list</h2>
        <table>
          <thead><tr><th>Guest</th><th className="num">Seats</th><th>Dietary</th></tr></thead>
          <tbody>
            {parties.map((g) => (
              <tr key={g.id}>
                <td>{g.name}{g.vip ? ' ★' : ''}</td>
                <td className="num">{1 + g.plusOnes}</td>
                <td>{g.diet.join(', ') || '–'}</td>
              </tr>
            ))}
            <tr><td><b>Total</b></td><td className="num"><b>{seats}</b></td><td /></tr>
          </tbody>
        </table>
        <p style={{ textAlign: 'center', fontSize: 12, color: '#6b746f', marginTop: 24 }}>
          ★ VIP guest · Prepared {new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })} IST
        </p>
      </article>
    </>
  );
}
