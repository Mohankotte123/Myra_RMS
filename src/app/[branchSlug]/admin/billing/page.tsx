import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { OrderModel } from "@/lib/models/Order";
import { serializeOrderSession } from "@/lib/order-session-utils";
import { BillHeader } from "@/components/rms/bill-header";
import { BillingManager } from "@/components/rms/billing-manager";
import { BranchNav } from "@/components/rms/branch-nav";

export const dynamic = "force-dynamic";

export default async function BillingPage({ params }: { params: { branchSlug: string } }) {
  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return null;

  const openSessions = await OrderModel.find({
    branchId: branch._id,
    isPaid: false,
  })
    .sort({ updatedAt: -1 })
    .lean();

  const initialSessions = openSessions.map((d) =>
    serializeOrderSession(d as Parameters<typeof serializeOrderSession>[0]),
  );

  return (
    <div className="min-h-screen p-4 pb-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <BranchNav branchSlug={params.branchSlug} />
        <header className="rounded-2xl border border-amber-500/20 bg-stone-900/80 px-6 pb-8 pt-7 shadow-xl backdrop-blur-sm">
          <BillHeader />
          <h1 className="mt-5 text-lg font-semibold text-amber-50">Billing · {branch.name}</h1>
          <p className="mt-1 text-sm text-stone-400">One bill per table session · all rounds · 5% GST</p>
        </header>
        <BillingManager branchSlug={params.branchSlug} initialSessions={initialSessions} />
      </div>
    </div>
  );
}
