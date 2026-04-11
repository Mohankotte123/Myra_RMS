"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { OrderSession } from "@/types";

export function BillingManager({
  branchSlug,
  initialSessions,
}: {
  branchSlug: string;
  initialSessions: OrderSession[];
}) {
  const [sessions, setSessions] = useState(initialSessions);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [selectedTable, setSelectedTable] = useState<number | null>(
    initialSessions[0]?.tableNumber ?? null,
  );

  const tableSessions = useMemo(
    () =>
      selectedTable != null
        ? sessions.filter((s) => s.tableNumber === selectedTable && !s.isPaid)
        : [],
    [sessions, selectedTable],
  );

  async function markPaid(orderId: string) {
    try {
      setLoadingId(orderId);
      const response = await fetch(`/api/${branchSlug}/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPaid: true }),
      });
      if (!response.ok) throw new Error();
      setSessions((prev) => prev.filter((s) => s._id !== orderId));
      toast.success("Session marked paid.");
    } catch {
      toast.error("Unable to mark paid.");
    } finally {
      setLoadingId(null);
    }
  }

  const uniqueTables = Array.from(new Set(sessions.map((s) => s.tableNumber))).sort((a, b) => a - b);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-amber-500/20 bg-stone-900/70 p-5 shadow-lg backdrop-blur-sm">
        <p className="mb-3 text-sm font-medium text-amber-100">Select table</p>
        <div className="flex flex-wrap gap-2">
          {uniqueTables.map((table) => (
            <button
              key={table}
              type="button"
              onClick={() => setSelectedTable(table)}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                selectedTable === table
                  ? "bg-gradient-to-r from-amber-500 to-yellow-400 text-stone-950 shadow-md"
                  : "border border-stone-600 bg-stone-950/60 text-stone-200"
              }`}
            >
              Table {table}
            </button>
          ))}
        </div>
      </div>

      {tableSessions.map((session) => (
        <article
          key={session._id}
          className="rounded-2xl border border-amber-500/15 bg-stone-900/80 p-5 shadow-lg backdrop-blur-sm"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-amber-50">Table {session.tableNumber}</h2>
              <p className="text-xs text-stone-400">
                {session.rounds.length} round{session.rounds.length !== 1 ? "s" : ""} · All items combined below
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/${branchSlug}/admin/billing/${session._id}`}
                className="rounded-xl border border-amber-500/40 px-4 py-2 text-xs font-medium text-amber-100"
              >
                Generate bill
              </Link>
              <button
                type="button"
                onClick={() => markPaid(session._id)}
                disabled={loadingId === session._id}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {loadingId === session._id ? "Updating…" : "Mark paid"}
              </button>
            </div>
          </div>
          <div className="mt-4 space-y-2 border-t border-stone-700/80 pt-4">
            {(session.aggregatedItems ?? []).map((item, idx) => (
              <div key={`${item.name}-${idx}`} className="flex justify-between text-sm text-stone-200">
                <span>
                  {item.name} × {item.qty}
                </span>
                <span>Rs. {(item.qty * item.price).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1 border-t border-stone-700/80 pt-4 text-sm text-stone-300">
            <div className="flex justify-between">
              <span>Sub total</span>
              <span>Rs. {(session.subTotal ?? 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>GST (5%)</span>
              <span>Rs. {(session.tax ?? 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold text-amber-50">
              <span>Total</span>
              <span>Rs. {(session.total ?? 0).toFixed(2)}</span>
            </div>
          </div>
        </article>
      ))}

      {!tableSessions.length ? (
        <p className="rounded-2xl border border-dashed border-stone-600 bg-stone-900/40 p-6 text-center text-sm text-stone-400">
          No open session for this table.
        </p>
      ) : null}
    </div>
  );
}
