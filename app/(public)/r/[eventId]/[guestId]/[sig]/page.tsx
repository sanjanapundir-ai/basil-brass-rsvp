import type { Metadata } from 'next';
import PublicFrame from '@/components/PublicFrame';
import RsvpForm from '@/components/RsvpForm';
import { getEvent, nowFor } from '@/lib/engine';
import { verifyRsvp } from '@/lib/rsvp-link';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Your invitation', robots: { index: false, follow: false } };

type Params = { params: { eventId: string; guestId: string; sig: string } };

export default async function RsvpPage({ params }: Params) {
  const eventId = decodeURIComponent(params.eventId);
  const guestId = decodeURIComponent(params.guestId);
  const valid = verifyRsvp(eventId, guestId, params.sig);
  const ev = valid ? await getEvent(eventId) : undefined;
  const g = ev?.guests.find((x) => x.id === guestId);

  if (!ev || !g) {
    return (
      <PublicFrame>
        <div className="invite" style={{ padding: 40, textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.8rem' }}>This link isn’t working</h1>
          <p className="muted" style={{ marginTop: 12 }}>It may have been mistyped, or the event has been removed. Please reply to your invitation email instead.</p>
        </div>
      </PublicFrame>
    );
  }

  const first = g.name.split(/\s+/)[0];
  const base = `/api/rsvp/${encodeURIComponent(eventId)}/${encodeURIComponent(guestId)}/${params.sig}`;
  const dateText = ev.eventDate ? new Date(ev.eventDate).toLocaleString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : null;
  const closeText = ev.timeMode === 'real' ? new Date(ev.closeAt).toLocaleString('en-IN', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : `${Math.max(0, Math.round((ev.closeAt - nowFor(ev)) / 60000))} minutes`;
  const answered = g.lastReply !== null && g.lastReply !== 'UNCLEAR';
  const google = ev.eventDate
    ? `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(ev.name)}&dates=${new Date(ev.eventDate).toISOString().replace(/[-:]|\.\d{3}/g, '')}/${new Date(new Date(ev.eventDate).getTime() + 3 * 3600_000).toISOString().replace(/[-:]|\.\d{3}/g, '')}${ev.venue ? `&location=${encodeURIComponent(ev.venue)}` : ''}`
    : undefined;

  return (
    <PublicFrame>
      <article className="invite">
        <div className="invite-frame" aria-hidden />
        <header className="invite-top">
          <span className="eyebrow">You’re invited</span>
          <h1>{ev.name}</h1>
          {dateText && <div className="when">{dateText}</div>}
          {ev.venue && <div className="when" style={{ fontStyle: 'italic' }}>{ev.venue}</div>}
        </header>
        <div className="invite-body">
          <p style={{ fontSize: '1.1rem' }}>Dear {first},</p>
          {ev.closed ? (
            g.status === 'ATTENDING'
              ? <p className="muted">Replies have closed and you’re confirmed{g.plusOnes ? ` for ${g.plusOnes + 1}` : ''}. If you can no longer come, let us know so we can offer your place to someone on the waitlist.</p>
              : <p className="muted">Replies for this event have closed. If you still hope to come, please contact your host directly.</p>
          ) : answered ? (
            <p className="muted">
              {g.status === 'DECLINED' ? 'You told us you can’t make it.' : `You told us you’re coming${g.plusOnes ? ` with ${g.plusOnes} guest${g.plusOnes > 1 ? 's' : ''}` : ''}.`}{' '}
              You can change your answer until {closeText}.
            </p>
          ) : (
            <p className="muted">We’d love to know if you can join us. It takes ten seconds. Please answer by {closeText}.</p>
          )}
          {(!ev.closed || g.status === 'ATTENDING') && (
            <RsvpForm
              action={base}
              calendarUrl={ev.eventDate ? `${base}/calendar` : undefined}
              googleUrl={google}
              firstName={first}
              closed={ev.closed}
              current={{ status: g.status, plusOnes: g.plusOnes, diet: g.diet, dietNote: g.dietNote, answered }}
            />
          )}
          <p className="subtle" style={{ textAlign: 'center', marginTop: 24, marginBottom: 0 }}>This link is personal to you. Please don’t forward it.</p>
        </div>
      </article>
    </PublicFrame>
  );
}
