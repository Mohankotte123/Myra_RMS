"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-xl border border-amber-500/40 bg-amber-950/40 px-4 py-2 text-sm font-medium text-amber-100"
    >
      Print
    </button>
  );
}
