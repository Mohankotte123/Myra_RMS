import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { OrderModel } from "@/lib/models/Order";
import { BillingManager } from "@/components/rms/billing-manager";
import { BranchNav } from "@/components/rms/branch-nav";

export const dynamic = "force-dynamic";

export default async function BillingPage({ params }: { params: { branchSlug: string } }) {
  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return null;

  const openOrders = await OrderModel.find({
    branchId: branch._id,
    status: { $in: ["READY", "SERVED"] },
  })
    .sort({ updatedAt: -1 })
    .lean();

  return (
    <div className="mx-auto max-w-3xl p-4">
      <BranchNav branchSlug={params.branchSlug} />
      <h1 className="text-xl font-semibold">Billing - {branch.name}</h1>
      <p className="text-sm text-muted-foreground">GST is auto-applied at 5%</p>
      <div className="mt-4">
        <BillingManager
          branchSlug={params.branchSlug}
          initialOrders={openOrders.map((o) => ({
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
    </div>
  );
}
