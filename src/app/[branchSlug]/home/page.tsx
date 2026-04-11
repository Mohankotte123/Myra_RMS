import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth/options";
import type { UserRole } from "@/types";

export const dynamic = "force-dynamic";

export default async function BranchRoleHomePage({
  params,
}: {
  params: { branchSlug: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect(`/${params.branchSlug}/login`);

  const role = session.user.role as UserRole;
  if (role === "WAITER") redirect(`/${params.branchSlug}/waiter/dashboard`);
  if (role === "KITCHEN") redirect(`/${params.branchSlug}/kitchen/dashboard`);
  if (role === "BRANCH_ADMIN" || role === "SUPER_ADMIN") {
    redirect(`/${params.branchSlug}/admin/dashboard`);
  }
  redirect(`/${params.branchSlug}/login`);
}
