import { getEvent } from '@/lib/engine';
import { errorResponse } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const esc = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** The caterer pack as CSV: one row per confirmed party, with seats and dietary needs. */
export async function GET(_req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const ev = await getEvent(decodeURIComponent(params.id));
    if (!ev) return new Response('No such event.', { status: 404 });
    const rows = ev.guests
      .filter((g) => g.status === 'ATTENDING')
      .map((g) => [g.id, g.name, g.vip ? 'VIP' : '', 1 + g.plusOnes, g.diet.join('; '), g.dietNote ?? '']);
    const csv = [['guest_id', 'name', 'vip', 'seats', 'dietary', 'note'], ...rows].map((r) => r.map(esc).join(',')).join('\n');
    return new Response(csv + '\n', {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${ev.id}-caterer-pack.csv"`,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
