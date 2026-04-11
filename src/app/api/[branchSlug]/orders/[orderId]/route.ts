import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { canAccessBranch, requireSession } from "@/lib/auth/guards";
import { getBranchBySlug } from "@/lib/api/branch";
import { connectDb } from "@/lib/db";
import { OrderModel } from "@/lib/models/Order";
import { serializeOrdersWithWaiterNames } from "@/lib/api/order-serialize";
import { publishBranchOrderEvent } from "@/lib/realtime/branch-order-events";
import { serializeOrderSession } from "@/lib/order-session-utils";
import { ORDER_SESSION_API_SELECT } from "@/lib/constants/order-session-fields";
import type { UserRole } from "@/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const preferredRegion = "bom1";

export async function PATCH(
  req: Request,
  { params }: { params: { branchSlug: string; orderId: string } },
) {
  await connectDb();
  const session = await requireSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const role = session.user.role as UserRole;
  if (role !== "BRANCH_ADMIN" && role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return NextResponse.json({ error: "Branch not found." }, { status: 404 });
  if (!canAccessBranch(role, session.user.branchSlug, params.branchSlug)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  if (body.isPaid !== true) {
    return NextResponse.json({ error: "Only isPaid: true is supported." }, { status: 400 });
  }

  const updated = await OrderModel.findOneAndUpdate(
    { _id: new Types.ObjectId(params.orderId), branchId: branch._id, isPaid: false },
    { isPaid: true },
    { new: true },
  )
    .select(ORDER_SESSION_API_SELECT)
    .lean();

  if (!updated) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  const [out] = await serializeOrdersWithWaiterNames(
    [updated as Parameters<typeof serializeOrderSession>[0]],
    "list",
  );
  publishBranchOrderEvent(String(branch._id));
  return NextResponse.json(out);
}
