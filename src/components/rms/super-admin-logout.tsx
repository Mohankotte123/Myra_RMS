"use client";

import { useRouter } from "next/navigation";

export function SuperAdminLogout() {
  const router = useRouter();

  async function logout() {
    await fetch("/api/super-admin/logout", { method: "POST" });
    router.push("/super-admin/login");
    router.refresh();
  }

  return (
    <button onClick={logout} className="rounded border bg-white px-3 py-1 text-sm">
      Logout
    </button>
  );
}
