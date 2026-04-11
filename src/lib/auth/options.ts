import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

// NextAuth uses NEXTAUTH_URL for absolute redirects unless the host is trusted
// (see next-auth/utils/detect-origin). On Railway, trust X-Forwarded-* from the
// proxy when NEXTAUTH_URL is unset or still points at localhost.
if (process.env.NODE_ENV === "production") {
  const u = process.env.NEXTAUTH_URL ?? "";
  if (!u || /localhost|127\.0\.0\.1/i.test(u)) {
    process.env.AUTH_TRUST_HOST ??= "true";
  }
}
import bcrypt from "bcryptjs";
import { connectDb } from "@/lib/db";
import { UserModel } from "@/lib/models/User";
import { getBranchBySlug } from "@/lib/api/branch";
import type { UserRole } from "@/types";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
        branchSlug: { label: "Branch", type: "text" },
        mode: { label: "Mode", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) return null;
        await connectDb();

        const mode = credentials.mode || "branch";
        const username = credentials.username.trim().toLowerCase();
        const user = await UserModel.findOne({ username })
          .select("username password role branchId assignedTables")
          .lean();
        if (!user) return null;
        const ok = await bcrypt.compare(credentials.password, user.password);
        if (!ok) return null;

        if (mode === "super") {
          if (user.role !== "SUPER_ADMIN") return null;
          return {
            id: String(user._id),
            name: user.username,
            email: `${user.username}@local`,
            role: user.role as UserRole,
            branchId: null,
            branchSlug: null,
            assignedTables: [] as number[],
          };
        }

        const slug = credentials.branchSlug?.trim();
        if (!slug) return null;
        const branch = await getBranchBySlug(slug);
        if (!branch) return null;
        if (user.role === "SUPER_ADMIN") {
          return {
            id: String(user._id),
            name: user.username,
            email: `${user.username}@local`,
            role: user.role as UserRole,
            branchId: String(branch._id),
            branchSlug: branch.slug,
            assignedTables: [] as number[],
          };
        }
        if (!user.branchId || String(user.branchId) !== String(branch._id)) return null;

        return {
          id: String(user._id),
          name: user.username,
          email: `${user.username}@local`,
          role: user.role as UserRole,
          branchId: String(branch._id),
          branchSlug: branch.slug,
          assignedTables: user.assignedTables || [],
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as {
          id: string;
          role: UserRole;
          branchId: string | null;
          branchSlug: string | null;
          assignedTables: number[];
        };
        token.sub = u.id;
        token.role = u.role;
        token.branchId = u.branchId;
        token.branchSlug = u.branchSlug;
        token.assignedTables = u.assignedTables;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.role = (token.role as UserRole) || "WAITER";
        session.user.branchId = (token.branchId as string | null) ?? null;
        session.user.branchSlug = (token.branchSlug as string | null) ?? null;
        session.user.assignedTables = (token.assignedTables as number[]) || [];
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
