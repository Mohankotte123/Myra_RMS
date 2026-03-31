"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ORDER_STALE_MINUTES } from "@/lib/constants";
import type { Order, OrderStatus } from "@/types/rms";

function isStale(createdAt: string) {
  return Date.now() - new Date(createdAt).getTime() > ORDER_STALE_MINUTES * 60 * 1000;
}

export function KitchenBoard({
  branchSlug,
  initialOrders,
}: {
  branchSlug: string;
  initialOrders: Order[];
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [pollError, setPollError] = useState("");

  const refreshOrders = useCallback(async () => {
    try {
      const response = await fetch(`/api/${branchSlug}/orders`, { cache: "no-store" });
      if (!response.ok) throw new Error();
      const fresh = await response.json();
      setOrders(
        fresh.map((o: Order) => ({
          ...o,
          _id: String(o._id),
          branchId: String(o.branchId),
        })),
      );
      setPollError("");
    } catch {
      setPollError("Live sync failed. Retry to refresh KDS.");
    }
  }, [branchSlug]);

  useEffect(() => {
    refreshOrders();
    const poll = setInterval(refreshOrders, 10000);
    return () => clearInterval(poll);
  }, [refreshOrders]);

  const groups = {
    PENDING: orders.filter((o) => o.status === "PENDING"),
    COOKING: orders.filter((o) => o.status === "COOKING"),
    READY: orders.filter((o) => o.status === "READY"),
  };

  async function moveStatus(orderId: string, status: OrderStatus) {
    try {
      const response = await fetch(`/api/${branchSlug}/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error();
      setOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, status } : o)));
      toast.success(`Order moved to ${status}`);
    } catch {
      toast.error("Failed to update order status.");
    }
  }

  return (
    <div>
      {pollError ? (
        <div className="mb-3 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-700">
          <span>{pollError}</span>
          <button onClick={refreshOrders} className="rounded border border-red-300 px-2 py-1">
            Retry
          </button>
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-3">
        {(["PENDING", "COOKING", "READY"] as const).map((column) => (
          <section key={column} className="rounded-xl border bg-white p-3">
            <h2 className="mb-2 font-semibold">{column === "PENDING" ? "New Orders" : column}</h2>
            <div className="space-y-2">
              {groups[column].map((o) => (
                <article
                  key={String(o._id)}
                  className={`rounded-lg border p-3 ${isStale(o.createdAt) ? "border-red-500" : ""}`}
                >
                  <p className="font-medium">Table {o.tableNumber}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(o.createdAt).toLocaleTimeString()}
                  </p>
                  <ul className="mt-2 text-sm">
                    {o.items.map((i, idx) => (
                      <li key={`${i.name}-${idx}`}>{`${i.name} x ${i.qty}`}</li>
                    ))}
                  </ul>
                  <div className="mt-3 flex gap-2">
                    {o.status === "PENDING" ? (
                      <button
                        onClick={() => moveStatus(o._id, "COOKING")}
                        className="rounded bg-amber-500 px-2 py-1 text-xs text-white"
                      >
                        Start Cooking
                      </button>
                    ) : null}
                    {o.status === "COOKING" ? (
                      <button
                        onClick={() => moveStatus(o._id, "READY")}
                        className="rounded bg-emerald-600 px-2 py-1 text-xs text-white"
                      >
                        Mark Ready
                      </button>
                    ) : null}
                    {o.status === "READY" ? (
                      <button
                        onClick={() => moveStatus(o._id, "SERVED")}
                        className="rounded bg-sky-600 px-2 py-1 text-xs text-white"
                      >
                        Mark Served
                      </button>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
