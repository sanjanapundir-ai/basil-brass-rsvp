import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import TeamManager from '@/components/TeamManager';
import { listUsers } from '@/lib/accounts';
import { requireUser } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Team' };

export default async function TeamPage() {
  const me = await requireUser('/team');
  if (me.role !== 'owner') redirect('/');
  const users = await listUsers();
  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">{users.length} {users.length === 1 ? 'person' : 'people'}</span>
          <h1>Team</h1>
          <p className="lead">Everyone signs in with their own account, so the audit log shows who did what.</p>
        </div>
      </div>
      <TeamManager
        meId={me.id}
        members={users.map((u) => ({ ...u, createdLabel: new Date(u.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' }) }))}
      />
    </>
  );
}
