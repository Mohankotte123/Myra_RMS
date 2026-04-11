import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { getMenuLeanForBranch } from "@/lib/api/menu-cached";
import { OrderModel } from "@/lib/models/Order";
import { serializeOrdersWithWaiterNames } from "@/lib/api/order-serialize";
import { serializeOrderSession } from "@/lib/order-session-utils";
import { WaiterDashboard } from "@/components/rms/waiter-dashboard";
import { BranchNav } from "@/components/rms/branch-nav";
import type { UserRole } from "@/types";

export const dynamic = "force-dynamic";

export default async function WaiterPage({
  params,
}: {
  params: { branchSlug: string };
}) {
  await connectDb();
  const session = await getServerSession(authOptions);
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return null;

  const role = session?.user?.role as UserRole | undefined;
  const filter: Record<string, unknown> = { branchId: branch._id, isPaid: false };
  if (role === "WAITER" && session?.user?.assignedTables?.length) {
    filter.tableNumber = { $in: session.user.assignedTables };
  }

  const [menu, orderDocs] = await Promise.all([
    getMenuLeanForBranch(String(branch._id)),
    OrderModel.find(filter).sort({ updatedAt: -1 }).lean(),
  ]);

  let visibleTables: number[] = Array.from({ length: branch.tableCount }, (_, i) => i + 1);
  if (role === "WAITER") {
    visibleTables =
      session?.user?.assignedTables?.length ? [...session.user.assignedTables].sort((a, b) => a - b) : [];
  }

  const activeSessions = await serializeOrdersWithWaiterNames(
    orderDocs as Parameters<typeof serializeOrderSession>[0][],
    "list",
  );

  return (
    <div className="min-h-screen p-4 pb-32">
      <BranchNav branchSlug={params.branchSlug} />
      <WaiterDashboard
        userRole={role ?? "WAITER"}
        currentUserId={session?.user?.id ?? ""}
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
        activeSessions={activeSessions}
        visibleTables={visibleTables}
      />
    </div>
  );
}
