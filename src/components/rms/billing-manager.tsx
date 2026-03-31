"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { Order } from "@/types/rms";

export function BillingManager({
  branchSlug,
  initialOrders,
}: {
  branchSlug: string;
  initialOrders: Order[];
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [loadingOrderId, setLoadingOrderId] = useState<string | null>(null);
  const [selectedTable, setSelectedTable] = useState<number | null>(
    initialOrders[0]?.tableNumber ?? null,
  );

  const tableOrders = useMemo(
    () =>
      selectedTable
        ? orders.filter((o) => o.tableNumber === selectedTable && ["READY", "SERVED"].includes(o.status))
        : [],
    [orders, selectedTable],
  );

  async function markPaid(orderId: string) {
    try {
      setLoadingOrderId(orderId);
      const response = await fetch(`/api/${branchSlug}/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "PAID" }),
      });
      if (!response.ok) throw new Error();
      setOrders((prev) => prev.filter((o) => o._id !== orderId));
      toast.success("Order marked as PAID");
    } catch {
      toast.error("Unable to mark paid. Please retry.");
    } finally {
      setLoadingOrderId(null);
    }
  }

  const uniqueTables = Array.from(new Set(orders.map((o) => o.tableNumber))).sort((a, b) => a - b);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-white p-4">
        <p className="mb-2 text-sm font-medium">Select Table</p>
        <div className="flex flex-wrap gap-2">
          {uniqueTables.map((table) => (
            <button
              key={table}
              onClick={() => setSelectedTable(table)}
              className={`rounded px-3 py-1 text-sm ${
                selectedTable === table ? "bg-slate-900 text-white" : "bg-slate-100"
              }`}
            >
              Table {table}
            </button>
          ))}
        </div>
      </div>

      {tableOrders.map((order) => (
        <article key={order._id} className="rounded-lg border bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">
              Table {order.tableNumber} - {order.status}
            </h2>
            <div className="flex gap-2">
              <Link
                href={`/${branchSlug}/admin/billing/${order._id}`}
                className="rounded border px-3 py-1 text-xs"
              >
                Generate Bill
              </Link>
              <button
                onClick={() => markPaid(order._id)}
                disabled={loadingOrderId === order._id}
                className="rounded bg-emerald-600 px-3 py-1 text-xs text-white"
              >
                {loadingOrderId === order._id ? "Updating..." : "Mark Paid"}
              </button>
            </div>
          </div>
          <p className="mt-2 text-sm">Sub Total: Rs. {order.subTotal.toFixed(2)}</p>
          <p className="text-sm">GST (5%): Rs. {order.tax.toFixed(2)}</p>
          <p className="font-semibold">Total: Rs. {order.total.toFixed(2)}</p>
        </article>
      ))}

      {!tableOrders.length ? (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          No ready or served orders for selected table.
        </p>
      ) : null}
    </div>
  );
}
