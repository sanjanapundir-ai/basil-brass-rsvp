import type { Metadata } from 'next';
import AgentChat from '@/components/AgentChat';
import { aiEnabled, AI_MODEL } from '@/lib/ai';

export const metadata: Metadata = { title: 'Assistant' };

export default function AssistantPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Claude · {AI_MODEL}</span>
          <h1>Assistant</h1>
          <p className="lead">Ask anything about your events. It looks up live numbers, explains the forecast, and drafts personal messages that only go out when you approve them.</p>
        </div>
      </div>
      <div className="split-3">
        <section className="card"><AgentChat enabled={aiEnabled()} tall /></section>
        <aside className="card quiet">
          <h3 style={{ marginBottom: 10 }}>What it can do</h3>
          <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--ink-2)', lineHeight: 1.8 }}>
            <li>Summarise any event or all of them</li>
            <li>Find silent VIPs, unclear replies, guests out of reminders</li>
            <li>Explain the headcount forecast and its range</li>
            <li>Total up dietary needs for the caterer</li>
            <li>Draft personal nudges for your approval</li>
          </ul>
          <hr className="rule" />
          <h3 style={{ marginBottom: 10 }}>What it can’t do</h3>
          <p className="muted" style={{ margin: 0 }}>Send anything or change a reply on its own. Every message waits for your approval, and each approval is in the audit log.</p>
        </aside>
      </div>
    </>
  );
}
