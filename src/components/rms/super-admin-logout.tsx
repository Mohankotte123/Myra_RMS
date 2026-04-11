"use client";

import { signOut } from "next-auth/react";

export function SuperAdminLogout() {
  return (
    <button
      type="button"
      onClick={() =>
        void signOut({ redirect: false }).then(() => {
          window.location.assign("/super-admin/login");
        })
      }
      className="rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-2 text-sm font-medium text-red-200"
    >
      Sign out
    </button>
  );
}
