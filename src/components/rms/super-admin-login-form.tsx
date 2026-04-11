"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

export function SuperAdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", {
      username: username.trim().toLowerCase(),
      password,
      mode: "super",
      redirect: false,
    });
    setLoading(false);
    if (res?.error) {
      setError("Invalid credentials");
      toast.error("Login failed");
      return;
    }
    toast.success("Welcome");
    router.push("/super-admin");
    router.refresh();
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border border-amber-500/30 bg-stone-900/90 p-6 shadow-2xl backdrop-blur-md"
    >
      <h1 className="text-xl font-semibold text-amber-50">Super admin</h1>
      <input
        type="text"
        autoComplete="username"
        placeholder="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        className="w-full rounded-xl border border-stone-600 bg-stone-950 px-4 py-3 text-sm text-stone-100 outline-none focus:ring-2 focus:ring-amber-500/40"
      />
      <input
        type="password"
        autoComplete="current-password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="w-full rounded-xl border border-stone-600 bg-stone-950 px-4 py-3 text-sm text-stone-100 outline-none focus:ring-2 focus:ring-amber-500/40"
      />
      {error ? <p className="text-xs text-red-400">{error}</p> : null}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 py-3 text-sm font-bold text-stone-950 disabled:opacity-50"
      >
        {loading ? "Signing in…" : "Enter console"}
      </button>
    </form>
  );
}
