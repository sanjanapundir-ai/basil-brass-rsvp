import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Basil & Brass: demo' };

/** Public walkthrough video. Shows only sample data (@example.com guests). */
export default function DemoPage() {
  return (
    <>
      <h1>See it in 50 seconds</h1>
      <p className="lead">
        Host sign-in, the operations dashboard, an event’s guests and outbox, and uploading a guest list. Recorded on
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
    </>
  );
}
