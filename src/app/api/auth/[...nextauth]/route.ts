import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth/options";

export const runtime = "nodejs";
export const preferredRegion = "bom1";

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
