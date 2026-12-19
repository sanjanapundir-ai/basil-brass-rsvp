import type { Metadata } from 'next';
import PublicFrame from '@/components/PublicFrame';
import RsvpForm from '@/components/RsvpForm';
import { getEvent, nowFor } from '@/lib/engine';
import { verifyRsvp } from '@/lib/rsvp-link';
import { headers } from 'next/headers';
import { DIET_VALUES, FEATURED_LOCALES, KEYS, LOCALES, dietLabel, getLocale, pickLocale, translator } from '@/lib/i18n';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Your invitation', robots: { index: false, follow: false } };

type Params = { params: Promise<{ eventId: string; guestId: string; sig: string }>; searchParams: Promise<{ lang?: string }> };

/** Language buttons: English, Hindi and Marathi up front, every other language under "More". */
function LanguageBar({ lang, t }: { lang: string; t: ReturnType<typeof translator> }) {
  const featured = LOCALES.filter((l) => FEATURED_LOCALES.includes(l.code));
  const others = LOCALES.filter((l) => !FEATURED_LOCALES.includes(l.code));
  const current = getLocale(lang);
  return (
    <nav className="lang-bar" aria-label={t('language')}>
      {featured.map((l) => (
        <a key={l.code} href={`?lang=${l.code}`} lang={l.code} aria-current={l.code === lang ? 'true' : undefined} className={l.code === lang ? 'on' : ''}>{l.name}</a>
      ))}
      <details className="lang-more">
        <summary>{FEATURED_LOCALES.includes(lang) ? '+ ' + others.length : current.name}</summary>
        <div className="lang-menu">
          {others.map((l) => <a key={l.code} href={`?lang=${l.code}`} lang={l.code} className={l.code === lang ? 'on' : ''}>{l.name}</a>)}
        </div>
      </details>
    </nav>
  );
}

export default async function RsvpPage(props: Params) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const lang = pickLocale(searchParams?.lang, (await headers()).get('accept-language'));
  const loc = getLocale(lang);
  const t = translator(lang);
  const eventId = decodeURIComponent(params.eventId);
  const guestId = decodeURIComponent(params.guestId);
  const valid = verifyRsvp(eventId, guestId, params.sig);
  const ev = valid ? await getEvent(eventId) : undefined;
  const g = ev?.guests.find((x) => x.id === guestId);

  if (!ev || !g) {
    return (
      <PublicFrame>
        <div className="invite" style={{ padding: 40, textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.8rem' }}>{t('badTitle')}</h1>
          <p className="muted" style={{ marginTop: 12 }}>{t('badText')}</p>
        </div>
      </PublicFrame>
    );
  }

  const first = g.name.split(/\s+/)[0];
  const base = `/api/rsvp/${encodeURIComponent(eventId)}/${encodeURIComponent(guestId)}/${params.sig}`;
  const dateText = ev.eventDate ? new Date(ev.eventDate).toLocaleString(loc.intl, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : null;
  const closeText = ev.timeMode === 'real' ? new Date(ev.closeAt).toLocaleString(loc.intl, { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : `${Math.max(0, Math.round((ev.closeAt - nowFor(ev)) / 60000))} minutes`;
  const answered = g.lastReply !== null && g.lastReply !== 'UNCLEAR';
  const google = ev.eventDate
    ? `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(ev.name)}&dates=${new Date(ev.eventDate).toISOString().replace(/[-:]|\.\d{3}/g, '')}/${new Date(new Date(ev.eventDate).getTime() + 3 * 3600_000).toISOString().replace(/[-:]|\.\d{3}/g, '')}${ev.venue ? `&location=${encodeURIComponent(ev.venue)}` : ''}`
    : undefined;

  return (
    <PublicFrame>
      <article className="invite" lang={lang} dir={loc.dir ?? 'ltr'}>
        <LanguageBar lang={lang} t={t} />
        <div className="invite-frame" aria-hidden />
        <header className="invite-top">
          <span className="eyebrow">{t('invited')}</span>
          <h1>{ev.name}</h1>
          {dateText && <div className="when">{dateText}</div>}
          {ev.venue && <div className="when" style={{ fontStyle: 'italic' }}>{ev.venue}</div>}
        </header>
        <div className="invite-body">
          <p style={{ fontSize: '1.1rem' }}>{t('dear', { name: first })}</p>
          {ev.closed ? (
            g.status === 'ATTENDING'
              ? <p className="muted">{t('closedConfirmed')}{g.plusOnes ? ` (${t('people', { n: g.plusOnes + 1 })})` : ''}</p>
              : <p className="muted">{t('closed')}</p>
          ) : answered ? (
            <p className="muted">
              {g.status === 'DECLINED' ? t('toldDeclined') : g.plusOnes ? t('toldComingWith', { n: g.plusOnes }) : t('toldComing')}{' '}
              {t('changeUntil', { date: closeText })}
            </p>
          ) : (
            <p className="muted">{t('intro', { date: closeText })}</p>
          )}
          {(!ev.closed || g.status === 'ATTENDING') && (
            <RsvpForm
              strings={Object.fromEntries(KEYS.map((k) => [k, t(k, { name: '{name}', n: '{n}', date: '{date}' })]))}
              dietLabels={DIET_VALUES.map((d) => dietLabel(lang, d))}
              action={base}
              calendarUrl={ev.eventDate ? `${base}/calendar` : undefined}
              googleUrl={google}
              firstName={first}
              closed={ev.closed}
              current={{ status: g.status, plusOnes: g.plusOnes, diet: g.diet, dietNote: g.dietNote, answered }}
            />
          )}
          <p className="subtle" style={{ textAlign: 'center', marginTop: 24, marginBottom: 0 }}>{t('personal')}</p>
        </div>
      </article>
    </PublicFrame>
  );
}
