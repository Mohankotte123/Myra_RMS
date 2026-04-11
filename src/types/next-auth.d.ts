import type { DefaultSession } from "next-auth";

export type AppUserRole = "SUPER_ADMIN" | "BRANCH_ADMIN" | "WAITER" | "KITCHEN";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      role: AppUserRole;
      branchId: string | null;
      branchSlug: string | null;
      assignedTables: number[];
    };
  }

  interface User {
    id: string;
    role: AppUserRole;
    branchId: string | null;
    branchSlug: string | null;
    assignedTables: number[];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: AppUserRole;
    branchId?: string | null;
    branchSlug?: string | null;
    assignedTables?: number[];
  }
}
