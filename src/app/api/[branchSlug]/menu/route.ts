import { NextResponse } from "next/server";
import { getBranchBySlug } from "@/lib/api/branch";
import { getMenuLeanForBranch } from "@/lib/api/menu-cached";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { branchSlug: string } },
) {
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return NextResponse.json({ error: "Branch not found." }, { status: 404 });

  const menu = await getMenuLeanForBranch(String(branch._id));
  return NextResponse.json(menu, {
    headers: {
      "Cache-Control": "private, max-age=60, stale-while-revalidate=120",
    },
  });
}
