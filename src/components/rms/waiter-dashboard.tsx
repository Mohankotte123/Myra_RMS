"use client";

import { useCallback, useEffect, useMemo, useOptimistic, useState, useTransition } from "react";
import Fuse from "fuse.js";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { CATEGORY_ORDER } from "@/lib/constants";
import { attachBranchOrdersStream } from "@/lib/realtime/branch-orders-stream-client";
import { countRoundsByKitchenStatus } from "@/lib/order-session-utils";
import type { BranchMeta, MenuItem } from "@/types/rms";
import type { KitchenRoundStatus, OrderSession, UserRole } from "@/types";

type CartMap = Record<string, { name: string; price: number; qty: number }>;

const statusColor: Record<string, string> = {
  AVAILABLE: "border-sky-500/40 bg-sky-950/40",
  OCCUPIED: "border-red-500/50 bg-red-950/30",
  READY: "border-emerald-500/50 bg-emerald-950/40",
  BILLING: "border-amber-500/50 bg-amber-950/30",
  /** Another waiter owns the open session on this table */
  HELD_BY_OTHER: "border-violet-500/50 bg-violet-950/35",
};

function tableVisual(
  session: OrderSession | undefined,
  ctx: { currentUserId: string; userRole: UserRole },
): keyof typeof statusColor {
  if (!session || session.isPaid) return "AVAILABLE";
  const heldByOther =
    ctx.userRole === "WAITER" && !!ctx.currentUserId && session.waiterId !== ctx.currentUserId;
  if (heldByOther) return "HELD_BY_OTHER";
  const { inKitchen, ready } = countRoundsByKitchenStatus(session);
  if (inKitchen > 0) return "OCCUPIED";
  const allServed =
    session.rounds.length > 0 && session.rounds.every((r) => r.kitchenStatus === "SERVED");
  if (allServed) return "BILLING";
  if (ready > 0) return "READY";
  return "OCCUPIED";
}

function roundStatusTone(s: KitchenRoundStatus) {
  if (s === "READY") return "text-emerald-300";
  if (s === "PENDING" || s === "COOKING") return "text-amber-200";
  if (s === "SERVED") return "text-stone-500";
  return "text-stone-400";
}

export function WaiterDashboard({
  branch,
  menuItems,
  activeSessions,
  visibleTables,
  currentUserId,
  userRole,
}: {
  branch: BranchMeta;
  menuItems: MenuItem[];
  activeSessions: OrderSession[];
  visibleTables: number[];
  currentUserId: string;
  userRole: UserRole;
}) {
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [category, setCategory] = useState(CATEGORY_ORDER[0]);
  const [query, setQuery] = useState("");
  /** Fuse is built only after the user focuses search or types — avoids indexing cost on initial load. */
  const [fuseSearchEnabled, setFuseSearchEnabled] = useState(false);
  const [sessions, setSessions] = useState(activeSessions);
  const [pollError, setPollError] = useState("");
  const [isPending, startTransition] = useTransition();

  const [cart, setCart] = useState<CartMap>({});
  const [optimisticCart, setOptimisticCart] = useOptimistic(
    cart,
    (state: CartMap, action: { item: MenuItem; delta: number }) => {
      const next = { ...state };
      const prev = next[action.item._id];
      const qty = Math.max(0, (prev?.qty || 0) + action.delta);
      if (!qty) delete next[action.item._id];
      else next[action.item._id] = { name: action.item.name, price: action.item.price, qty };
      return next;
    },
  );

  const fuse = useMemo(() => {
    if (!fuseSearchEnabled) return null;
    return new Fuse(menuItems, {
      keys: ["name", "category"],
      threshold: 0.32,
    });
  }, [fuseSearchEnabled, menuItems]);

  const activateMenuSearch = useCallback(() => {
    setFuseSearchEnabled(true);
  }, []);

  const filteredItems = useMemo(() => {
    const q = query.trim();
    const source =
      q && fuse ? fuse.search(q).map((m) => m.item) : menuItems;
    return source.filter((item) => item.category === category);
  }, [query, category, menuItems, fuse]);

  const sessionByTable = useMemo(() => {
    const m = new Map<number, OrderSession>();
    for (const s of sessions) {
      if (!s.isPaid) m.set(s.tableNumber, s);
    }
    return m;
  }, [sessions]);

  const selectedSession = selectedTable ? sessionByTable.get(selectedTable) : undefined;
  const selectedHeldByOther =
    userRole === "WAITER" &&
    !!currentUserId &&
    !!selectedSession &&
    !selectedSession.isPaid &&
    selectedSession.waiterId !== currentUserId;

  const refreshOrders = useCallback(async () => {
    try {
      const response = await fetch(`/api/${branch.slug}/orders`, { cache: "no-store" });
      if (!response.ok) throw new Error("Failed to fetch orders.");
      const freshOrders = (await response.json()) as OrderSession[];
      setSessions(
        freshOrders.map((o) => ({
          ...o,
          _id: String(o._id),
          branchId: String(o.branchId),
          waiterId: String(o.waiterId),
          waiterUsername: o.waiterUsername,
        })),
      );
      setPollError("");
    } catch {
      setPollError("Order sync failed. Tap retry.");
    }
  }, [branch.slug]);

  useEffect(() => {
    refreshOrders();
    const detachStream = attachBranchOrdersStream(branch.slug, refreshOrders);
    const poll = setInterval(refreshOrders, 45000);
    return () => {
      detachStream();
      clearInterval(poll);
    };
  }, [branch.slug, refreshOrders]);

  const total = Object.values(optimisticCart).reduce((acc, item) => acc + item.qty * item.price, 0);

  async function sendToKitchen() {
    if (!selectedTable || !Object.keys(optimisticCart).length) return;
    const items = Object.values(optimisticCart).map(({ name, price, qty }) => ({ name, price, qty }));

    try {
      const response = await fetch(`/api/${branch.slug}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableNumber: selectedTable, items }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Request failed.");
      }
      setCart({});
      toast.success(`Round sent · Table ${selectedTable}`);
      await refreshOrders();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to send order. Please retry.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl pb-28">
      <header className="sticky top-0 z-30 rounded-2xl border border-amber-500/20 bg-stone-900/90 p-5 shadow-xl backdrop-blur-md">
        <h2 className="text-xl font-semibold tracking-tight text-amber-50">{branch.name}</h2>
        <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-medium uppercase tracking-wide text-stone-400">
          <span className="rounded-full border border-sky-500/30 bg-sky-950/50 px-2 py-1 text-sky-200">
            Open
          </span>
          <span className="rounded-full border border-red-500/30 bg-red-950/40 px-2 py-1 text-red-200">
            In kitchen
          </span>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-950/40 px-2 py-1 text-emerald-200">
            All caught up
          </span>
          <span className="rounded-full border border-amber-500/30 bg-amber-950/40 px-2 py-1 text-amber-200">
            Bill
          </span>
          <span className="rounded-full border border-violet-500/30 bg-violet-950/40 px-2 py-1 text-violet-200">
            Other server
          </span>
        </div>
        <p className="mt-3 max-w-xl text-[11px] leading-relaxed text-stone-500">
          Table colour follows the <strong className="text-stone-400">slowest</strong> open round: if anything is still
          pending or cooking, the tile stays <span className="text-red-300/90">In kitchen</span> even when an earlier
          round is already ready. Pickup badges show how many rounds are waiting on you.
        </p>
      </header>

      <section className="mt-5">
        {pollError ? (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
            <span>{pollError}</span>
            <button
              type="button"
              onClick={refreshOrders}
              className="rounded-lg border border-red-400/50 px-3 py-1"
            >
              Retry
            </button>
          </div>
        ) : null}
        <h3 className="mb-3 text-sm font-semibold text-amber-100/90">Your tables</h3>
        {visibleTables.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-stone-600 bg-stone-900/50 p-8 text-center text-sm text-stone-400">
            No tables assigned. Ask a branch admin to assign tables in Staff Management.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {visibleTables.map((table) => {
              const sess = sessionByTable.get(table);
              const visual = tableVisual(sess, { currentUserId, userRole });
              const heldByOther =
                userRole === "WAITER" &&
                !!currentUserId &&
                sess &&
                !sess.isPaid &&
                sess.waiterId !== currentUserId;
              const rc = sess && !heldByOther ? countRoundsByKitchenStatus(sess) : null;
              const pickupReady = rc && rc.ready > 0;
              const kitchenBusy = rc && rc.inKitchen > 0;
              return (
                <button
                  key={table}
                  type="button"
                  onClick={() => setSelectedTable(table)}
                  className={`relative min-h-[5.5rem] rounded-2xl border-2 p-4 text-left shadow-lg transition ring-offset-2 ring-offset-stone-950 ${
                    statusColor[visual]
                  } ${selectedTable === table ? "ring-2 ring-amber-400" : ""}`}
                >
                  {heldByOther ? (
                    <span className="absolute right-2 top-2 max-w-[9rem] truncate rounded-full bg-violet-700/90 px-2 py-0.5 text-[9px] font-semibold text-violet-50 shadow">
                      @{sess?.waiterUsername || "waiter"}
                    </span>
                  ) : kitchenBusy && rc ? (
                    <span className="absolute right-2 top-2 rounded-full bg-red-700/90 px-2 py-0.5 text-[9px] font-bold text-red-50 shadow">
                      {rc.inKitchen} in kitchen
                    </span>
                  ) : pickupReady && rc ? (
                    <span className="absolute right-2 top-2 rounded-full bg-emerald-600/90 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                      🔔 {rc.ready} pickup
                    </span>
                  ) : null}
                  <p className="text-[10px] font-medium uppercase tracking-wider text-stone-400">Table</p>
                  <p className="text-3xl font-bold text-stone-50">{table}</p>
                  {heldByOther ? (
                    <p className="mt-1 text-[10px] leading-tight text-violet-200/90">In use · bill open</p>
                  ) : rc && rc.total > 0 ? (
                    <p className="mt-1.5 flex flex-wrap gap-1 text-[9px] font-medium leading-tight text-stone-300/95">
                      {kitchenBusy ? (
                        <span className="rounded bg-red-950/60 px-1.5 py-0.5 text-red-100/95">
                          Kitchen {rc.pending} new · {rc.cooking} cooking
                        </span>
                      ) : null}
                      {pickupReady ? (
                        <span className="rounded bg-emerald-950/50 px-1.5 py-0.5 text-emerald-100/95">
                          {rc.ready} ready to serve
                        </span>
                      ) : null}
                      {rc.served > 0 ? (
                        <span className="rounded bg-stone-800/80 px-1.5 py-0.5 text-stone-500">
                          {rc.served} served
                        </span>
                      ) : null}
                    </p>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {selectedTable ? (
        <section className="mt-5 rounded-2xl border border-amber-500/15 bg-stone-900/70 p-4 shadow-xl backdrop-blur-sm">
          {selectedHeldByOther ? (
            <div className="mb-4 rounded-xl border border-violet-500/40 bg-violet-950/30 p-4 text-sm text-violet-100">
              <p className="font-semibold text-violet-50">Table {selectedTable} is locked</p>
              <p className="mt-1 text-violet-200/90">
                It is being served by{" "}
                <span className="font-medium text-white">
                  @{selectedSession?.waiterUsername || "another waiter"}
                </span>
                . You cannot add rounds here until that session is paid and cleared.
              </p>
            </div>
          ) : null}
          {!selectedHeldByOther ? (
            <>
              {selectedSession && selectedSession.rounds.length > 0 ? (
                <div className="mb-4 rounded-xl border border-amber-500/25 bg-stone-950/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-200/80">
                    Table {selectedTable} · rounds
                  </p>
                  <ul className="mt-2 space-y-2">
                    {selectedSession.rounds.map((r, idx) => (
                      <li
                        key={r._id}
                        className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-800/80 pb-2 text-sm last:border-0 last:pb-0"
                      >
                        <div>
                          <span className="font-medium text-stone-100">Round {idx + 1}</span>
                          <span className="ml-2 text-xs text-stone-500">
                            {r.items.reduce((a, i) => a + i.qty, 0)} items
                          </span>
                        </div>
                        <span
                          className={`text-xs font-semibold uppercase tracking-wide ${roundStatusTone(r.kitchenStatus)}`}
                        >
                          {r.kitchenStatus}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="sticky top-24 z-20 space-y-3 rounded-xl border border-stone-700/80 bg-stone-950/80 p-3">
                <div className="flex items-center gap-2 rounded-xl border border-stone-600 bg-stone-950 px-3 py-2.5">
                  <Search className="h-4 w-4 text-amber-500/70" />
                  <input
                    placeholder="Search menu…"
                    value={query}
                    onFocus={activateMenuSearch}
                    onChange={(e) => {
                      activateMenuSearch();
                      setQuery(e.target.value);
                    }}
                    className="w-full bg-transparent text-sm text-stone-100 outline-none placeholder:text-stone-500"
                  />
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {CATEGORY_ORDER.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCategory(c)}
                      className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-medium ${
                        c === category
                          ? "bg-gradient-to-r from-amber-500 to-yellow-400 text-stone-950 shadow"
                          : "border border-stone-600 bg-stone-900 text-stone-300"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-4 grid gap-2">
                {filteredItems.map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center justify-between rounded-xl border border-stone-700/80 bg-stone-950/50 p-3"
                  >
                    <div>
                      <p className="font-medium text-stone-100">{item.name}</p>
                      <p className="text-xs text-amber-200/70">Rs. {item.price}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setOptimisticCart({ item, delta: -1 });
                          startTransition(() =>
                            setCart((prev) => {
                              const next = { ...prev };
                              const qty = Math.max(0, (next[item._id]?.qty || 0) - 1);
                              if (!qty) delete next[item._id];
                              else next[item._id] = { name: item.name, price: item.price, qty };
                              return next;
                            }),
                          );
                        }}
                        className="h-10 w-10 rounded-xl border border-stone-600 text-xl text-stone-200"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-sm font-semibold text-amber-100">
                        {optimisticCart[item._id]?.qty || 0}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setOptimisticCart({ item, delta: 1 });
                          startTransition(() =>
                            setCart((prev) => ({
                              ...prev,
                              [item._id]: {
                                name: item.name,
                                price: item.price,
                                qty: (prev[item._id]?.qty || 0) + 1,
                              },
                            })),
                          );
                        }}
                        className="h-10 w-10 rounded-xl border border-amber-500/50 bg-amber-500/10 text-xl font-medium text-amber-200"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </section>
      ) : null}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-amber-500/20 bg-stone-950/95 p-4 shadow-2xl backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wide text-stone-500">This round</p>
            <p className="text-lg font-semibold text-amber-50">Rs. {total.toFixed(2)}</p>
          </div>
          <button
            type="button"
            onClick={sendToKitchen}
            disabled={!selectedTable || !total || isPending || selectedHeldByOther}
            className="rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 px-6 py-3 text-sm font-bold text-stone-950 shadow-lg disabled:opacity-40"
          >
            Send to kitchen
          </button>
        </div>
      </div>
    </div>
  );
}
