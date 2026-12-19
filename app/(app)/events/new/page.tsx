import type { Metadata } from 'next';
import Link from 'next/link';
import NewEventWizard from '@/components/NewEventWizard';
import SampleSheets, { type SampleItem } from '@/components/SampleSheets';
import UploadForm from '@/components/UploadForm';
import { config } from '@/lib/config';
import { listEventIds } from '@/lib/store';
import { currentUser } from '@/lib/session';
import manifest from '@/public/samples/manifest.json';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'New event' };

const TABS = [
  { key: 'build', label: 'Build it here' },
  { key: 'upload', label: 'Upload Excel' },
  { key: 'samples', label: 'Sample events' },
] as const;

export default async function NewEventPage(props: { searchParams: Promise<{ tab?: string }> }) {
  const searchParams = await props.searchParams;
  const tab = TABS.find((t) => t.key === searchParams.tab)?.key ?? 'build';
  const user = await currentUser();
  const ids = await listEventIds();
  const nums = ids.map((id) => Number(id.match(/^EV-(\d+)$/)?.[1] ?? 0));
  const suggestedId = `EV-${String(Math.max(0, ...nums) + 1).padStart(2, '0')}`;

  return (
    <>
      <div className="page-head">
        <div>
          <nav className="crumbs" aria-label="Breadcrumb"><Link href="/events">Events</Link><span aria-hidden>/</span><span>New</span></nav>
          <h1>Create an event</h1>
          <p className="lead">Three short steps. Guests get a personal one-click RSVP link, and you get a headcount you can trust.</p>
        </div>
      </div>
      <nav className="tabs" aria-label="Ways to create an event">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key === 'build' ? '/events/new' : `/events/new?tab=${t.key}`} aria-current={tab === t.key ? 'page' : undefined}>{t.label}</Link>
        ))}
      </nav>
      {tab === 'build' && <NewEventWizard suggestedId={suggestedId} hostEmail={/@/.test(user.email) ? user.email : ''} />}
      {tab === 'upload' && (
        <section className="card" style={{ maxWidth: 720 }}>
          <div className="card-head"><h3>Upload the Basil &amp; Brass roster</h3></div>
          <p className="muted">An <code>.xlsx</code> with a <b>Guests</b> sheet (guest_id, name, email, vip, optional phone) and an <b>Event</b> sheet. If anything is wrong, nothing is sent: you see every problem at once and the host gets the same list.</p>
          <UploadForm defaultTimeMode={config.defaultTimeMode} />
        </section>
      )}
      {tab === 'samples' && (
        <section className="card">
          <div className="card-head"><h3>Run a ready-made event</h3></div>
          <p className="muted">Realistic guest lists and replies on the <code>@example.com</code> domain, so nobody real is contacted. Great for a demo.</p>
          <SampleSheets items={manifest.files as SampleItem[]} events={ids.map((id) => ({ id, name: id }))} />
        </section>
      )}
    </>
  );
}
