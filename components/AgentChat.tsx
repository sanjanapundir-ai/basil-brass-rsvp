'use client';

import { useEffect, useRef, useState, type JSX } from 'react';
import { IconSend, IconX } from './Icons';

interface MessageItem { guestId: string; name: string; to: string; subject: string; body: string }
interface Proposal { id: string; eventId: string; items: MessageItem[]; status?: 'pending' | 'approved' | 'discarded'; result?: string }
interface Turn { role: 'user' | 'assistant'; content: string; proposals?: Proposal[] }

const SUGGESTIONS = [
  'What needs my attention today?',
  'Which VIPs haven’t replied yet?',
  'Will everyone fit in the venue?',
  'Summarise dietary needs for the caterer',
  'Draft personal nudges for silent VIPs',
];

/** Renders the assistant's light Markdown: paragraphs, bullet lists, **bold** and `code`. */
function Rich({ text }: { text: string }) {
  const inline = (s: string, key: number) => (
    <span key={key}>
      {s.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) =>
        p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : p.startsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : p,
      )}
    </span>
  );
  const blocks: JSX.Element[] = [];
  let bullets: string[] = [];
  const flush = () => {
    if (bullets.length) blocks.push(<ul key={blocks.length}>{bullets.map((b, i) => <li key={i}>{inline(b, i)}</li>)}</ul>);
    bullets = [];
  };
  for (const line of text.split('\n')) {
    const m = line.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)$/);
    if (m) { bullets.push(m[1]); continue; }
    flush();
    if (line.trim() && !/^\|?\s*-{3,}/.test(line)) blocks.push(<p key={blocks.length}>{inline(line.replace(/^#+\s*/, ''), 0)}</p>);
  }
  flush();
  return <>{blocks}</>;
}

function ProposalCard({ p, onDecide }: { p: Proposal; onDecide: (id: string, d: 'approve' | 'discard') => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="proposal" role="group" aria-label="Messages waiting for your approval">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
        <strong>{p.items.length} message{p.items.length === 1 ? '' : 's'} ready to send · {p.eventId}</strong>
        <span className="badge brass">Needs your approval</span>
      </div>
      {p.items.map((m) => (
        <details key={m.guestId} className="proposal-item">
          <summary>{m.name} ({m.guestId}) · {m.subject}</summary>
          <pre>{m.body}</pre>
        </details>
      ))}
      {p.status && p.status !== 'pending' ? (
        <div className={`notice ${p.status === 'approved' ? 'ok' : 'info'}`} style={{ margin: 0 }}>{p.result}</div>
      ) : (
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" disabled={busy} onClick={async () => { setBusy(true); await onDecide(p.id, 'approve'); setBusy(false); }}>
            <IconSend /> Approve and send
          </button>
          <button type="button" className="secondary" disabled={busy} onClick={async () => { setBusy(true); await onDecide(p.id, 'discard'); setBusy(false); }}>
            <IconX /> Discard
          </button>
        </div>
      )}
    </div>
  );
}

export default function AgentChat({ enabled, initialPrompt, tall = false }: { enabled: boolean; initialPrompt?: string; tall?: boolean }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const asked = useRef(false);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [turns, busy]);

  async function ask(question: string, history = turns) {
    const q = question.trim();
    if (!q || busy) return;
    const next: Turn[] = [...history, { role: 'user', content: q }];
    setTurns(next);
    setDraft('');
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(-20).map(({ role, content }) => ({ role, content })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error ?? `The assistant returned ${res.status}.`);
      setTurns([...next, { role: 'assistant', content: data.reply, proposals: data.proposals }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setTurns(history);
      setDraft(q);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (enabled && initialPrompt && !asked.current) {
      asked.current = true;
      void ask(initialPrompt, []);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, initialPrompt]);

  async function decide(id: string, decision: 'approve' | 'discard') {
    const res = await fetch(`/api/proposals/${encodeURIComponent(id)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision }),
    });
    const data = await res.json().catch(() => ({}));
    const result = !res.ok || !data.ok
      ? data.error ?? 'Could not update this proposal.'
      : decision === 'approve'
        ? `Sent to ${data.sent.length} guest${data.sent.length === 1 ? '' : 's'}${data.skipped.length ? `; skipped ${data.skipped.join(', ')} (declined or opted out)` : ''}.`
        : 'Discarded. Nothing was sent.';
    setTurns((ts) => ts.map((t) => ({
      ...t,
      proposals: t.proposals?.map((p) => (p.id === id ? { ...p, status: res.ok && data.ok ? (decision === 'approve' ? 'approved' : 'discarded') : p.status, result } : p)),
    })));
  }

  if (!enabled) {
    return (
      <div className="chat off">
        <p><strong>The assistant is switched off.</strong></p>
        <p className="muted">
          Add <code>GEMINI_API_KEY</code> (or <code>ANTHROPIC_API_KEY</code>) in the Vercel project settings and redeploy. It also lets the AI read replies the
          rules can’t decide, before a clarifying email goes out.
        </p>
      </div>
    );
  }

  return (
    <div className={`chat ${tall ? 'tall' : ''}`}>
      <div className="chat-log" ref={logRef} aria-live="polite">
        {turns.length === 0 && !busy && (
          <div className="chat-empty">
            <p>Ask about any event: who’s coming, who to chase, seats, dietary needs. It can draft messages for your approval.</p>
            <div className="chips">
              {SUGGESTIONS.map((s) => <button key={s} type="button" className="chip" onClick={() => ask(s)}>{s}</button>)}
            </div>
          </div>
        )}
        {turns.map((t, i) => (
          <div key={i} style={{ display: 'contents' }}>
            <div className={`bubble ${t.role}`}>{t.role === 'assistant' ? <Rich text={t.content} /> : t.content}</div>
            {t.proposals?.map((p) => <ProposalCard key={p.id} p={p} onDecide={decide} />)}
          </div>
        ))}
        {busy && <div className="bubble assistant typing" aria-label="Thinking"><span /><span /><span /></div>}
      </div>
      {error && <div className="notice err" role="alert">{error}</div>}
      <form className="chat-input" onSubmit={(e) => { e.preventDefault(); ask(draft); }}>
        <input type="text" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask about your events…" aria-label="Question for the assistant" disabled={busy} maxLength={4000} />
        <button type="submit" disabled={busy || !draft.trim()} aria-label="Send"><IconSend /></button>
      </form>
      <p className="subtle" style={{ margin: '8px 2px 0' }}>The assistant can look things up and draft messages. Nothing is sent until you approve it.</p>
    </div>
  );
}
