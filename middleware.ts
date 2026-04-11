import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { BRANCH_SLUGS } from "@/lib/constants";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const secret = process.env.NEXTAUTH_SECRET;

  if (
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    /\.[a-zA-Z0-9]+$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  if (pathname === "/") return NextResponse.next();

  if (pathname.startsWith("/super-admin")) {
    if (pathname === "/super-admin/login") return NextResponse.next();
    const token = await getToken({ req: request, secret });
    if (!token?.sub || token.role !== "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/super-admin/login", request.url));
    }
    return NextResponse.next();
  }

  const segments = pathname.split("/").filter(Boolean);
  const branch = segments[0];
  if (!BRANCH_SLUGS.includes(branch as (typeof BRANCH_SLUGS)[number])) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (segments[1] === "login") return NextResponse.next();

  const token = await getToken({ req: request, secret });
  if (!token?.sub) {
    const login = new URL(`/${branch}/login`, request.url);
    login.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(login);
  }

  const role = token.role as string;
  const slug = token.branchSlug as string | null;

  if (role !== "SUPER_ADMIN" && slug && slug !== branch) {
    return NextResponse.redirect(new URL(`/${slug}/home`, request.url));
  }

  const area = segments[1];
  if (area === "home") {
    return NextResponse.next();
  }
  if (area === "admin") {
    if (!["BRANCH_ADMIN", "SUPER_ADMIN"].includes(role)) {
      if (role === "WAITER")
        return NextResponse.redirect(new URL(`/${branch}/waiter/dashboard`, request.url));
      if (role === "KITCHEN")
        return NextResponse.redirect(new URL(`/${branch}/kitchen/dashboard`, request.url));
      return NextResponse.redirect(new URL(`/${branch}/home`, request.url));
    }
  }
  if (area === "waiter") {
    if (!["WAITER", "BRANCH_ADMIN", "SUPER_ADMIN"].includes(role)) {
      return NextResponse.redirect(new URL(`/${branch}/kitchen`, request.url));
    }
  }
  if (area === "kitchen") {
    if (!["KITCHEN", "BRANCH_ADMIN", "SUPER_ADMIN"].includes(role)) {
      return NextResponse.redirect(new URL(`/${branch}/waiter`, request.url));
    }
  }

  const response = NextResponse.next();
  response.cookies.set("myra_branch", branch, { path: "/" });
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
