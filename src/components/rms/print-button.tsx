"use client";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="rounded border px-3 py-1 text-xs">
      Print
    </button>
  );
}
