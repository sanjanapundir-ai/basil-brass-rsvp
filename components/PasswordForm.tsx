'use client';

import { useState } from 'react';
import { toast } from './Shell';

export default function PasswordForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form onSubmit={async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const f = new FormData(form);
      if (f.get('next') !== f.get('confirm')) { setError('The new passwords don’t match.'); return; }
      setBusy(true);
      setError(null);
      const res = await fetch('/api/account/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ current: f.get('current'), next: f.get('next') }) });
      const data = await res.json().catch(() => ({}));
      setBusy(false);
      if (!res.ok || !data.ok) { setError(data.error ?? 'Could not change your password.'); return; }
      form.reset();
      toast('Password changed');
    }}>
      <div className="field"><label htmlFor="p-cur">Current password</label><input id="p-cur" name="current" type="password" autoComplete="current-password" required /></div>
      <div className="field"><label htmlFor="p-new">New password</label><input id="p-new" name="next" type="password" autoComplete="new-password" minLength={10} required /><p className="field-hint">At least 10 characters. A short phrase works well.</p></div>
      <div className="field"><label htmlFor="p-conf">Confirm new password</label><input id="p-conf" name="confirm" type="password" autoComplete="new-password" minLength={10} required /></div>
      {error && <div className="notice err" role="alert">{error}</div>}
      <button type="submit" disabled={busy}>Change password</button>
    </form>
  );
}
