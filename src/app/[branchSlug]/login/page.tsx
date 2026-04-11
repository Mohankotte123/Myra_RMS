import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { BranchLoginForm } from "@/components/rms/branch-login-form";

export const dynamic = "force-dynamic";

export default async function BranchLoginPage({
  params,
}: {
  params: { branchSlug: string };
}) {
  const session = await getServerSession(authOptions);
  if (session?.user) {
    redirect(`/${params.branchSlug}/home`);
  }

  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) redirect("/");

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-stone-950 via-stone-900 to-amber-950/40 p-4">
      <div className="w-full max-w-md space-y-6">
        <BranchLoginForm branchSlug={params.branchSlug} branchName={branch.name} />
        <p className="text-center text-sm text-stone-500">
          <Link href="/" className="text-amber-400/90 underline-offset-4 hover:underline">
            ← Branch selection
          </Link>
        </p>
      </div>
    </div>
  );
}
