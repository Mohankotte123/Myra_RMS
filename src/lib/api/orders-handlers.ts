import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { Types } from "mongoose";
import { authOptions } from "@/lib/auth/options";
import { canAccessBranch, canPostOrders, requireSession } from "@/lib/auth/guards";
import { getBranchBySlug } from "@/lib/api/branch";
import { connectDb } from "@/lib/db";
import { OrderModel } from "@/lib/models/Order";
import { serializeOrderSession } from "@/lib/order-session-utils";
import { serializeOrdersWithWaiterNames } from "@/lib/api/order-serialize";
import { publishBranchOrderEvent } from "@/lib/realtime/branch-order-events";
import { ORDER_SESSION_API_SELECT } from "@/lib/constants/order-session-fields";
import type { UserRole } from "@/types";

type OrderLean = Parameters<typeof serializeOrderSession>[0];

async function branchFromSlug(branchSlug: string) {
  const branch = await getBranchBySlug(branchSlug);
  if (!branch) return null;
  return branch;
}

export async function handleOrdersGet(branchSlug: string) {
  await connectDb();
  const session = await requireSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const branch = await branchFromSlug(branchSlug);
  if (!branch) return NextResponse.json({ error: "Branch not found." }, { status: 404 });
  const role = session.user.role as UserRole;
  if (!canAccessBranch(role, session.user.branchSlug, branchSlug)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const filter: Record<string, unknown> = { branchId: branch._id, isPaid: false };
  if (role === "WAITER" && session.user.assignedTables?.length) {
    filter.tableNumber = { $in: session.user.assignedTables };
  }

  const docs = await OrderModel.find(filter)
    .select(ORDER_SESSION_API_SELECT)
    .sort({ updatedAt: -1 })
    .lean();
  const listMode = role === "KITCHEN" || role === "WAITER" ? "list" : "full";
  const payload = await serializeOrdersWithWaiterNames(docs as OrderLean[], listMode);
  return NextResponse.json(payload);
}

export async function handleOrdersPost(branchSlug: string, body: { tableNumber?: number; items?: unknown[] }) {
  await connectDb();
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const role = session.user.role as UserRole;
  if (!canPostOrders(role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const branch = await branchFromSlug(branchSlug);
  if (!branch) return NextResponse.json({ error: "Branch not found." }, { status: 404 });
  if (!canAccessBranch(role, session.user.branchSlug, branchSlug)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const tableNumber = body.tableNumber;
  const items = body.items;
  if (typeof tableNumber !== "number" || !Array.isArray(items) || !items.length) {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  if (role === "WAITER" && session.user.assignedTables?.length) {
    if (!session.user.assignedTables.includes(tableNumber)) {
      return NextResponse.json({ error: "Table not assigned to you." }, { status: 403 });
    }
  }

  const waiterId = new Types.ObjectId(session.user.id);
  const existing = await OrderModel.findOne({
    branchId: branch._id,
    tableNumber,
    isPaid: false,
  }).select(ORDER_SESSION_API_SELECT);

  if (existing) {
    const ownerMatches = existing.waiterId.equals(waiterId);
    const managerOverride = role === "BRANCH_ADMIN" || role === "SUPER_ADMIN";
    if (role === "WAITER" && !ownerMatches) {
      return NextResponse.json(
        {
          error:
            "This table is being served by another waiter. Orders stay with them until the bill is paid and the table is free.",
        },
        { status: 403 },
      );
    }
    if (!ownerMatches && !managerOverride) {
      return NextResponse.json(
        { error: "Only the serving waiter or a branch admin can add rounds to this table." },
        { status: 403 },
      );
    }
    existing.rounds.push({
      items: items as { name: string; price: number; qty: number }[],
      kitchenStatus: "PENDING",
    });
    await existing.save();
    const fresh = await OrderModel.findById(existing._id).select(ORDER_SESSION_API_SELECT).lean();
    const [out] = await serializeOrdersWithWaiterNames([fresh as OrderLean], "list");
    publishBranchOrderEvent(String(branch._id));
    return NextResponse.json(out);
  }

  const created = await OrderModel.create({
    tableNumber,
    branchId: branch._id,
    waiterId,
    isPaid: false,
    rounds: [{ items, kitchenStatus: "PENDING" }],
  });
  const lean = await OrderModel.findById(created._id).select(ORDER_SESSION_API_SELECT).lean();
  const [createdOut] = await serializeOrdersWithWaiterNames([lean as OrderLean], "list");
  publishBranchOrderEvent(String(branch._id));
  return NextResponse.json(createdOut, {
    status: 201,
  });
}
