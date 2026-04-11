import Link from "next/link";
import { getGlobalSuperAdminMetrics } from "@/lib/analytics/global-super-admin";
import { SuperAdminLogout } from "@/components/rms/super-admin-logout";

export async function SuperAdminDashboard() {
  const m = await getGlobalSuperAdminMetrics();

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-950 via-stone-900 to-amber-950/20 p-6">
      <div className="mx-auto max-w-4xl space-y-10">
        <div className="flex flex-col gap-4 rounded-2xl border border-amber-500/20 bg-stone-900/80 p-6 shadow-xl sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-400/90">Super admin</p>
            <h1 className="text-2xl font-semibold text-amber-50">Network totals</h1>
            <p className="mt-1 text-sm text-stone-500">
              All figures are computed in MongoDB (aggregation) across every branch — no per-order hydration in
              Node.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="rounded-xl border border-stone-600 px-4 py-2 text-sm text-stone-300 hover:border-amber-500/40"
            >
              Branches
            </Link>
            <SuperAdminLogout />
          </div>
        </div>

        <section className="grid gap-4 sm:grid-cols-2">
          <Kpi title="Lifetime revenue" value={`Rs. ${m.totalLifetimeRevenue.toFixed(2)}`} sub="All paid sessions" />
          <Kpi
            title="Today (closed)"
            value={`Rs. ${m.totalTodayRevenue.toFixed(2)}`}
            sub="Checks settled today (updatedAt)"
            tone="emerald"
          />
          <Kpi title="This week" value={`Rs. ${m.totalWeekRevenue.toFixed(2)}`} sub="Rolling week (Mon · updatedAt)" />
          <Kpi title="Avg ticket" value={`Rs. ${m.avgTicketAllTime.toFixed(2)}`} sub={`${m.paidSessionsAllTime} lifetime covers`} />
        </section>

        <section className="rounded-2xl border border-stone-700 bg-stone-900/70 p-6 shadow-lg">
          <h2 className="text-sm font-semibold text-amber-100">Operations</h2>
          <ul className="mt-4 grid gap-3 text-sm text-stone-300 sm:grid-cols-2">
            <li className="flex justify-between rounded-xl border border-stone-800 bg-stone-950/40 px-4 py-3">
              <span>Open sessions</span>
              <span className="font-mono text-amber-200">{m.openSessionsGlobal}</span>
            </li>
            <li className="flex justify-between rounded-xl border border-stone-800 bg-stone-950/40 px-4 py-3">
              <span>Kitchen backlog (rounds)</span>
              <span className="font-mono text-orange-300">{m.kitchenBacklogGlobal}</span>
            </li>
            <li className="flex justify-between rounded-xl border border-stone-800 bg-stone-950/40 px-4 py-3">
              <span>Sessions opened today</span>
              <span className="font-mono text-sky-300">{m.sessionsOpenedToday}</span>
            </li>
            <li className="flex justify-between rounded-xl border border-stone-800 bg-stone-950/40 px-4 py-3">
              <span>Active staff</span>
              <span className="font-mono text-violet-300">{m.activeStaffCount}</span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}

function Kpi({
  title,
  value,
  sub,
  tone,
}: {
  title: string;
  value: string;
  sub: string;
  tone?: "emerald";
}) {
  const ring = tone === "emerald" ? "border-emerald-900/40 bg-emerald-950/20" : "border-stone-700 bg-stone-900/70";
  return (
    <div className={`rounded-2xl border p-5 shadow-lg ${ring}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">{title}</p>
      <p className="mt-2 text-xl font-bold text-stone-50">{value}</p>
      <p className="mt-1 text-xs text-stone-500">{sub}</p>
    </div>
  );
}
