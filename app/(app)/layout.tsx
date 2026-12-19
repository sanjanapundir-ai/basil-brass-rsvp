import Shell from '@/components/Shell';
import { aiEnabled } from '@/lib/ai';
import { listEvents } from '@/lib/engine';
import { portfolioInsights } from '@/lib/insights';
import { requireUser } from '@/lib/session';
import { browserUnlocked } from '@/lib/team-server';

export const dynamic = 'force-dynamic';

/** Every host page: signed-in check, then the studio shell. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const events = await listEvents();
  const high = portfolioInsights(events).actions.filter((a) => a.severity === 'high').length;
  return (
    <Shell
      user={{ name: user.name, email: user.email, role: user.role }}
      events={events.map((e) => ({ id: e.id, name: e.name }))}
      attention={high}
      aiEnabled={aiEnabled()}
      locked={!(await browserUnlocked())}
    >
      {children}
    </Shell>
  );
}
