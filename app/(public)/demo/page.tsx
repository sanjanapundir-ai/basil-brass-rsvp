import type { Metadata } from 'next';
import PublicFrame from '@/components/PublicFrame';

export const metadata: Metadata = { title: 'Basil & Brass: demo' };

/** Public walkthrough video. Shows only sample data (@example.com guests). */
export default function DemoPage() {
  return (
    <PublicFrame wide>
      <span className="eyebrow">Product tour</span>
      <h1 style={{ margin: '8px 0 12px' }}>See it in 90 seconds</h1>
      <p className="lead">
        Sign-in, the overview, an event and its guests, creating an event, a guest answering on a phone, the caterer pack and dark mode. Recorded on
        sample data; no real guests.
      </p>
      <section className="card" style={{ padding: 10 }}>
        <video src="/demo.mp4" controls autoPlay muted playsInline preload="auto" style={{ width: '100%', borderRadius: 8, display: 'block' }}>
          Your browser can’t play this video. <a href="/demo.mp4">Download it</a>.
        </video>
      </section>
      <p className="subtle">
        Source: <a href="https://github.com/sanjanapundir-ai/basil-brass-rsvp">github.com/sanjanapundir-ai/basil-brass-rsvp</a> ·
        Hosts: <a href="/login">sign in</a>
      </p>
    </PublicFrame>
  );
}
