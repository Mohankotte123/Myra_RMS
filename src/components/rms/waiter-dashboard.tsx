"use client";

import { useCallback, useEffect, useMemo, useOptimistic, useState, useTransition } from "react";
import Fuse from "fuse.js";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { CATEGORY_ORDER } from "@/lib/constants";
import type { BranchMeta, MenuItem, Order } from "@/types/rms";

type CartMap = Record<string, { name: string; price: number; qty: number }>;

const statusColor: Record<string, string> = {
  AVAILABLE: "bg-blue-100 border-blue-300",
  OCCUPIED: "bg-red-100 border-red-300",
  READY: "bg-green-100 border-green-300",
};

export function WaiterDashboard({
  branch,
  menuItems,
  activeOrders,
}: {
  branch: BranchMeta;
  menuItems: MenuItem[];
  activeOrders: Order[];
}) {
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [category, setCategory] = useState(CATEGORY_ORDER[0]);
  const [query, setQuery] = useState("");
  const [orders, setOrders] = useState(activeOrders);
  const [pollError, setPollError] = useState("");
  const [isPending, startTransition] = useTransition();

  const [cart, setCart] = useState<CartMap>({});
  const [optimisticCart, setOptimisticCart] = useOptimistic(
    cart,
    (state: CartMap, action: { item: MenuItem; delta: number }) => {
      const next = { ...state };
      const prev = next[action.item._id];
      const qty = Math.max(0, (prev?.qty || 0) + action.delta);
      if (!qty) {
        delete next[action.item._id];
      } else {
        next[action.item._id] = { name: action.item.name, price: action.item.price, qty };
      }
      return next;
    },
  );

  const fuse = useMemo(
    () =>
      new Fuse(menuItems, {
        keys: ["name", "category"],
        threshold: 0.32,
      }),
    [menuItems],
  );

  const filteredItems = useMemo(() => {
    const source = query.trim() ? fuse.search(query).map((m) => m.item) : menuItems;
    return source.filter((item) => item.category === category);
  }, [query, category, menuItems, fuse]);

  const tableStatus = useMemo(() => {
    const map = new Map<number, "AVAILABLE" | "OCCUPIED" | "READY">();
    for (let i = 1; i <= branch.tableCount; i += 1) map.set(i, "AVAILABLE");
    for (const order of orders) {
      if (order.status === "READY") map.set(order.tableNumber, "READY");
      else if (order.status !== "PAID") map.set(order.tableNumber, "OCCUPIED");
    }
    return map;
  }, [orders, branch.tableCount]);

  const refreshOrders = useCallback(async () => {
    try {
      const response = await fetch(`/api/${branch.slug}/orders`, { cache: "no-store" });
      if (!response.ok) throw new Error("Failed to fetch orders.");
      const freshOrders = await response.json();
      setOrders(
        freshOrders.map((o: Order) => ({
          ...o,
          _id: String(o._id),
          branchId: String(o.branchId),
        })),
      );
      setPollError("");
    } catch {
      setPollError("Order sync failed. Tap retry.");
    }
  }, [branch.slug]);

  useEffect(() => {
    refreshOrders();
    const poll = setInterval(refreshOrders, 10000);
    return () => clearInterval(poll);
  }, [refreshOrders]);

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
      if (!response.ok) throw new Error();
      setCart({});
      toast.success(`Order sent for Table ${selectedTable}`);
      await refreshOrders();
    } catch {
      toast.error("Failed to send order. Please retry.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl p-4 pb-24">
      <header className="sticky top-0 z-30 rounded-xl border bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold">{branch.name}</h2>
        <div className="mt-2 flex gap-2 text-xs">
          <span className="rounded bg-blue-100 px-2 py-1">Blue: Available</span>
          <span className="rounded bg-red-100 px-2 py-1">Red: Occupied/Cooking</span>
          <span className="rounded bg-green-100 px-2 py-1">Green: Ready</span>
        </div>
      </header>

      <section className="mt-4">
        {pollError ? (
          <div className="mb-3 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-700">
            <span>{pollError}</span>
            <button onClick={refreshOrders} className="rounded border border-red-300 px-2 py-1">
              Retry
            </button>
          </div>
        ) : null}
        <h3 className="mb-2 text-sm font-medium">Tables</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: branch.tableCount }, (_, idx) => idx + 1).map((table) => (
            <button
              key={table}
              onClick={() => setSelectedTable(table)}
              className={`min-h-20 rounded-xl border p-3 text-left ${
                statusColor[tableStatus.get(table) || "AVAILABLE"]
              } ${selectedTable === table ? "ring-2 ring-slate-700" : ""}`}
            >
              <p className="text-xs">Table</p>
              <p className="text-2xl font-bold">{table}</p>
            </button>
          ))}
        </div>
      </section>

      {selectedTable ? (
        <section className="mt-4 rounded-xl border bg-white p-3">
          <div className="sticky top-20 z-20 rounded-lg border bg-white p-2">
            <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                placeholder="Search menu..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full text-sm outline-none"
              />
            </div>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
              {CATEGORY_ORDER.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-xs ${
                    c === category ? "bg-slate-900 text-white" : "bg-slate-100"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 grid gap-2">
            {filteredItems.map((item) => (
              <div key={item._id} className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="font-medium">{item.name}</p>
                  <p className="text-xs text-muted-foreground">Rs. {item.price}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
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
                    className="h-9 w-9 rounded-lg border text-xl"
                  >
                    -
                  </button>
                  <span className="w-6 text-center text-sm">{optimisticCart[item._id]?.qty || 0}</span>
                  <button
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
                    className="h-9 w-9 rounded-lg border text-xl"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white p-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">View Order</p>
            <p className="font-semibold">Rs. {total.toFixed(2)}</p>
          </div>
          <button
            onClick={sendToKitchen}
            disabled={!selectedTable || !total || isPending}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            Send to Kitchen
          </button>
        </div>
      </div>
    </div>
  );
}
