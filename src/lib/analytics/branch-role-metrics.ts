import { Types } from "mongoose";
import { OrderModel } from "@/lib/models/Order";
import { UserModel } from "@/lib/models/User";
import { serializeOrderSession } from "@/lib/order-session-utils";

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfMonth() {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

export async function getWaiterBranchMetrics(
  branchId: Types.ObjectId,
  opts: { tableFilter?: number[]; waiterUserId?: string },
) {
  const filter: Record<string, unknown> = { branchId, isPaid: false };
  if (opts.tableFilter?.length) filter.tableNumber = { $in: opts.tableFilter };
  if (opts.waiterUserId) filter.waiterId = new Types.ObjectId(opts.waiterUserId);

  const docs = await OrderModel.find(filter).lean();
  let openSessions = 0;
  let roundsPending = 0;
  let roundsCooking = 0;
  let roundsReady = 0;
  let openSubTotal = 0;

  for (const d of docs) {
    const s = serializeOrderSession(d as Parameters<typeof serializeOrderSession>[0]);
    openSessions += 1;
    openSubTotal += s.subTotal ?? 0;
    for (const r of s.rounds) {
      if (r.kitchenStatus === "PENDING") roundsPending += 1;
      if (r.kitchenStatus === "COOKING") roundsCooking += 1;
      if (r.kitchenStatus === "READY") roundsReady += 1;
    }
  }

  const branchSessionsToday = await OrderModel.countDocuments({
    branchId,
    createdAt: { $gte: startOfToday() },
  });

  const mySessionsToday = opts.waiterUserId
    ? await OrderModel.countDocuments({
        branchId,
        waiterId: new Types.ObjectId(opts.waiterUserId),
        createdAt: { $gte: startOfToday() },
      })
    : 0;

  return {
    openSessions,
    roundsPending,
    roundsCooking,
    roundsReady,
    openSubTotal,
    sessionsTodayMine: mySessionsToday,
    sessionsTodayBranch: branchSessionsToday,
  };
}

export async function getKitchenBranchMetrics(branchId: Types.ObjectId) {
  const unpaid = await OrderModel.find({ branchId, isPaid: false }).lean();
  let pending = 0;
  let cooking = 0;
  let ready = 0;
  let oldestPendingMs: number | null = null;
  const now = Date.now();

  for (const d of unpaid) {
    for (const r of d.rounds || []) {
      if (r.kitchenStatus === "PENDING") {
        pending += 1;
        const t = r.createdAt ? new Date(r.createdAt).getTime() : new Date(d.createdAt).getTime();
        const age = now - t;
        if (oldestPendingMs === null || age > oldestPendingMs) oldestPendingMs = age;
      }
      if (r.kitchenStatus === "COOKING") cooking += 1;
      if (r.kitchenStatus === "READY") ready += 1;
    }
  }

  return {
    openSessions: unpaid.length,
    pending,
    cooking,
    ready,
    backlog: pending + cooking,
    oldestPendingMinutes: oldestPendingMs != null ? Math.floor(oldestPendingMs / 60000) : null,
  };
}

export async function getBranchAdminMetrics(branchId: Types.ObjectId) {
  const today = startOfToday();
  const monthStart = startOfMonth();

  const paidToday = await OrderModel.find({
    branchId,
    isPaid: true,
    updatedAt: { $gte: today },
  }).lean();

  const paidMtd = await OrderModel.find({
    branchId,
    isPaid: true,
    updatedAt: { $gte: monthStart },
  }).lean();

  const openCount = await OrderModel.countDocuments({ branchId, isPaid: false });
  const staffCount = await UserModel.countDocuments({
    branchId,
    role: { $in: ["WAITER", "KITCHEN"] },
  });

  const revenueToday = paidToday.reduce(
    (acc, d) => acc + serializeOrderSession(d as Parameters<typeof serializeOrderSession>[0]).total,
    0,
  );
  const revenueMtd = paidMtd.reduce(
    (acc, d) => acc + serializeOrderSession(d as Parameters<typeof serializeOrderSession>[0]).total,
    0,
  );

  return {
    revenueToday,
    revenueMtd,
    paidCoversToday: paidToday.length,
    paidCoversMtd: paidMtd.length,
    openSessions: openCount,
    staffCount,
  };
}

/** Waiters in branch with table assignments (for floor roster). */
export async function getBranchWaiterTableAssignments(branchId: Types.ObjectId) {
  const waiters = await UserModel.find({ branchId, role: "WAITER" })
    .select("username assignedTables")
    .sort({ username: 1 })
    .lean();
  return waiters.map((w) => ({
    username: w.username as string,
    assignedTables: [...(w.assignedTables || [])].sort((a, b) => a - b),
  }));
}
