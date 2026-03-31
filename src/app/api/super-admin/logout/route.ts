import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set("myra_super_admin", "", { path: "/", maxAge: 0 });
  return response;
}
