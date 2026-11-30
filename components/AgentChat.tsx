'use client';

import { useEffect, useRef, useState } from 'react';

interface Turn { role: 'user' | 'assistant'; content: string }

const SUGGESTIONS = [
  'What needs my attention today?',
  'Which VIPs haven’t replied yet?',
  'Will we fit everyone in the venue?',
  'Summarise dietary needs for the caterer',
  'Draft a personal nudge for silent guests',
];

/** Renders the assistant's light Markdown: paragraphs, bullet lists, **bold** and `code`. */
function Rich({ text }: { text: string }) {
  const inline = (s: string, key: number) => {
    const parts = s.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <span key={key}>
        {parts.map((p, i) =>
          p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : p.startsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : p,
        )}
      </span>
    );
  };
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
    if (line.trim()) blocks.push(<p key={blocks.length}>{inline(line.replace(/^#+\s*/, ''), 0)}</p>);
  }
  flush();
  return <>{blocks}</>;
}

export default function AgentChat({ enabled }: { enabled: boolean }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [turns, busy]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    const next: Turn[] = [...turns, { role: 'user', content: q }];
    setTurns(next);
    setDraft('');
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(-20) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error ?? `The assistant returned ${res.status}.`);
      setTurns([...next, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setTurns(turns);
      setDraft(q);
    } finally {
      setBusy(false);
    }
  }

  if (!enabled) {
    return (
      <div className="chat off">
        <p><strong>The assistant is off.</strong></p>
        <p className="subtle">
          Add <code>ANTHROPIC_API_KEY</code> in the Vercel project settings and redeploy. It also lets Claude read
          replies the rules can’t decide, before a clarifying email goes out.
        </p>
      </div>
    );
  }

  return (
    <div className="chat">
      <div className="chat-log" ref={logRef} aria-live="polite">
        {turns.length === 0 && (
          <div className="chat-empty">
            <p>Ask about any event: who’s coming, who to chase, seats, dietary needs.</p>
            <div className="chips">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" className="chip" onClick={() => ask(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}
        {turns.map((t, i) => (
          <div key={i} className={`bubble ${t.role}`}>
            {t.role === 'assistant' ? <Rich text={t.content} /> : t.content}
          </div>
        ))}
        {busy && <div className="bubble assistant typing" aria-label="Thinking"><span /><span /><span /></div>}
      </div>
      {error && <div className="notice err" role="alert">{error}</div>}
      <form
        className="chat-input"
        onSubmit={(e) => { e.preventDefault(); ask(draft); }}
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask about your events…"
          aria-label="Question for the assistant"
          disabled={busy}
          maxLength={4000}
        />
        <button type="submit" disabled={busy || !draft.trim()}>Ask</button>
      </form>
      <p className="subtle" style={{ margin: '8px 2px 0' }}>Read-only: it can look things up and draft messages, never send or change anything.</p>
    </div>
  );
}
