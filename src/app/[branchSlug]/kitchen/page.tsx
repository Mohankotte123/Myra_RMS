import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { OrderModel } from "@/lib/models/Order";
import { serializeOrdersWithWaiterNames } from "@/lib/api/order-serialize";
import { serializeOrderSession } from "@/lib/order-session-utils";
import { KitchenBoard } from "@/components/rms/kitchen-board";
import { BranchNav } from "@/components/rms/branch-nav";

export const dynamic = "force-dynamic";

export default async function KitchenPage({ params }: { params: { branchSlug: string } }) {
  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return null;

  const orderDocs = await OrderModel.find({ branchId: branch._id, isPaid: false })
    .sort({ updatedAt: 1 })
    .lean();

  const initialSessions = await serializeOrdersWithWaiterNames(
    orderDocs as Parameters<typeof serializeOrderSession>[0][],
    "list",
  );

  return (
    <div className="min-h-screen p-4 pb-12">
      <BranchNav branchSlug={params.branchSlug} />
      <header className="mb-5 rounded-2xl border border-amber-500/20 bg-gradient-to-r from-stone-900 to-amber-950/20 p-6 shadow-xl">
        <h1 className="text-2xl font-semibold tracking-tight text-amber-50">{branch.name}</h1>
        <p className="text-sm text-stone-400">Kitchen KDS · per-round tickets</p>
      </header>
      <KitchenBoard branchSlug={params.branchSlug} initialSessions={initialSessions} />
    </div>
  );
}
