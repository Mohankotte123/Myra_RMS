"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ORDER_STALE_MINUTES } from "@/lib/constants";
import { attachBranchOrdersStream } from "@/lib/realtime/branch-orders-stream-client";
import type { KitchenRoundStatus, OrderItem, OrderSession } from "@/types";

type Ticket = {
  orderId: string;
  roundId: string;
  tableNumber: number;
  roundIndex: number;
  waiterUsername?: string;
  items: OrderItem[];
  kitchenStatus: KitchenRoundStatus;
  createdAt: string;
};

function flatten(sessions: OrderSession[]): Ticket[] {
  const out: Ticket[] = [];
  for (const s of sessions) {
    s.rounds.forEach((r, idx) => {
      if (r.kitchenStatus === "SERVED") return;
      out.push({
        orderId: s._id,
        roundId: r._id,
        tableNumber: s.tableNumber,
        roundIndex: idx + 1,
        waiterUsername: s.waiterUsername,
        items: r.items,
        kitchenStatus: r.kitchenStatus,
        createdAt: r.createdAt,
      });
    });
  }
  return out;
}

function isStale(createdAt: string) {
  return Date.now() - new Date(createdAt).getTime() > ORDER_STALE_MINUTES * 60 * 1000;
}

export function KitchenBoard({
  branchSlug,
  initialSessions,
}: {
  branchSlug: string;
  initialSessions: OrderSession[];
}) {
  const [sessions, setSessions] = useState(initialSessions);
  const [pollError, setPollError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/${branchSlug}/orders`, { cache: "no-store" });
      if (!response.ok) throw new Error();
      const fresh = (await response.json()) as OrderSession[];
      setSessions(
        fresh.map((o) => ({
          ...o,
          _id: String(o._id),
          branchId: String(o.branchId),
          waiterId: String(o.waiterId),
          waiterUsername: o.waiterUsername,
        })),
      );
      setPollError("");
    } catch {
      setPollError("Live sync failed. Retry to refresh KDS.");
    }
  }, [branchSlug]);

  useEffect(() => {
    refresh();
    const detachStream = attachBranchOrdersStream(branchSlug, refresh);
    const poll = setInterval(refresh, 45000);
    return () => {
      detachStream();
      clearInterval(poll);
    };
  }, [branchSlug, refresh]);

  const tickets = useMemo(() => flatten(sessions), [sessions]);

  const groups = useMemo(
    () => ({
      PENDING: tickets.filter((t) => t.kitchenStatus === "PENDING"),
      COOKING: tickets.filter((t) => t.kitchenStatus === "COOKING"),
      READY: tickets.filter((t) => t.kitchenStatus === "READY"),
    }),
    [tickets],
  );

  async function moveRoundStatus(orderId: string, roundId: string, kitchenStatus: KitchenRoundStatus) {
    const snapshot = sessions;
    setSessions((prev) =>
      prev.map((s) =>
        s._id !== orderId
          ? s
          : {
              ...s,
              rounds: s.rounds.map((r) => (r._id === roundId ? { ...r, kitchenStatus } : r)),
            },
      ),
    );
    try {
      const response = await fetch(`/api/${branchSlug}/orders/${orderId}/rounds/${roundId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kitchenStatus }),
      });
      if (!response.ok) throw new Error();
      const updated = (await response.json()) as OrderSession;
      setSessions((prev) => prev.map((s) => (s._id === orderId ? updated : s)));
      toast.success(`Round → ${kitchenStatus}`);
    } catch {
      setSessions(snapshot);
      toast.error("Failed to update round.");
    }
  }

  return (
    <div>
      {pollError ? (
        <div className="mb-3 flex items-center justify-between rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-xs text-red-200">
          <span>{pollError}</span>
          <button
            type="button"
            onClick={refresh}
            className="rounded-lg border border-red-400/50 px-3 py-1 text-red-100"
          >
            Retry
          </button>
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-3">
        {(["PENDING", "COOKING", "READY"] as const).map((column) => (
          <section
            key={column}
            className="rounded-2xl border border-amber-500/20 bg-stone-900/60 p-4 shadow-lg backdrop-blur-sm"
          >
            <h2 className="mb-3 border-b border-amber-500/20 pb-2 text-sm font-semibold tracking-wide text-amber-100">
              {column === "PENDING" ? "New rounds" : column}
            </h2>
            <div className="space-y-3">
              {groups[column].map((t) => (
                <article
                  key={`${t.orderId}-${t.roundId}`}
                  className={`rounded-xl border bg-stone-950/60 p-3 ${
                    isStale(t.createdAt) ? "border-red-500 ring-1 ring-red-500/50" : "border-stone-700"
                  }`}
                >
                  <p className="font-semibold text-amber-50">
                    Table {t.tableNumber} · <span className="text-amber-200/80">Round {t.roundIndex}</span>
                  </p>
                  <p className="text-xs text-sky-200/90">
                    Waiter @{t.waiterUsername?.trim() || "—"}
                  </p>
                  <p className="text-xs text-stone-400">Round · {new Date(t.createdAt).toLocaleTimeString()}</p>
                  <ul className="mt-2 space-y-1 text-sm text-stone-200">
                    {t.items.map((i, idx) => (
                      <li key={`${i.name}-${idx}`}>
                        {i.name} × {i.qty}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {t.kitchenStatus === "PENDING" ? (
                      <button
                        type="button"
                        onClick={() => moveRoundStatus(t.orderId, t.roundId, "COOKING")}
                        className="rounded-lg bg-amber-600 px-2 py-1 text-xs font-medium text-stone-950"
                      >
                        Start cooking
                      </button>
                    ) : null}
                    {t.kitchenStatus === "COOKING" ? (
                      <button
                        type="button"
                        onClick={() => moveRoundStatus(t.orderId, t.roundId, "READY")}
                        className="rounded-lg bg-emerald-600 px-2 py-1 text-xs font-medium text-white"
                      >
                        Mark ready
                      </button>
                    ) : null}
                    {t.kitchenStatus === "READY" ? (
                      <button
                        type="button"
                        onClick={() => moveRoundStatus(t.orderId, t.roundId, "SERVED")}
                        className="rounded-lg bg-sky-600 px-2 py-1 text-xs font-medium text-white"
                      >
                        Mark served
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
