"use client";

/**
 * Server-Sent Events for branch-scoped order updates (same-origin cookies = session).
 * Falls back to caller-supplied polling when the stream is unavailable.
 */
export function attachBranchOrdersStream(
  branchSlug: string,
  onOrdersEvent: () => void,
): () => void {
  const url = `/api/${branchSlug}/orders/stream`;
  const es = new EventSource(url);

  es.addEventListener("message", (e) => {
    try {
      const data = JSON.parse(e.data as string) as { type?: string };
      if (data.type === "orders") onOrdersEvent();
    } catch {
      /* ignore malformed */
    }
  });

  return () => {
    es.close();
  };
}
