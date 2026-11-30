import { safeNextPath, signInConfigured } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const MESSAGES: Record<string, string> = {
  'wrong-password': 'That password is not right. Try again.',
  'not-configured':
    'Sign-in is not set up on this server. Set HOST_PASSWORD and SESSION_SECRET (at least 32 characters), then restart.',
};

export default function LoginPage({ searchParams }: { searchParams: { next?: string; error?: string } }) {
  const next = safeNextPath(searchParams.next);
  const error = signInConfigured() ? MESSAGES[searchParams.error ?? ''] : MESSAGES['not-configured'];

  return (
    <section className="card" style={{ maxWidth: 420, margin: '40px auto' }}>
      <h1>Host sign-in</h1>
      <p className="subtle">Guest lists and replies are private. Sign in to manage events.</p>
      {error && <div className="notice err" role="alert">{error}</div>}
      <form method="post" action="/api/auth/login">
        <input type="hidden" name="next" value={next} />
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus />
        </div>
        <button type="submit">Sign in</button>
      </form>
    </section>
  );
}
