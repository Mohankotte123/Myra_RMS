import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { BranchNav } from "@/components/rms/branch-nav";
import { StaffManager } from "@/components/rms/staff-manager";

export const dynamic = "force-dynamic";

export default async function StaffPage({ params }: { params: { branchSlug: string } }) {
  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return null;
  const session = await getServerSession(authOptions);

  return (
    <div className="min-h-screen p-4 pb-12">
      <div className="mx-auto max-w-5xl space-y-6">
        <BranchNav branchSlug={params.branchSlug} />
        <header className="rounded-2xl border border-amber-500/20 bg-gradient-to-r from-stone-900/90 to-amber-950/30 p-6 shadow-lg">
          <h1 className="text-2xl font-semibold tracking-tight text-amber-50">Staff Management</h1>
          <p className="mt-1 text-sm text-stone-400">
            {branch.name} · Signed in as {session?.user?.name} ({session?.user?.role})
          </p>
        </header>
        <StaffManager branchSlug={params.branchSlug} tableCount={branch.tableCount} />
      </div>
    </div>
  );
}
