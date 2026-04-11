import { connectDb } from "@/lib/db";
import { handleOrdersGet, handleOrdersPost } from "@/lib/api/orders-handlers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const preferredRegion = "bom1";

export async function GET(
  _req: Request,
  { params }: { params: { branchSlug: string } },
) {
  await connectDb();
  return handleOrdersGet(params.branchSlug);
}

export async function POST(
  req: Request,
  { params }: { params: { branchSlug: string } },
) {
  await connectDb();
  const body = await req.json();
  return handleOrdersPost(params.branchSlug, body);
}
