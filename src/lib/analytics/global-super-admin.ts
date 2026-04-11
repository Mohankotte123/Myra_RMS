import { Types } from "mongoose";
import { BranchModel } from "@/lib/models/Branch";
import { OrderModel } from "@/lib/models/Order";
import { UserModel } from "@/lib/models/User";
import { serializeOrderSession } from "@/lib/order-session-utils";

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfWeek() {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Full analytics slice for one branch (super admin). */
export type BranchAnalyticsDetail = {
  branchId: string;
  name: string;
  slug: string;
  lifetimeRevenue: number;
  todayRevenue: number;
  weekRevenue: number;
  paidSessionsCount: number;
  openSessions: number;
  kitchenBacklog: number;
  avgTicketLifetime: number;
  sessionsOpenedToday: number;
  hourlyToday: { hour: number; count: number }[];
  topItems: { name: string; qty: number; revenue: number }[];
  staffCount: number;
};

/** @deprecated Use BranchAnalyticsDetail */
export type BranchRevenueRow = BranchAnalyticsDetail;

export type GlobalSuperAdminMetrics = {
  totalLifetimeRevenue: number;
  totalTodayRevenue: number;
  totalWeekRevenue: number;
  paidSessionsAllTime: number;
  openSessionsGlobal: number;
  kitchenBacklogGlobal: number;
  avgTicketAllTime: number;
  sessionsOpenedToday: number;
  hourlyToday: { hour: number; count: number }[];
  topItems: { name: string; qty: number; revenue: number }[];
  branches: BranchAnalyticsDetail[];
  activeStaffCount: number;
};

function countKitchenBacklog(docs: { rounds?: { kitchenStatus: string }[] }[]) {
  let n = 0;
  for (const d of docs) {
    for (const r of d.rounds || []) {
      if (r.kitchenStatus === "PENDING" || r.kitchenStatus === "COOKING") n += 1;
    }
  }
  return n;
}

function hourlyFromCounts(counts: number[]) {
  return counts.map((count, hour) => ({ hour, count }));
}

export async function getGlobalSuperAdminMetrics(): Promise<GlobalSuperAdminMetrics> {
  const today = startOfToday();
  const weekStart = startOfWeek();

  const branches = await BranchModel.find().lean();

  const sessionsTodayAll = await OrderModel.find({ createdAt: { $gte: today } })
    .select("branchId createdAt")
    .lean();

  const hourlyGlobal = Array.from({ length: 24 }, () => 0);
  const todayByBranch = new Map<string, { count: number; hourly: number[] }>();
  for (const b of branches) {
    todayByBranch.set(String(b._id), { count: 0, hourly: Array(24).fill(0) });
  }
  for (const d of sessionsTodayAll) {
    const h = new Date(d.createdAt).getHours();
    hourlyGlobal[h] += 1;
    const id = String(d.branchId);
    const agg = todayByBranch.get(id);
    if (agg) {
      agg.count += 1;
      agg.hourly[h] += 1;
    }
  }

  const staffRows = await UserModel.find({
    role: { $in: ["WAITER", "KITCHEN", "BRANCH_ADMIN"] },
  })
    .select("branchId")
    .lean();
  const staffByBranch = new Map<string, number>();
  for (const u of staffRows) {
    if (!u.branchId) continue;
    const id = String(u.branchId);
    staffByBranch.set(id, (staffByBranch.get(id) || 0) + 1);
  }

  const itemMap = new Map<string, { qty: number; revenue: number }>();
  const branchItemMaps = new Map<string, Map<string, { qty: number; revenue: number }>>();
  for (const b of branches) {
    branchItemMaps.set(String(b._id), new Map());
  }

  const branchRows: BranchAnalyticsDetail[] = [];
  let totalLifetime = 0;
  let totalToday = 0;
  let totalWeek = 0;
  let paidCount = 0;
  let openGlobal = 0;
  let backlogGlobal = 0;

  for (const b of branches) {
    const bid = b._id as Types.ObjectId;
    const bidStr = String(bid);
    const paidAll = await OrderModel.find({ branchId: bid, isPaid: true }).lean();
    const lifetime = paidAll.reduce(
      (acc, d) => acc + serializeOrderSession(d as Parameters<typeof serializeOrderSession>[0]).total,
      0,
    );
    const bItemMap = branchItemMaps.get(bidStr)!;
    for (const d of paidAll) {
      const s = serializeOrderSession(d as Parameters<typeof serializeOrderSession>[0]);
      for (const line of s.aggregatedItems ?? []) {
        const key = line.name;
        const prev = itemMap.get(key) || { qty: 0, revenue: 0 };
        itemMap.set(key, {
          qty: prev.qty + line.qty,
          revenue: prev.revenue + line.qty * line.price,
        });
        const prevB = bItemMap.get(key) || { qty: 0, revenue: 0 };
        bItemMap.set(key, {
          qty: prevB.qty + line.qty,
          revenue: prevB.revenue + line.qty * line.price,
        });
      }
    }

    const paidToday = paidAll.filter((d) => new Date(d.updatedAt) >= today);
    const paidWeek = paidAll.filter((d) => new Date(d.updatedAt) >= weekStart);
    const todayRev = paidToday.reduce(
      (acc, d) => acc + serializeOrderSession(d as Parameters<typeof serializeOrderSession>[0]).total,
      0,
    );
    const weekRev = paidWeek.reduce(
      (acc, d) => acc + serializeOrderSession(d as Parameters<typeof serializeOrderSession>[0]).total,
      0,
    );

    const openDocs = await OrderModel.find({ branchId: bid, isPaid: false }).lean();
    const open = openDocs.length;
    const backlog = countKitchenBacklog(openDocs);

    const todayAgg = todayByBranch.get(bidStr) || { count: 0, hourly: Array(24).fill(0) };
    const branchTopItems = Array.from(bItemMap.entries())
      .map(([name, v]) => ({ name, qty: v.qty, revenue: v.revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);

    const paidN = paidAll.length;
    const avgTicketBranch = paidN > 0 ? lifetime / paidN : 0;

    branchRows.push({
      branchId: bidStr,
      name: b.name,
      slug: b.slug,
      lifetimeRevenue: lifetime,
      todayRevenue: todayRev,
      weekRevenue: weekRev,
      paidSessionsCount: paidN,
      openSessions: open,
      kitchenBacklog: backlog,
      avgTicketLifetime: avgTicketBranch,
      sessionsOpenedToday: todayAgg.count,
      hourlyToday: hourlyFromCounts(todayAgg.hourly),
      topItems: branchTopItems,
      staffCount: staffByBranch.get(bidStr) || 0,
    });

    totalLifetime += lifetime;
    totalToday += todayRev;
    totalWeek += weekRev;
    paidCount += paidN;
    openGlobal += open;
    backlogGlobal += backlog;
  }

  const topItems = Array.from(itemMap.entries())
    .map(([name, v]) => ({ name, qty: v.qty, revenue: v.revenue }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);

  const activeStaffCount = staffRows.length;

  const avgTicket = paidCount > 0 ? totalLifetime / paidCount : 0;

  return {
    totalLifetimeRevenue: totalLifetime,
    totalTodayRevenue: totalToday,
    totalWeekRevenue: totalWeek,
    paidSessionsAllTime: paidCount,
    openSessionsGlobal: openGlobal,
    kitchenBacklogGlobal: backlogGlobal,
    avgTicketAllTime: avgTicket,
    sessionsOpenedToday: sessionsTodayAll.length,
    hourlyToday: hourlyFromCounts(hourlyGlobal),
    topItems,
    branches: branchRows.sort((a, b) => b.lifetimeRevenue - a.lifetimeRevenue),
    activeStaffCount,
  };
}
