import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { OrderModel } from "@/lib/models/Order";
import { KitchenBoard } from "@/components/rms/kitchen-board";
import { BranchNav } from "@/components/rms/branch-nav";

export const dynamic = "force-dynamic";

export default async function KitchenPage({ params }: { params: { branchSlug: string } }) {
  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return null;

  const orders = await OrderModel.find({
    branchId: branch._id,
    status: { $in: ["PENDING", "COOKING", "READY"] },
  })
    .sort({ createdAt: 1 })
    .lean();

  return (
    <div className="p-4">
      <BranchNav branchSlug={params.branchSlug} />
      <h1 className="mb-4 text-xl font-semibold">{branch.name} Kitchen KDS</h1>
      <KitchenBoard
        branchSlug={params.branchSlug}
        initialOrders={orders.map((o) => ({
          _id: String(o._id),
          tableNumber: o.tableNumber,
          items: o.items,
          status: o.status,
          subTotal: o.subTotal,
          tax: o.tax,
          total: o.total,
          branchId: String(o.branchId),
          createdAt: o.createdAt.toISOString(),
          updatedAt: o.updatedAt.toISOString(),
        }))}
      />
    </div>
  );
}
