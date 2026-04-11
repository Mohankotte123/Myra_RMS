import Link from "next/link";
import {
  getGlobalSuperAdminMetrics,
  type BranchAnalyticsDetail,
} from "@/lib/analytics/global-super-admin";
import { SuperAdminLogout } from "@/components/rms/super-admin-logout";

export async function SuperAdminDashboard() {
  const m = await getGlobalSuperAdminMetrics();
  const maxHourCombined = Math.max(...m.hourlyToday.map((h) => h.count), 1);

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-950 via-stone-900 to-amber-950/20 p-6">
      <div className="mx-auto max-w-6xl space-y-10">
        <div className="flex flex-col gap-4 rounded-2xl border border-amber-500/20 bg-stone-900/80 p-6 shadow-xl sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-400/90">Super admin</p>
            <h1 className="text-2xl font-semibold text-amber-50">Operations intelligence</h1>
            <p className="mt-1 text-sm text-stone-500">
              Combined network totals plus a full breakdown for each branch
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

        {/* ——— Combined (all branches) ——— */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-lg font-semibold text-amber-50">Combined · all branches</h2>
            <p className="text-xs text-stone-500">Roll-up across every location</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi title="Lifetime revenue" value={`Rs. ${m.totalLifetimeRevenue.toFixed(2)}`} sub="All paid sessions" />
            <Kpi
              title="Today (closed)"
              value={`Rs. ${m.totalTodayRevenue.toFixed(2)}`}
              sub="Checks settled today"
              tone="emerald"
            />
            <Kpi title="This week" value={`Rs. ${m.totalWeekRevenue.toFixed(2)}`} sub="Rolling week (Mon)" />
            <Kpi title="Avg ticket" value={`Rs. ${m.avgTicketAllTime.toFixed(2)}`} sub={`${m.paidSessionsAllTime} lifetime covers`} />
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-stone-700 bg-stone-900/70 p-5 lg:col-span-1">
            <h2 className="text-sm font-semibold text-amber-100">Combined · live operations</h2>
            <ul className="mt-4 space-y-3 text-sm text-stone-300">
              <li className="flex justify-between border-b border-stone-800 pb-2">
                <span>Open sessions</span>
                <span className="font-mono text-amber-200">{m.openSessionsGlobal}</span>
              </li>
              <li className="flex justify-between border-b border-stone-800 pb-2">
                <span>Kitchen backlog</span>
                <span className="font-mono text-orange-300">{m.kitchenBacklogGlobal}</span>
              </li>
              <li className="flex justify-between border-b border-stone-800 pb-2">
                <span>Sessions opened today</span>
                <span className="font-mono text-sky-300">{m.sessionsOpenedToday}</span>
              </li>
              <li className="flex justify-between">
                <span>Active staff (floor + kitchen + admins)</span>
                <span className="font-mono text-violet-300">{m.activeStaffCount}</span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-stone-700 bg-stone-900/70 p-5 lg:col-span-2">
            <h2 className="text-sm font-semibold text-amber-100">Combined · session starts by hour (today)</h2>
            <p className="mt-1 text-xs text-stone-500">All branches · local server time</p>
            <div className="mt-6 flex h-40 items-end gap-1">
              {m.hourlyToday.map((slot) => (
                <div key={slot.hour} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full min-h-[4px] rounded-t bg-gradient-to-t from-amber-700 to-amber-400"
                    style={{ height: `${Math.max((slot.count / maxHourCombined) * 100, slot.count ? 8 : 4)}%` }}
                    title={`${slot.hour}:00 — ${slot.count}`}
                  />
                  <span className="text-[9px] text-stone-600">{slot.hour}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-stone-700 bg-stone-900/70 p-5">
            <h2 className="text-sm font-semibold text-amber-100">Branch scorecard</h2>
            <p className="mt-1 text-xs text-stone-500">Per branch snapshot · scroll on small screens</p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm text-stone-300">
                <thead>
                  <tr className="border-b border-stone-800 text-[11px] uppercase text-stone-500">
                    <th className="py-2 pr-3">Branch</th>
                    <th className="py-2 pr-3 text-right">Lifetime</th>
                    <th className="py-2 pr-3 text-right">Today</th>
                    <th className="py-2 pr-3 text-right">Week</th>
                    <th className="py-2 pr-3 text-right">Staff</th>
                    <th className="py-2 pr-3 text-right">Starts today</th>
                    <th className="py-2 pr-3 text-right">Open</th>
                    <th className="py-2 text-right">Queue</th>
                  </tr>
                </thead>
                <tbody>
                  {m.branches.map((b) => (
                    <tr key={b.branchId} className="border-b border-stone-800/80">
                      <td className="py-2.5 pr-3 font-medium text-stone-100">{b.name}</td>
                      <td className="py-2.5 pr-3 text-right font-mono text-xs">Rs.{b.lifetimeRevenue.toFixed(0)}</td>
                      <td className="py-2.5 pr-3 text-right font-mono text-xs text-emerald-300/90">
                        Rs.{b.todayRevenue.toFixed(0)}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono text-xs text-amber-200/80">
                        Rs.{b.weekRevenue.toFixed(0)}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-violet-300">{b.staffCount}</td>
                      <td className="py-2.5 pr-3 text-right text-sky-300/90">{b.sessionsOpenedToday}</td>
                      <td className="py-2.5 pr-3 text-right text-sky-300">{b.openSessions}</td>
                      <td className="py-2.5 text-right text-orange-300">{b.kitchenBacklog}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-700 bg-stone-900/70 p-5">
            <h2 className="text-sm font-semibold text-amber-100">Combined · top sellers (all time)</h2>
            <p className="mt-1 text-xs text-stone-500">Across all branches · from paid checks</p>
            <ol className="mt-4 space-y-2">
              {m.topItems.length === 0 ? (
                <li className="text-sm text-stone-500">No paid data yet.</li>
              ) : (
                m.topItems.map((item, i) => (
                  <li
                    key={item.name}
                    className="flex items-center justify-between rounded-xl border border-stone-800 bg-stone-950/40 px-3 py-2"
                  >
                    <span className="text-stone-200">
                      <span className="mr-2 text-amber-600/80">{i + 1}.</span>
                      {item.name}
                    </span>
                    <span className="text-right text-xs text-stone-400">
                      <span className="block font-mono text-amber-100/90">Rs.{item.revenue.toFixed(0)}</span>
                      <span className="text-stone-600">{item.qty} sold</span>
                    </span>
                  </li>
                ))
              )}
            </ol>
          </div>
        </section>

        <section className="rounded-2xl border border-amber-500/15 bg-gradient-to-r from-stone-900/90 to-amber-950/10 p-6">
          <h2 className="text-sm font-semibold text-amber-100">Combined · revenue share (lifetime)</h2>
          <div className="mt-4 space-y-4">
            {m.branches.map((b) => {
              const pct =
                m.totalLifetimeRevenue > 0 ? (b.lifetimeRevenue / m.totalLifetimeRevenue) * 100 : 0;
              return (
                <div key={b.slug}>
                  <div className="mb-1 flex justify-between text-xs text-stone-400">
                    <span>{b.name}</span>
                    <span>Rs. {b.lifetimeRevenue.toFixed(2)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-stone-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-600 to-yellow-400"
                      style={{ width: `${Math.max(pct, 2)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ——— Per branch ——— */}
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-amber-50">By branch</h2>
            <p className="mt-1 text-sm text-stone-500">
              Same metrics as above, scoped to a single location — hourly traffic, staff, and menu mix are
              branch-local.
            </p>
          </div>
          <div className="grid gap-8 lg:grid-cols-2">
            {m.branches.map((b) => (
              <BranchAnalyticsPanel key={b.branchId} branch={b} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function BranchAnalyticsPanel({ branch: b }: { branch: BranchAnalyticsDetail }) {
  const maxHour = Math.max(...b.hourlyToday.map((h) => h.count), 1);
  return (
    <div className="rounded-2xl border border-sky-900/30 bg-gradient-to-b from-stone-900/90 to-sky-950/10 p-5 shadow-xl">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-stone-700/80 pb-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-sky-400/80">Branch</p>
          <h3 className="text-xl font-semibold text-stone-50">{b.name}</h3>
          <p className="text-xs text-stone-500">/{b.slug}</p>
        </div>
        <div className="text-right text-xs text-stone-400">
          <span className="block text-violet-300">{b.staffCount} staff</span>
          <span className="block text-sky-300">{b.sessionsOpenedToday} starts today</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <MiniKpi label="Lifetime" value={`Rs.${b.lifetimeRevenue.toFixed(0)}`} />
        <MiniKpi label="Today" value={`Rs.${b.todayRevenue.toFixed(0)}`} tone="emerald" />
        <MiniKpi label="Week" value={`Rs.${b.weekRevenue.toFixed(0)}`} />
        <MiniKpi label="Avg ticket" value={`Rs.${b.avgTicketLifetime.toFixed(0)}`} />
        <MiniKpi label="Paid covers" value={String(b.paidSessionsCount)} />
        <MiniKpi label="Open · queue" value={`${b.openSessions} · ${b.kitchenBacklog}`} />
      </div>

      <div className="mt-5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">Session starts today (hourly)</p>
        <div className="mt-3 flex h-28 items-end gap-0.5">
          {b.hourlyToday.map((slot) => (
            <div key={slot.hour} className="flex flex-1 flex-col items-center gap-0.5">
              <div
                className="w-full min-h-[3px] rounded-t bg-gradient-to-t from-sky-800 to-sky-500"
                style={{ height: `${Math.max((slot.count / maxHour) * 100, slot.count ? 8 : 4)}%` }}
                title={`${slot.hour}:00 — ${slot.count}`}
              />
              <span className="text-[8px] text-stone-600">{slot.hour}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">Top sellers (branch · all time)</p>
        <ol className="mt-2 space-y-1.5">
          {b.topItems.length === 0 ? (
            <li className="text-xs text-stone-500">No paid data for this branch yet.</li>
          ) : (
            b.topItems.slice(0, 6).map((item, i) => (
              <li
                key={item.name}
                className="flex items-center justify-between rounded-lg border border-stone-800/80 bg-stone-950/40 px-2 py-1.5 text-xs"
              >
                <span className="text-stone-200">
                  <span className="mr-1.5 text-sky-600/80">{i + 1}.</span>
                  {item.name}
                </span>
                <span className="font-mono text-stone-400">
                  Rs.{item.revenue.toFixed(0)}{" "}
                  <span className="text-stone-600">({item.qty})</span>
                </span>
              </li>
            ))
          )}
        </ol>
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

function MiniKpi({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "emerald";
}) {
  const border =
    tone === "emerald" ? "border-emerald-900/30 bg-emerald-950/15" : "border-stone-700/80 bg-stone-950/40";
  return (
    <div className={`rounded-xl border px-2 py-2 ${border}`}>
      <p className="text-[9px] font-semibold uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-0.5 truncate text-sm font-bold text-stone-100">{value}</p>
    </div>
  );
}
