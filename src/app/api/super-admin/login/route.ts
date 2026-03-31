import { NextResponse } from "next/server";

const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || "admin123";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { password } = await req.json();
  if (password !== SUPER_ADMIN_PASSWORD) {
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set("myra_super_admin", "ok", {
    httpOnly: true,
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return response;
}
