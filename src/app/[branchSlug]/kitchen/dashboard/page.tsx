import Link from "next/link";
import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { getKitchenBranchMetrics } from "@/lib/analytics/branch-role-metrics";
import { BranchNav } from "@/components/rms/branch-nav";

export const dynamic = "force-dynamic";

export default async function KitchenDashboardPage({
  params,
}: {
  params: { branchSlug: string };
}) {
  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return null;

  const m = await getKitchenBranchMetrics(branch._id);

  return (
    <div className="min-h-screen p-4 pb-12">
      <BranchNav branchSlug={params.branchSlug} />
      <header className="mb-6 rounded-2xl border border-amber-500/20 bg-gradient-to-r from-stone-900 to-orange-950/30 p-6 shadow-xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-orange-300/80">Kitchen</p>
        <h1 className="mt-1 text-2xl font-semibold text-amber-50">{branch.name}</h1>
        <p className="mt-1 text-sm text-stone-400">Expeditor view · {params.branchSlug}</p>
      </header>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-700 bg-stone-900/70 p-4 shadow-lg">
          <p className="text-[11px] font-semibold uppercase text-stone-500">Open sessions</p>
          <p className="mt-2 text-3xl font-bold text-stone-50">{m.openSessions}</p>
        </div>
        <div className="rounded-2xl border border-amber-900/40 bg-amber-950/20 p-4 shadow-lg">
          <p className="text-[11px] font-semibold uppercase text-amber-200/70">New rounds</p>
          <p className="mt-2 text-3xl font-bold text-amber-100">{m.pending}</p>
        </div>
        <div className="rounded-2xl border border-orange-800/40 bg-orange-950/20 p-4 shadow-lg">
          <p className="text-[11px] font-semibold uppercase text-orange-200/70">Cooking</p>
          <p className="mt-2 text-3xl font-bold text-orange-100">{m.cooking}</p>
        </div>
        <div className="rounded-2xl border border-emerald-800/40 bg-emerald-950/20 p-4 shadow-lg">
          <p className="text-[11px] font-semibold uppercase text-emerald-200/70">Ready line</p>
          <p className="mt-2 text-3xl font-bold text-emerald-100">{m.ready}</p>
        </div>
      </div>

      <div className="mb-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-stone-700 bg-stone-900/60 p-5">
          <p className="text-sm font-medium text-stone-300">Total backlog</p>
          <p className="mt-1 text-4xl font-bold text-orange-200">{m.backlog}</p>
          <p className="text-xs text-stone-500">Pending + cooking rounds system-wide</p>
        </div>
        <div className="rounded-2xl border border-stone-700 bg-stone-900/60 p-5">
          <p className="text-sm font-medium text-stone-300">Oldest new ticket</p>
          <p className="mt-1 text-4xl font-bold text-stone-100">
            {m.oldestPendingMinutes != null ? `${m.oldestPendingMinutes}m` : "—"}
          </p>
          <p className="text-xs text-stone-500">SLA watch (pending rounds)</p>
        </div>
      </div>

      <Link
        href={`/${params.branchSlug}/kitchen`}
        className="inline-flex w-full max-w-xl items-center justify-center rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 py-4 text-sm font-bold text-stone-950 shadow-lg"
      >
        Open live KDS
      </Link>
    </div>
  );
}
