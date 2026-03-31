import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { BranchModel } from "@/lib/models/Branch";

export const dynamic = "force-dynamic";

export async function GET() {
  await connectDb();
  const branches = await BranchModel.find().sort({ name: 1 }).lean();
  return NextResponse.json(branches);
}
