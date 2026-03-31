import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { MenuModel } from "@/lib/models/Menu";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { branchSlug: string } },
) {
  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return NextResponse.json({ error: "Branch not found." }, { status: 404 });

  const menu = await MenuModel.find({ branchId: branch._id }).sort({ category: 1, name: 1 }).lean();
  return NextResponse.json(menu);
}
