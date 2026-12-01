'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { IconPlus } from './Icons';
import { toast } from './Shell';

interface Member { id: string; name: string; email: string; role: string; disabled: boolean; createdLabel: string }

export default function TeamManager({ members, meId }: { members: Member[]; meId: string }) {
  const router = useRouter();
  const [secret, setSecret] = useState<{ email: string; password: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function call(url: string, method: string, body: unknown) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error ?? 'Something went wrong.');
      router.refresh();
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      return null;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="split">
      <section className="card flush">
        <table>
          <thead><tr><th>Person</th><th>Role</th><th>Status</th><th /></tr></thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td><span className="cell-main">{m.name}</span>{m.id === meId && <span className="pill plain" style={{ marginLeft: 6 }}>You</span>}<div className="cell-sub">{m.email} · since {m.createdLabel}</div></td>
                <td><span className={`pill plain ${m.role === 'owner' ? 'vip' : ''}`}>{m.role}</span></td>
                <td><span className={`pill ${m.disabled ? 'DECLINED' : 'ATTENDING'}`}>{m.disabled ? 'Deactivated' : 'Active'}</span></td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  {m.id !== meId && (
                    <>
                      <button type="button" className="ghost small" disabled={busy} onClick={async () => {
                        const d = await call(`/api/team/${m.id}`, 'PATCH', { resetPassword: true });
                        if (d) setSecret({ email: m.email, password: d.temporaryPassword });
                      }}>Reset password</button>
                      <button type="button" className="ghost small" disabled={busy} onClick={async () => {
                        if (await call(`/api/team/${m.id}`, 'PATCH', { disabled: !m.disabled })) toast(m.disabled ? 'Reactivated' : 'Deactivated');
                      }}>{m.disabled ? 'Reactivate' : 'Deactivate'}</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <div className="card-head"><h3>Add a host</h3></div>
        <form onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const d = await call('/api/team', 'POST', { name: f.get('name'), email: f.get('email'), role: f.get('role') });
          if (d) { setSecret({ email: d.user.email, password: d.temporaryPassword }); (e.target as HTMLFormElement).reset(); }
        }}>
          <div className="field"><label htmlFor="t-name">Name</label><input id="t-name" name="name" type="text" required /></div>
          <div className="field"><label htmlFor="t-email">Work email</label><input id="t-email" name="email" type="email" required /></div>
          <div className="field">
            <label htmlFor="t-role">Role</label>
            <select id="t-role" name="role" defaultValue="host"><option value="host">Host: runs events</option><option value="owner">Owner: also manages the team</option></select>
          </div>
          {error && <div className="notice err" role="alert">{error}</div>}
          <button type="submit" disabled={busy}><IconPlus /> Add host</button>
        </form>
        {secret && (
          <div className="notice warn" role="status" style={{ marginTop: 16 }}>
            <strong>Temporary password for {secret.email}</strong>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <input type="text" readOnly value={secret.password} onFocus={(e) => e.currentTarget.select()} aria-label="Temporary password" style={{ fontFamily: 'ui-monospace, monospace' }} />
              <button type="button" className="secondary" onClick={() => { navigator.clipboard?.writeText(secret.password); toast('Copied'); }}>Copy</button>
            </div>
            <p style={{ margin: '8px 0 0', fontSize: 13 }}>It’s shown only once. Share it privately; they can change it under Settings.</p>
          </div>
        )}
      </section>
    </div>
  );
}
