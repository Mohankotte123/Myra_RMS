import { NextResponse } from "next/server";
import { Types } from "mongoose";
import {
  canAccessBranch,
  canManageKitchen,
  requireSession,
} from "@/lib/auth/guards";
import { getBranchBySlug } from "@/lib/api/branch";
import { connectDb } from "@/lib/db";
import { OrderModel } from "@/lib/models/Order";
import { serializeOrdersWithWaiterNames } from "@/lib/api/order-serialize";
import { publishBranchOrderEvent } from "@/lib/realtime/branch-order-events";
import { serializeOrderSession } from "@/lib/order-session-utils";
import { ORDER_SESSION_API_SELECT } from "@/lib/constants/order-session-fields";
import type { KitchenRoundStatus, UserRole } from "@/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const preferredRegion = "bom1";

const ALLOWED: KitchenRoundStatus[] = ["PENDING", "COOKING", "READY", "SERVED"];

export async function PATCH(
  req: Request,
  { params }: { params: { branchSlug: string; orderId: string; roundId: string } },
) {
  await connectDb();
  const session = await requireSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const role = session.user.role as UserRole;
  if (!canManageKitchen(role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return NextResponse.json({ error: "Branch not found." }, { status: 404 });
  if (!canAccessBranch(role, session.user.branchSlug, params.branchSlug)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const kitchenStatus = body.kitchenStatus as KitchenRoundStatus;
  if (!ALLOWED.includes(kitchenStatus)) {
    return NextResponse.json({ error: "Invalid kitchenStatus." }, { status: 400 });
  }

  const oid = new Types.ObjectId(params.orderId);
  const rid = new Types.ObjectId(params.roundId);

  const result = await OrderModel.updateOne(
    { _id: oid, branchId: branch._id, isPaid: false },
    { $set: { "rounds.$[r].kitchenStatus": kitchenStatus } },
    { arrayFilters: [{ "r._id": rid }] },
  );

  if (result.matchedCount === 0) {
    return NextResponse.json({ error: "Session or round not found." }, { status: 404 });
  }

  const fresh = await OrderModel.findById(oid).select(ORDER_SESSION_API_SELECT).lean();
  if (!fresh) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const [out] = await serializeOrdersWithWaiterNames(
    [fresh as Parameters<typeof serializeOrderSession>[0]],
    "list",
  );
  publishBranchOrderEvent(String(branch._id));
  return NextResponse.json(out);
}
