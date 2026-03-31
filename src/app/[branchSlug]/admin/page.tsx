import Link from "next/link";
import { BranchNav } from "@/components/rms/branch-nav";

export default function AdminPage({ params }: { params: { branchSlug: string } }) {
  return (
    <div className="p-6">
      <BranchNav branchSlug={params.branchSlug} />
      <h1 className="text-xl font-semibold">Admin Panel</h1>
      <p className="mt-1 text-sm text-muted-foreground">Branch: {params.branchSlug}</p>
      <div className="mt-4">
        <Link
          className="rounded-lg border bg-white px-4 py-2 text-sm hover:bg-slate-50"
          href={`/${params.branchSlug}/admin/billing`}
        >
          Open Billing
        </Link>
      </div>
    </div>
  );
}
