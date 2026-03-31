import Link from "next/link";
import { Building2 } from "lucide-react";
import { connectDb } from "@/lib/db";
import { BranchModel } from "@/lib/models/Branch";

export const dynamic = "force-dynamic";

export default async function Home() {
  await connectDb();
  const branches = await BranchModel.find().sort({ name: 1 }).lean();

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <main className="w-full max-w-xl rounded-xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">Myra Golden Beach Resorts</h1>
        <p className="mt-2 text-sm text-muted-foreground">Select a branch to continue</p>
        <div className="mt-6 grid gap-3">
          {branches.length === 0 ? (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              No branches found. Run <code>npm run seed</code> after setting MONGODB_URI.
            </p>
          ) : null}
          {branches.map((branch) => (
            <div key={String(branch._id)} className="rounded-lg border bg-slate-50 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="font-medium">{branch.name}</p>
                  <p className="text-xs text-muted-foreground">{branch.location}</p>
                </div>
                <Building2 className="h-5 w-5 text-slate-600" />
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                <Link href={`/${branch.slug}/waiter`} className="rounded bg-slate-900 px-3 py-1 text-white">
                  Waiter
                </Link>
                <Link href={`/${branch.slug}/kitchen`} className="rounded border px-3 py-1">
                  Kitchen
                </Link>
                <Link href={`/${branch.slug}/admin`} className="rounded border px-3 py-1">
                  Admin
                </Link>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 border-t pt-4">
          <Link href="/super-admin" className="text-sm text-slate-700 underline">
            Open Super Admin
          </Link>
        </div>
      </main>
    </div>
  );
}
