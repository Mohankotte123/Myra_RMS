import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { handleOrdersGet, handleOrdersPost } from "@/lib/api/orders-handlers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const preferredRegion = "bom1";

export async function GET(req: NextRequest) {
  await connectDb();
  const branchSlug = req.nextUrl.searchParams.get("branchSlug");
  if (!branchSlug) {
    return NextResponse.json({ error: "branchSlug query parameter is required." }, { status: 400 });
  }
  return handleOrdersGet(branchSlug);
}

export async function POST(req: NextRequest) {
  await connectDb();
  const branchSlug = req.nextUrl.searchParams.get("branchSlug");
  if (!branchSlug) {
    return NextResponse.json({ error: "branchSlug query parameter is required." }, { status: 400 });
  }
  const body = await req.json();
  return handleOrdersPost(branchSlug, body);
}
