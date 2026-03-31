import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { MenuModel } from "@/lib/models/Menu";
import { OrderModel } from "@/lib/models/Order";
import { WaiterDashboard } from "@/components/rms/waiter-dashboard";
import { BranchNav } from "@/components/rms/branch-nav";

export const dynamic = "force-dynamic";

export default async function WaiterPage({
  params,
}: {
  params: { branchSlug: string };
}) {
  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return null;

  const [menu, orders] = await Promise.all([
    MenuModel.find({ branchId: branch._id }).sort({ category: 1, name: 1 }).lean(),
    OrderModel.find({
      branchId: branch._id,
      status: { $in: ["PENDING", "COOKING", "READY", "SERVED"] },
    })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  return (
    <div className="p-4">
      <BranchNav branchSlug={params.branchSlug} />
      <WaiterDashboard
        branch={{
          _id: String(branch._id),
          name: branch.name,
          slug: branch.slug,
          location: branch.location,
          gst: branch.gst,
          logo: branch.logo,
          tableCount: branch.tableCount,
        }}
        menuItems={menu.map((m) => ({
          _id: String(m._id),
          name: m.name,
          price: m.price,
          category: m.category,
          isVeg: m.isVeg,
          branchId: String(m.branchId),
        }))}
        activeOrders={orders.map((o) => ({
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
