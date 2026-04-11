import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { getBranchWaiterTableAssignments, getWaiterBranchMetrics } from "@/lib/analytics/branch-role-metrics";
import { BranchNav } from "@/components/rms/branch-nav";
import type { UserRole } from "@/types";

export const dynamic = "force-dynamic";

export default async function WaiterDashboardPage({
  params,
}: {
  params: { branchSlug: string };
}) {
  await connectDb();
  const session = await getServerSession(authOptions);
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return null;

  const role = session?.user?.role as UserRole | undefined;
  const tableFilter =
    role === "WAITER" && session?.user?.assignedTables?.length
      ? session.user.assignedTables
      : undefined;

  const metrics = await getWaiterBranchMetrics(branch._id, {
    tableFilter,
    waiterUserId: role === "WAITER" ? session?.user?.id : undefined,
  });
  const floorAssignments = await getBranchWaiterTableAssignments(branch._id);
  const sessionsLabel = role === "WAITER" ? "Sessions you opened today" : "Sessions opened today (branch)";
  const sessionsValue = role === "WAITER" ? metrics.sessionsTodayMine : metrics.sessionsTodayBranch;
  const tableNums = Array.from({ length: branch.tableCount || 0 }, (_, i) => i + 1);

  return (
    <div className="min-h-screen p-4 pb-12">
      <BranchNav branchSlug={params.branchSlug} />
      <header className="mb-6 rounded-2xl border border-amber-500/20 bg-gradient-to-r from-stone-900 to-sky-950/20 p-6 shadow-xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-300/80">Waiter</p>
        <h1 className="mt-1 text-2xl font-semibold text-amber-50">{branch.name}</h1>
        <p className="mt-1 text-sm text-stone-400">Your shift overview · {params.branchSlug}</p>
      </header>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Open tables" value={String(metrics.openSessions)} hint="Active sessions" />
        <MetricCard label="Kitchen queue" value={String(metrics.roundsPending + metrics.roundsCooking)} hint="Pending + cooking" />
        <MetricCard label="Ready pickup" value={String(metrics.roundsReady)} hint="Rounds to serve" tone="emerald" />
        <MetricCard label="Open sales" value={`Rs. ${metrics.openSubTotal.toFixed(0)}`} hint="Pre-GST covers" />
      </div>

      <div className="mb-8 rounded-2xl border border-stone-700 bg-stone-900/60 p-5">
        <p className="text-sm text-stone-400">{sessionsLabel}</p>
        <p className="text-3xl font-bold text-sky-200">{sessionsValue}</p>
      </div>

      <section className="mb-8 rounded-2xl border border-stone-700 bg-stone-900/60 p-5 shadow-lg">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-400">Floor · table ownership</h2>
        <p className="mt-1 text-xs text-stone-500">
          Who is assigned to which table (from Staff). Open sessions stay with the waiter who opened them until paid.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {floorAssignments.length === 0 ? (
            <p className="text-sm text-stone-500">No waiters in this branch yet.</p>
          ) : (
            floorAssignments.map((w) => (
              <div
                key={w.username}
                className="rounded-xl border border-stone-600/80 bg-stone-950/50 px-4 py-3 text-sm"
              >
                <p className="font-medium text-amber-100">@{w.username}</p>
                <p className="mt-1 text-xs text-stone-400">
                  Tables {w.assignedTables.length ? w.assignedTables.join(", ") : "— none assigned —"}
                </p>
              </div>
            ))
          )}
        </div>
        {tableNums.length > 0 ? (
          <div className="mt-5 border-t border-stone-700/80 pt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-stone-500">By table</p>
            <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
              {tableNums.map((t) => {
                const servers = floorAssignments
                  .filter((w) => w.assignedTables.includes(t))
                  .map((w) => w.username);
                return (
                  <li
                    key={t}
                    className="flex justify-between gap-2 rounded-lg border border-stone-700/60 bg-stone-950/40 px-3 py-2"
                  >
                    <span className="font-semibold text-stone-200">Table {t}</span>
                    <span className="text-right text-stone-400">
                      {servers.length ? servers.map((u) => `@${u}`).join(" · ") : "Unassigned"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          href={`/${params.branchSlug}/waiter`}
          className="inline-flex flex-1 min-w-[12rem] items-center justify-center rounded-xl bg-gradient-to-r from-sky-600 to-sky-500 px-6 py-4 text-center text-sm font-bold text-white shadow-lg"
        >
          Open floor &amp; tables
        </Link>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "emerald";
}) {
  const border =
    tone === "emerald" ? "border-emerald-500/30 bg-emerald-950/20" : "border-stone-700 bg-stone-900/70";
  return (
    <div className={`rounded-2xl border p-4 shadow-lg ${border}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-stone-50">{value}</p>
      <p className="mt-1 text-xs text-stone-500">{hint}</p>
    </div>
  );
}
