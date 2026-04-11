import { handleOrdersGet, handleOrdersPost } from "@/lib/api/orders-handlers";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { branchSlug: string } },
) {
  return handleOrdersGet(params.branchSlug);
}

export async function POST(
  req: Request,
  { params }: { params: { branchSlug: string } },
) {
  const body = await req.json();
  return handleOrdersPost(params.branchSlug, body);
}
