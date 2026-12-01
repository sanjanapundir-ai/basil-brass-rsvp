'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { IconEdit, IconLink, IconPlus, IconSearch, IconX } from './Icons';
import { toast } from './Shell';

export const DIETS = ['vegetarian', 'vegan', 'jain', 'halal', 'gluten-free', 'dairy-free', 'nut allergy', 'egg-free', 'shellfish allergy'];

export interface BoardGuest {
  id: string;
  name: string;
  email: string;
  phone?: string;
  vip: boolean;
  status: 'NO_REPLY' | 'ATTENDING' | 'DECLINED' | 'WAITLISTED';
  plusOnes: number;
  diet: string[];
  dietNote?: string;
  reminders: number;
  optedOut: boolean;
  finalNotAttending: boolean;
  readByAi?: boolean;
  replyVia?: string;
  lastReply: string | null;
  lastReplyText?: string;
  repliedAtLabel?: string;
  rsvpUrl: string;
}
export interface BoardMessage { guestId?: string; to: string; subject: string; body: string; at: string; channel: string; delivered: string }

const STATUS_LABEL: Record<BoardGuest['status'], string> = { ATTENDING: 'Attending', WAITLISTED: 'Waitlisted', DECLINED: 'Declined', NO_REPLY: 'No reply' };
const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'ATTENDING', label: 'Attending' },
  { key: 'NO_REPLY', label: 'Waiting' },
  { key: 'DECLINED', label: 'Declined' },
  { key: 'WAITLISTED', label: 'Waitlisted' },
  { key: 'vip', label: 'VIPs' },
] as const;

async function send(url: string, method: string, body: unknown) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error ?? `Request failed (${res.status}).`);
  return data;
}

export default function GuestBoard({ eventId, closed, guests, messages, initialFilter, initialQuery }: { eventId: string; closed: boolean; guests: BoardGuest[]; messages: BoardMessage[]; initialFilter?: string; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery ?? '');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>(FILTERS.find((f) => f.key === initialFilter)?.key ?? 'all');
  const [sort, setSort] = useState<'id' | 'name' | 'status' | 'party'>('id');
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: guests.length, vip: guests.filter((g) => g.vip).length };
    for (const g of guests) c[g.status] = (c[g.status] ?? 0) + 1;
    return c;
  }, [guests]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const order = { ATTENDING: 0, WAITLISTED: 1, NO_REPLY: 2, DECLINED: 3 };
    return guests
      .filter((g) => (filter === 'all' ? true : filter === 'vip' ? g.vip : g.status === filter))
      .filter((g) => !q || [g.id, g.name, g.email, g.lastReplyText ?? '', g.diet.join(' ')].some((v) => v.toLowerCase().includes(q)))
      .sort((a, b) =>
        sort === 'name' ? a.name.localeCompare(b.name)
        : sort === 'status' ? order[a.status] - order[b.status] || a.id.localeCompare(b.id)
        : sort === 'party' ? (b.status === 'ATTENDING' ? 1 + b.plusOnes : 0) - (a.status === 'ATTENDING' ? 1 + a.plusOnes : 0)
        : a.id.localeCompare(b.id, undefined, { numeric: true }));
  }, [guests, query, filter, sort]);

  // Lists of any size: render 200 rows at a time, more on request. Search and filters cover every guest.
  const [limit, setLimit] = useState(200);
  useEffect(() => setLimit(200), [query, filter, sort]);
  const shown = rows.length > limit ? rows.slice(0, limit) : rows;

  const open = guests.find((g) => g.id === openId);

  return (
    <section className="card flush">
      <div className="toolbar">
        <div className="search">
          <IconSearch />
          <input type="search" placeholder="Search name, email, reply, diet…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search guests" />
        </div>
        <div className="chips" role="group" aria-label="Filter guests">
          {FILTERS.filter((f) => f.key === 'all' || counts[f.key]).map((f) => (
            <button key={f.key} type="button" className="chip" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label} <span className="n">{counts[f.key] ?? 0}</span>
            </button>
          ))}
        </div>
        <span className="topbar-spacer" />
        <label className="sr-only" htmlFor="sort">Sort by</label>
        <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} style={{ width: 'auto' }}>
          <option value="id">Sort: Guest ID</option>
          <option value="name">Sort: Name</option>
          <option value="status">Sort: Status</option>
          <option value="party">Sort: Party size</option>
        </select>
        {!closed && <button type="button" className="small" onClick={() => setAdding(true)}><IconPlus /> Add guest</button>}
      </div>
      <div className="table-wrap" style={{ maxHeight: 620, overflowY: 'auto' }}>
        <table>
          <caption className="sr-only">Guests, {rows.length} shown. Select a guest to see details.</caption>
          <thead>
            <tr><th>Guest</th><th>Status</th><th className="num">Seats</th><th>Diet</th><th>Latest reply</th></tr>
          </thead>
          <tbody>
            {shown.map((g) => (
              <tr key={g.id} className="clickable" onClick={() => setOpenId(g.id)}>
                <td>
                  <button type="button" className="ghost" style={{ padding: 0, background: 'none', textAlign: 'left', display: 'block' }} onClick={(e) => { e.stopPropagation(); setOpenId(g.id); }}>
                    <span className="cell-main">{g.name}</span>{' '}
                    {g.vip && <span className="pill vip">VIP</span>}
                  </button>
                  <div className="cell-sub">{g.id} · {g.email}</div>
                </td>
                <td>
                  <span className={`pill ${g.status}`}>{STATUS_LABEL[g.status]}</span>
                  {g.readByAi && <span className="pill ai plain" style={{ marginLeft: 6 }} title="Claude read this reply">AI</span>}
                  {g.optedOut && <div className="cell-sub">Opted out</div>}
                  {!g.optedOut && g.finalNotAttending && <div className="cell-sub">Unclear twice</div>}
                  {g.status === 'NO_REPLY' && g.reminders > 0 && <div className="cell-sub">{g.reminders} reminder{g.reminders > 1 ? 's' : ''} sent</div>}
                </td>
                <td className="num">{g.status === 'ATTENDING' ? 1 + g.plusOnes : '–'}</td>
                <td>{g.diet.length ? g.diet.join(', ') : <span className="muted">–</span>}</td>
                <td style={{ maxWidth: 280 }}>
                  <div className="cell-sub" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.lastReplyText ?? '–'}</div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={5} className="muted" style={{ textAlign: 'center', padding: 40 }}>No guests match. Try another filter.</td></tr>
            )}
          </tbody>
        </table>
        {rows.length > shown.length && (
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', alignItems: 'center', padding: 14 }}>
            <span className="muted">Showing {shown.length.toLocaleString('en-IN')} of {rows.length.toLocaleString('en-IN')}</span>
            <button type="button" className="secondary small" onClick={() => setLimit((n) => n + 500)}>Show 500 more</button>
            <button type="button" className="ghost small" onClick={() => setLimit(rows.length)}>Show all</button>
          </div>
        )}
      </div>

      {open && <GuestDrawer eventId={eventId} closed={closed} guest={open} messages={messages.filter((m) => m.guestId === open.id || m.to === open.email || m.to === open.phone)} onClose={() => setOpenId(null)} />}
      {adding && <AddGuestDrawer eventId={eventId} onClose={() => setAdding(false)} />}
    </section>
  );
}

function GuestDrawer({ eventId, closed, guest: g, messages, onClose }: { eventId: string; closed: boolean; guest: BoardGuest; messages: BoardMessage[]; onClose: () => void }) {
  const router = useRouter();
  const [mode, setMode] = useState<'view' | 'answer' | 'edit'>('view');
  const [busy, setBusy] = useState(false);
  const [attending, setAttending] = useState(g.status !== 'DECLINED');
  const [plus, setPlus] = useState(g.plusOnes);
  const [diet, setDiet] = useState<string[]>(g.diet);
  const base = `/api/events/${encodeURIComponent(eventId)}/guests/${encodeURIComponent(g.id)}`;

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try {
      await fn();
      toast(ok);
      setMode('view');
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Something went wrong.', 'err');
    } finally {
      setBusy(false);
    }
  }

  const canCancel = closed && g.status === 'ATTENDING';

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="guest-title">
        <div className="drawer-head">
          <div>
            <span className="eyebrow">{g.id}{g.vip ? ' · VIP' : ''}</span>
            <h2 id="guest-title" style={{ marginTop: 4 }}>{g.name}</h2>
            <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              <span className={`pill ${g.status}`}>{STATUS_LABEL[g.status]}</span>
              {g.status === 'ATTENDING' && <span className="pill plain">{1 + g.plusOnes} seat{g.plusOnes ? 's' : ''}</span>}
              {g.readByAi && <span className="pill ai">Read by AI</span>}
              {g.replyVia && <span className="pill info plain">via {g.replyVia}</span>}
            </div>
          </div>
          <button type="button" className="ghost icon" onClick={onClose} aria-label="Close"><IconX /></button>
        </div>

        <div className="drawer-body">
          {mode === 'view' && (
            <div className="stack">
              <dl className="kv">
                <dt>Email</dt><dd>{g.email}</dd>
                <dt>Phone</dt><dd>{g.phone ?? <span className="muted">not given</span>}</dd>
                <dt>Diet</dt><dd>{g.diet.length ? g.diet.join(', ') : <span className="muted">none stated</span>}{g.dietNote ? ` · “${g.dietNote}”` : ''}</dd>
                <dt>Reminders</dt><dd>{g.reminders} of 2</dd>
                {g.repliedAtLabel && <><dt>Answered</dt><dd>{g.repliedAtLabel}</dd></>}
              </dl>
              <div>
                <label>Personal RSVP link</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input type="text" readOnly value={g.rsvpUrl} onFocus={(e) => e.currentTarget.select()} aria-label="RSVP link" />
                  <button type="button" className="secondary" onClick={() => { navigator.clipboard?.writeText(g.rsvpUrl); toast('Link copied'); }}><IconLink /> Copy</button>
                </div>
                <p className="field-hint">Share it on WhatsApp or SMS. Only {g.name.split(' ')[0]} can answer with it.</p>
              </div>
              <div>
                <h3 style={{ marginBottom: 12 }}>Conversation</h3>
                <div className="thread">
                  {messages.length === 0 && <p className="muted">No messages yet.</p>}
                  {messages.map((m, i) => (
                    <div key={i} className="msg out">
                      <span className="meta">{m.channel === 'whatsapp' ? 'WhatsApp' : 'Email'} · {m.at} · {m.delivered}</span>
                      <span className="subj">{m.subject}</span>
                      {m.body.length > 360 ? `${m.body.slice(0, 360)}…` : m.body}
                    </div>
                  ))}
                  {g.lastReplyText && (
                    <div className="msg in">
                      <span className="meta">{g.name.split(' ')[0]} replied{g.repliedAtLabel ? ` · ${g.repliedAtLabel}` : ''}</span>
                      {g.lastReplyText}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {mode === 'answer' && (
            <form onSubmit={(e) => { e.preventDefault(); void run(() => send(`${base}/answer`, 'POST', { attending, plusOnes: attending ? plus : 0, diet: attending ? diet : [] }), attending ? 'Marked as attending' : 'Marked as not attending'); }}>
              <p className="muted">Record an answer you got by phone, WhatsApp or in person.</p>
              <fieldset style={{ border: 0, padding: 0, margin: '0 0 20px' }}>
                <legend className="sr-only">Attending?</legend>
                <div className="choice">
                  <label><input type="radio" name="att" checked={attending} onChange={() => setAttending(true)} disabled={closed && g.status !== 'ATTENDING'} /><span className="opt">Attending</span></label>
                  <label><input type="radio" name="att" className="no" checked={!attending} onChange={() => setAttending(false)} /><span className="opt">Not attending</span></label>
                </div>
              </fieldset>
              {attending && !closed && (
                <>
                  <div className="field">
                    <label id="plus-label">Bringing</label>
                    <div className="stepper" role="group" aria-labelledby="plus-label">
                      <button type="button" onClick={() => setPlus(Math.max(0, plus - 1))} aria-label="One fewer">−</button>
                      <output aria-live="polite">{plus}</output>
                      <button type="button" onClick={() => setPlus(Math.min(10, plus + 1))} aria-label="One more">+</button>
                    </div>
                    <p className="field-hint">extra guests besides {g.name.split(' ')[0]}</p>
                  </div>
                  <div className="field">
                    <label>Dietary needs</label>
                    <div className="chips diet-chips">
                      {DIETS.map((d) => (
                        <label key={d}>
                          <input type="checkbox" checked={diet.includes(d)} onChange={(e) => setDiet(e.target.checked ? [...diet, d] : diet.filter((x) => x !== d))} />
                          <span className="chip">{d[0].toUpperCase() + d.slice(1)}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </>
              )}
              {closed && <div className="notice info">The window has closed. You can still cancel a confirmed guest; their seats go to the waitlist.</div>}
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" disabled={busy}>Save answer</button>
                <button type="button" className="secondary" onClick={() => setMode('view')}>Cancel</button>
              </div>
            </form>
          )}

          {mode === 'edit' && (
            <form onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void run(() => send(base, 'PATCH', { name: f.get('name'), email: f.get('email'), phone: f.get('phone'), vip: f.get('vip') === 'on' }), 'Guest updated');
            }}>
              <div className="field"><label htmlFor="g-name">Name</label><input id="g-name" name="name" type="text" defaultValue={g.name} required /></div>
              <div className="field"><label htmlFor="g-email">Email</label><input id="g-email" name="email" type="email" defaultValue={g.email} required /></div>
              <div className="field"><label htmlFor="g-phone">Phone (for WhatsApp)</label><input id="g-phone" name="phone" type="tel" defaultValue={g.phone ?? ''} placeholder="98765 43210" /></div>
              <div className="field"><label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input name="vip" type="checkbox" defaultChecked={g.vip} /> VIP (seated first, escalated if silent)</label></div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" disabled={busy}>Save changes</button>
                <button type="button" className="secondary" onClick={() => setMode('view')}>Cancel</button>
              </div>
            </form>
          )}
        </div>

        {mode === 'view' && (
          <div className="drawer-foot">
            <button type="button" className="secondary" onClick={() => setMode('edit')}><IconEdit /> Edit details</button>
            {(!closed || canCancel) && (
              <button type="button" onClick={() => { setAttending(canCancel ? false : g.status !== 'DECLINED'); setMode('answer'); }}>
                {canCancel ? 'Cancel attendance' : 'Record answer'}
              </button>
            )}
          </div>
        )}
      </aside>
    </>
  );
}

function AddGuestDrawer({ eventId, onClose }: { eventId: string; onClose: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="add-title">
        <div className="drawer-head">
          <div><span className="eyebrow">Late addition</span><h2 id="add-title" style={{ marginTop: 4 }}>Add a guest</h2></div>
          <button type="button" className="ghost icon" onClick={onClose} aria-label="Close"><IconX /></button>
        </div>
        <form className="drawer-body" onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setBusy(true);
          setError(null);
          try {
            const data = await send(`/api/events/${encodeURIComponent(eventId)}/guests`, 'POST', {
              name: f.get('name'), email: f.get('email'), phone: f.get('phone'), vip: f.get('vip') === 'on',
            });
            toast(`${data.guestId} added and invited`);
            router.refresh();
            onClose();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not add the guest.');
          } finally {
            setBusy(false);
          }
        }}>
          <p className="muted">They get the invitation with their RSVP link straight away.</p>
          {error && <div className="notice err" role="alert">{error}</div>}
          <div className="field"><label htmlFor="a-name">Name</label><input id="a-name" name="name" type="text" required autoFocus /></div>
          <div className="field"><label htmlFor="a-email">Email</label><input id="a-email" name="email" type="email" required /></div>
          <div className="field"><label htmlFor="a-phone">Phone (optional, for WhatsApp)</label><input id="a-phone" name="phone" type="tel" placeholder="98765 43210" /></div>
          <div className="field"><label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input name="vip" type="checkbox" /> VIP</label></div>
          <button type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add and invite'}</button>
        </form>
      </aside>
    </>
  );
}
