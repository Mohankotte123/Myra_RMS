import { NextResponse } from "next/server";
import { getBranchBySlug } from "@/lib/api/branch";
import { getMenuLeanForBranch } from "@/lib/api/menu-cached";
import { connectDb } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const preferredRegion = "bom1";

export async function GET(
  _req: Request,
  { params }: { params: { branchSlug: string } },
) {
  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return NextResponse.json({ error: "Branch not found." }, { status: 404 });

  const menu = await getMenuLeanForBranch(String(branch._id));
  return NextResponse.json(menu, {
    headers: {
      "Cache-Control": "private, max-age=60, stale-while-revalidate=120",
    },
  });
}
