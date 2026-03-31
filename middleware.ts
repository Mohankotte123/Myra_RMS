import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { BRANCH_SLUGS } from "@/lib/constants";

const BRANCH_COOKIE = "myra_branch";
const SUPER_ADMIN_COOKIE = "myra_super_admin";
const STATIC_SKIP = ["/api", "/_next", "/favicon.ico"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/super-admin")) {
    if (pathname === "/super-admin/login") return NextResponse.next();
    const isAuth = request.cookies.get(SUPER_ADMIN_COOKIE)?.value === "ok";
    if (!isAuth) {
      return NextResponse.redirect(new URL("/super-admin/login", request.url));
    }
    return NextResponse.next();
  }

  if (STATIC_SKIP.some((segment) => pathname.startsWith(segment))) {
    return NextResponse.next();
  }

  if (pathname === "/") return NextResponse.next();

  const [_, maybeBranch] = pathname.split("/");
  if (BRANCH_SLUGS.includes(maybeBranch as (typeof BRANCH_SLUGS)[number])) {
    const response = NextResponse.next();
    response.cookies.set(BRANCH_COOKIE, maybeBranch, { path: "/" });
    return response;
  }

  const cookieBranch = request.cookies.get(BRANCH_COOKIE)?.value;
  const fallback = BRANCH_SLUGS.includes(cookieBranch as "chirala" | "bapatla")
    ? cookieBranch
    : "chirala";

  return NextResponse.redirect(new URL(`/${fallback}/waiter`, request.url));
}

export const config = {
  matcher: ["/((?!.*\\..*).*)"],
};
