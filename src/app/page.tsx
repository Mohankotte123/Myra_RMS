import Link from "next/link";
import { Building2, Sparkles } from "lucide-react";
import { connectDb } from "@/lib/db";
import { BranchModel } from "@/lib/models/Branch";
import { SpeedInsights } from "@vercel/speed-insights/next"

export const dynamic = "force-dynamic";

export default async function Home() {
  await connectDb();
  const branches = await BranchModel.find()
    .select("name slug location gst logo tableCount")
    .sort({ name: 1 })
    .lean();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-stone-950 via-stone-900 to-amber-950/30 p-6">
      <main className="w-full max-w-lg space-y-8">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10">
            <Sparkles className="h-7 w-7 text-amber-400" />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-amber-50">Myra Golden Beach Resorts</h1>
          <p className="mt-2 text-sm text-stone-400">Choose your property — staff sign in at the branch gate</p>
        </div>
        <div className="grid gap-4">
          {branches.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-stone-600 bg-stone-900/50 p-6 text-center text-sm text-stone-400">
              No branches. Run <code className="text-amber-200/80">npm run seed</code> with MONGODB_URI set.
            </p>
          ) : null}
          {branches.map((branch) => (
            <div
              key={String(branch._id)}
              className="overflow-hidden rounded-2xl border border-amber-500/20 bg-stone-900/80 shadow-xl backdrop-blur-sm"
            >
              <div className="flex items-center justify-between border-b border-amber-500/10 bg-gradient-to-r from-stone-900 to-amber-950/20 px-5 py-4">
                <div>
                  <p className="font-semibold text-amber-50">{branch.name}</p>
                  <p className="text-xs text-stone-500">{branch.location}</p>
                </div>
                <Building2 className="h-5 w-5 text-amber-500/60" />
              </div>
              <div className="flex flex-wrap gap-2 p-4">
                <Link
                  href={`/${branch.slug}/login`}
                  className="flex-1 min-w-[8rem] rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 py-3 text-center text-sm font-bold text-stone-950 shadow-md"
                >
                  Staff login
                </Link>
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-stone-700 bg-stone-900/60 p-4 text-center">
          <Link href="/super-admin/login" className="text-sm font-medium text-amber-300/90 hover:text-amber-200">
            Super admin console →
          </Link>
        </div>
      </main>
    </div>
  );
}
