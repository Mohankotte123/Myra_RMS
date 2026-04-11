import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { BranchModel } from "@/lib/models/Branch";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const preferredRegion = "bom1";

export async function GET() {
  await connectDb();
  const branches = await BranchModel.find()
    .select("name slug location gst logo tableCount")
    .sort({ name: 1 })
    .lean();
  return NextResponse.json(branches);
}
