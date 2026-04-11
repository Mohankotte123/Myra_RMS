import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import type { UserRole } from "@/types";

export async function requireSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  return session;
}

export function canAccessBranch(
  role: UserRole,
  tokenBranchSlug: string | null | undefined,
  requestedSlug: string,
) {
  if (role === "SUPER_ADMIN") return true;
  return tokenBranchSlug === requestedSlug;
}

export function canPostOrders(role: UserRole) {
  return role === "WAITER" || role === "BRANCH_ADMIN" || role === "SUPER_ADMIN";
}

export function canManageKitchen(role: UserRole) {
  return role === "KITCHEN" || role === "BRANCH_ADMIN" || role === "SUPER_ADMIN";
}

export function canManageStaff(role: UserRole) {
  return role === "BRANCH_ADMIN" || role === "SUPER_ADMIN";
}
