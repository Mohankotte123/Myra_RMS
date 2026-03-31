import { connectDb } from "@/lib/db";
import { BranchModel } from "@/lib/models/Branch";
import { OrderModel } from "@/lib/models/Order";
import { SuperAdminLogout } from "@/components/rms/super-admin-logout";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  await connectDb();
  const branches = await BranchModel.find().lean();
  const revenues = await Promise.all(
    branches.map(async (branch) => {
      const paid = await OrderModel.find({ branchId: branch._id, status: "PAID" }).lean();
      const total = paid.reduce((acc, p) => acc + p.total, 0);
      return { name: branch.name, revenue: total };
    }),
  );

  const max = Math.max(...revenues.map((r) => r.revenue), 1);

  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Global Revenue</h1>
        <SuperAdminLogout />
      </div>
      <div className="mt-6 space-y-4">
        {revenues.map((branch) => (
          <div key={branch.name}>
            <div className="mb-1 flex justify-between text-sm">
              <span>{branch.name}</span>
              <span>Rs. {branch.revenue.toFixed(2)}</span>
            </div>
            <div className="h-6 rounded bg-slate-100">
              <div
                className="h-6 rounded bg-slate-800"
                style={{ width: `${Math.max((branch.revenue / max) * 100, 4)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
