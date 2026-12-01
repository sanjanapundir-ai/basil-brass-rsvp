import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandMark } from '@/components/Icons';
import MenuCard from '@/components/MenuCard';
import { countUsers } from '@/lib/accounts';
import { safeNextPath, signInConfigured } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Sign in' };

const MESSAGES: Record<string, string> = {
  'wrong-password': 'That email and password don’t match. Check both and try again.',
  missing: 'Enter your email and password.',
  locked: 'Too many attempts. For your security, sign-in is paused for 15 minutes.',
  'not-configured': 'Sign-in isn’t set up on this server yet. Set SESSION_SECRET (32+ characters) and HOST_PASSWORD, then restart.',
};

export default async function LoginPage({ searchParams }: { searchParams: { next?: string; error?: string; email?: string } }) {
  const next = safeNextPath(searchParams.next);
  const configured = signInConfigured();
  const error = configured ? MESSAGES[searchParams.error ?? ''] : MESSAGES['not-configured'];
  const firstRun = configured && (await countUsers().catch(() => 1)) === 0;

  return (
    <div className="auth">
      <section className="auth-art" aria-hidden="false">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <BrandMark className="brand-mark" />
          <span className="brand-name" style={{ color: '#f6f1e6' }}>Basil &amp; Brass<small style={{ color: '#e2c48f' }}>RSVP studio</small></span>
        </div>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h1>Every seat, <em>accounted for.</em></h1>
          <p style={{ marginTop: 16 }}>
            Invite guests, read their replies in English or Hinglish, and hand the caterer a headcount you can trust,
            days before the event.
          </p>
        </div>
        <p style={{ fontSize: 13, color: '#9fbfae', margin: 0 }}>
          Guest lists are private. <Link href="/demo" style={{ color: '#e2c48f' }}>Watch the 90-second demo</Link>
        </p>
        <MenuCard className="menu-card" />
      </section>

      <section className="auth-form">
        <form method="post" action="/api/auth/login" noValidate>
          <span className="eyebrow">{firstRun ? 'First-time setup' : 'Welcome back'}</span>
          <h2 style={{ fontSize: '2rem', margin: '8px 0 6px' }}>{firstRun ? 'Create the owner account' : 'Sign in to your studio'}</h2>
          <p className="muted" style={{ marginBottom: 24 }}>
            {firstRun
              ? 'Use your email and the setup password (HOST_PASSWORD). You’ll become the owner and can invite your team.'
              : 'Use the email and password your studio owner set up for you.'}
          </p>
          {error && <div className="notice err" role="alert">{error}</div>}
          <input type="hidden" name="next" value={next} />
          <div className="field">
            <label htmlFor="email">Work email</label>
            <input id="email" name="email" type="email" autoComplete="username" defaultValue={searchParams.email ?? ''} required autoFocus />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <button type="submit" style={{ width: '100%', padding: '13px 18px' }}>{firstRun ? 'Create account and sign in' : 'Sign in'}</button>
          <p className="subtle" style={{ marginTop: 18, textAlign: 'center' }}>
            Forgot your password? Ask your studio owner to reset it from the Team page.
          </p>
        </form>
      </section>
    </div>
  );
}
