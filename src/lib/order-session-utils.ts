import { GST_RATE } from "@/lib/constants";
import type { OrderItem, OrderRound, OrderSession } from "@/types";

export function aggregateSessionItems(rounds: { items: OrderItem[] }[]): OrderItem[] {
  const map = new Map<string, { name: string; price: number; qty: number }>();
  for (const round of rounds) {
    for (const item of round.items || []) {
      const key = `${item.name}::${item.price}`;
      const prev = map.get(key);
      if (prev) map.set(key, { ...prev, qty: prev.qty + item.qty });
      else map.set(key, { name: item.name, price: item.price, qty: item.qty });
    }
  }
  return Array.from(map.values());
}

export function computeBillTotals(items: OrderItem[]) {
  const subTotal = items.reduce((acc, item) => acc + item.qty * item.price, 0);
  const tax = Number((subTotal * GST_RATE).toFixed(2));
  const total = Number((subTotal + tax).toFixed(2));
  return { subTotal, tax, total };
}

export function serializeOrderSession(doc: {
  _id: unknown;
  tableNumber: number;
  branchId: unknown;
  waiterId: unknown;
  rounds: Array<{
    _id: unknown;
    items: OrderItem[];
    kitchenStatus: string;
    createdAt?: Date;
    updatedAt?: Date;
  }>;
  isPaid: boolean;
  createdAt: Date;
  updatedAt: Date;
}): OrderSession {
  const rounds: OrderRound[] = (doc.rounds || []).map((r) => ({
    _id: String(r._id),
    items: r.items,
    kitchenStatus: r.kitchenStatus as OrderRound["kitchenStatus"],
    createdAt: r.createdAt?.toISOString() || new Date().toISOString(),
    updatedAt: r.updatedAt?.toISOString() || new Date().toISOString(),
  }));
  const allItems = aggregateSessionItems(doc.rounds || []);
  const { subTotal, tax, total } = computeBillTotals(allItems);
  return {
    _id: String(doc._id),
    tableNumber: doc.tableNumber,
    branchId: String(doc.branchId),
    waiterId: String(doc.waiterId),
    rounds,
    isPaid: doc.isPaid,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
    subTotal,
    tax,
    total,
    aggregatedItems: allItems,
  };
}

/** Same as full session but omits bill aggregates (smaller JSON for waiter / KDS lists). */
export function serializeOrderSessionList(
  doc: Parameters<typeof serializeOrderSession>[0],
): OrderSession {
  const rounds: OrderRound[] = (doc.rounds || []).map((r) => ({
    _id: String(r._id),
    items: r.items,
    kitchenStatus: r.kitchenStatus as OrderRound["kitchenStatus"],
    createdAt: r.createdAt?.toISOString() || new Date().toISOString(),
    updatedAt: r.updatedAt?.toISOString() || new Date().toISOString(),
  }));
  return {
    _id: String(doc._id),
    tableNumber: doc.tableNumber,
    branchId: String(doc.branchId),
    waiterId: String(doc.waiterId),
    rounds,
    isPaid: doc.isPaid,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function sessionHasReadyRound(session: { rounds: { kitchenStatus: string }[] }) {
  return session.rounds?.some((r) => r.kitchenStatus === "READY") ?? false;
}

/** Per-round counts for one session (table). */
export function countRoundsByKitchenStatus(session: { rounds: { kitchenStatus: string }[] }) {
  const rounds = session.rounds || [];
  let pending = 0;
  let cooking = 0;
  let ready = 0;
  let served = 0;
  for (const r of rounds) {
    if (r.kitchenStatus === "PENDING") pending += 1;
    else if (r.kitchenStatus === "COOKING") cooking += 1;
    else if (r.kitchenStatus === "READY") ready += 1;
    else if (r.kitchenStatus === "SERVED") served += 1;
  }
  return {
    pending,
    cooking,
    ready,
    served,
    /** Rounds still with the kitchen (not yet served). */
    inKitchen: pending + cooking,
    total: rounds.length,
  };
}

/**
 * True when at least one round is ready for pickup while others are still pending/cooking.
 * Table tile should stay "in kitchen" until nothing is pending/cooking, even if some rounds are ready.
 */
export function sessionHasSplitKitchenAttention(session: { rounds: { kitchenStatus: string }[] }) {
  const c = countRoundsByKitchenStatus(session);
  return c.ready > 0 && c.inKitchen > 0;
}

export function sessionIsActiveKitchen(session: { rounds: { kitchenStatus: string }[] }) {
  return session.rounds?.some((r) => ["PENDING", "COOKING", "READY"].includes(r.kitchenStatus)) ?? false;
}
