/**
 * In-process pub/sub for order changes, keyed by branch ObjectId string.
 * SSE handlers subscribe; REST handlers publish after writes.
 *
 * **Production note:** With multiple Node processes or serverless instances, subscribers
 * and publishers may not share memory. Use Redis Pub/Sub (or a managed realtime service)
 * with the same `branchId` channel naming when you scale horizontally.
 */

type OrderEvent = { type: "orders" };

type Listener = (event: OrderEvent) => void;

declare global {
  // eslint-disable-next-line no-var
  var __myraBranchOrderListeners: Map<string, Set<Listener>> | undefined;
}

function listenersMap(): Map<string, Set<Listener>> {
  if (!globalThis.__myraBranchOrderListeners) {
    globalThis.__myraBranchOrderListeners = new Map();
  }
  return globalThis.__myraBranchOrderListeners;
}

/** Notify all SSE connections for this branch only (tenant isolation). */
export function publishBranchOrderEvent(branchIdHex: string, event: OrderEvent = { type: "orders" }) {
  const set = listenersMap().get(branchIdHex);
  if (!set?.size) return;
  for (const fn of set) {
    try {
      fn(event);
    } catch {
      /* ignore subscriber errors */
    }
  }
}

export function subscribeBranchOrderEvents(branchIdHex: string, fn: Listener): () => void {
  const map = listenersMap();
  let set = map.get(branchIdHex);
  if (!set) {
    set = new Set();
    map.set(branchIdHex, set);
  }
  set.add(fn);
  return () => {
    set!.delete(fn);
    if (set!.size === 0) map.delete(branchIdHex);
  };
}
