import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { getBranchAdminMetrics } from "@/lib/analytics/branch-role-metrics";
import { BranchNav } from "@/components/rms/branch-nav";

export const dynamic = "force-dynamic";

export default async function BranchAdminDashboardPage({
  params,
}: {
  params: { branchSlug: string };
}) {
  await connectDb();
  const session = await getServerSession(authOptions);
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return null;

  const m = await getBranchAdminMetrics(branch._id);

  return (
    <div className="min-h-screen p-4 pb-12">
      <BranchNav branchSlug={params.branchSlug} />
      <header className="mb-6 rounded-2xl border border-amber-500/25 bg-gradient-to-r from-stone-900 via-amber-950/25 to-stone-900 p-6 shadow-xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-400/80">Branch admin</p>
        <h1 className="mt-1 text-2xl font-semibold text-amber-50">{branch.name}</h1>
        <p className="mt-1 text-sm text-stone-400">
          P&amp;L snapshot · {params.branchSlug} · {session?.user?.name}
        </p>
      </header>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-900/30 bg-emerald-950/20 p-4">
          <p className="text-[11px] font-semibold uppercase text-emerald-300/80">Revenue today</p>
          <p className="mt-2 text-2xl font-bold text-emerald-100">Rs. {m.revenueToday.toFixed(2)}</p>
          <p className="text-xs text-stone-500">{m.paidCoversToday} paid sessions</p>
        </div>
        <div className="rounded-2xl border border-amber-800/30 bg-amber-950/20 p-4">
          <p className="text-[11px] font-semibold uppercase text-amber-200/80">MTD revenue</p>
          <p className="mt-2 text-2xl font-bold text-amber-50">Rs. {m.revenueMtd.toFixed(2)}</p>
          <p className="text-xs text-stone-500">{m.paidCoversMtd} paid sessions</p>
        </div>
        <div className="rounded-2xl border border-sky-900/30 bg-sky-950/20 p-4">
          <p className="text-[11px] font-semibold uppercase text-sky-300/80">Open sessions</p>
          <p className="mt-2 text-2xl font-bold text-sky-100">{m.openSessions}</p>
          <p className="text-xs text-stone-500">Tables in service</p>
        </div>
        <div className="rounded-2xl border border-violet-900/30 bg-violet-950/20 p-4">
          <p className="text-[11px] font-semibold uppercase text-violet-300/80">Floor staff</p>
          <p className="mt-2 text-2xl font-bold text-violet-100">{m.staffCount}</p>
          <p className="text-xs text-stone-500">Waiters + kitchen</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          href={`/${params.branchSlug}/admin/billing`}
          className="rounded-2xl border border-amber-500/30 bg-stone-900/80 p-6 text-center shadow-lg transition hover:border-amber-400/60"
        >
          <p className="font-semibold text-amber-100">Billing</p>
          <p className="mt-1 text-xs text-stone-500">Close checks &amp; GST</p>
        </Link>
        <Link
          href={`/${params.branchSlug}/admin/staff`}
          className="rounded-2xl border border-amber-500/30 bg-stone-900/80 p-6 text-center shadow-lg transition hover:border-amber-400/60"
        >
          <p className="font-semibold text-amber-100">Staff</p>
          <p className="mt-1 text-xs text-stone-500">Roles &amp; tables</p>
        </Link>
        <Link
          href={`/${params.branchSlug}/waiter`}
          className="rounded-2xl border border-stone-600 bg-stone-900/80 p-6 text-center shadow-lg transition hover:border-stone-500"
        >
          <p className="font-semibold text-stone-200">Waiter floor</p>
          <p className="mt-1 text-xs text-stone-500">Preview as floor</p>
        </Link>
      </div>
    </div>
  );
}
