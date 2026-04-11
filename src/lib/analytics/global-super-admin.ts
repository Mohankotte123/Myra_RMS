import { connectDb } from "@/lib/db";
import { GST_RATE } from "@/lib/constants";
import { OrderModel } from "@/lib/models/Order";
import { UserModel } from "@/lib/models/User";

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

/** Super-admin dashboard: network-wide rollups only (computed in Atlas via aggregation). */
export type GlobalSuperAdminMetrics = {
  totalLifetimeRevenue: number;
  totalTodayRevenue: number;
  totalWeekRevenue: number;
  paidSessionsAllTime: number;
  openSessionsGlobal: number;
  kitchenBacklogGlobal: number;
  avgTicketAllTime: number;
  sessionsOpenedToday: number;
  activeStaffCount: number;
};

/** Matches `aggregateSessionItems` + `computeBillTotals` in `order-session-utils` (GST on subtotal). */
const subTotalFromRounds = {
  $reduce: {
    input: { $ifNull: ["$rounds", []] },
    initialValue: 0,
    in: {
      $add: [
        "$$value",
        {
          $reduce: {
            input: { $ifNull: ["$$this.items", []] },
            initialValue: 0,
            in: {
              $add: [
                "$$value",
                {
                  $multiply: [{ $ifNull: ["$$this.qty", 0] }, { $ifNull: ["$$this.price", 0] }],
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export async function getGlobalSuperAdminMetrics(): Promise<GlobalSuperAdminMetrics> {
  await connectDb();
  const today = startOfToday();
  const weekStart = startOfWeek();

  const facetRows = await OrderModel.aggregate<{
    paidRollup: {
      totalLifetimeRevenue: number;
      paidSessionsAllTime: number;
      totalTodayRevenue: number;
      totalWeekRevenue: number;
    }[];
    openRollup: { openSessionsGlobal: number; kitchenBacklogGlobal: number }[];
    sessionsToday: { sessionsOpenedToday: number }[];
  }>([
    {
      $facet: {
        paidRollup: [
          { $match: { isPaid: true } },
          { $addFields: { subTotal: subTotalFromRounds } },
          {
            $addFields: {
              tax: { $round: [{ $multiply: ["$subTotal", GST_RATE] }, 2] },
            },
          },
          {
            $addFields: {
              total: { $round: [{ $add: ["$subTotal", "$tax"] }, 2] },
            },
          },
          {
            $group: {
              _id: null,
              totalLifetimeRevenue: { $sum: "$total" },
              paidSessionsAllTime: { $sum: 1 },
              totalTodayRevenue: {
                $sum: { $cond: [{ $gte: ["$updatedAt", today] }, "$total", 0] },
              },
              totalWeekRevenue: {
                $sum: { $cond: [{ $gte: ["$updatedAt", weekStart] }, "$total", 0] },
              },
            },
          },
        ],
        openRollup: [
          { $match: { isPaid: false } },
          {
            $addFields: {
              kitchenBacklog: {
                $size: {
                  $filter: {
                    input: { $ifNull: ["$rounds", []] },
                    as: "r",
                    cond: { $in: ["$$r.kitchenStatus", ["PENDING", "COOKING"]] },
                  },
                },
              },
            },
          },
          {
            $group: {
              _id: null,
              openSessionsGlobal: { $sum: 1 },
              kitchenBacklogGlobal: { $sum: "$kitchenBacklog" },
            },
          },
        ],
        sessionsToday: [{ $match: { createdAt: { $gte: today } } }, { $count: "sessionsOpenedToday" }],
      },
    },
  ]);

  const facet = facetRows[0] ?? {
    paidRollup: [] as { totalLifetimeRevenue: number; paidSessionsAllTime: number; totalTodayRevenue: number; totalWeekRevenue: number }[],
    openRollup: [] as { openSessionsGlobal: number; kitchenBacklogGlobal: number }[],
    sessionsToday: [] as { sessionsOpenedToday: number }[],
  };

  const paid = facet.paidRollup[0];
  const open = facet.openRollup[0];
  const starts = facet.sessionsToday[0];

  const totalLifetimeRevenue = paid?.totalLifetimeRevenue ?? 0;
  const paidSessionsAllTime = paid?.paidSessionsAllTime ?? 0;
  const totalTodayRevenue = paid?.totalTodayRevenue ?? 0;
  const totalWeekRevenue = paid?.totalWeekRevenue ?? 0;

  const activeStaffCount = await UserModel.countDocuments({
    role: { $in: ["WAITER", "KITCHEN", "BRANCH_ADMIN"] },
  });

  const avgTicketAllTime =
    paidSessionsAllTime > 0 ? totalLifetimeRevenue / paidSessionsAllTime : 0;

  return {
    totalLifetimeRevenue,
    totalTodayRevenue,
    totalWeekRevenue,
    paidSessionsAllTime,
    openSessionsGlobal: open?.openSessionsGlobal ?? 0,
    kitchenBacklogGlobal: open?.kitchenBacklogGlobal ?? 0,
    avgTicketAllTime,
    sessionsOpenedToday: starts?.sessionsOpenedToday ?? 0,
    activeStaffCount,
  };
}
