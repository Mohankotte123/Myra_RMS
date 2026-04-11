"use client";

import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

export function BranchLoginForm({ branchSlug, branchName }: { branchSlug: string; branchName: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || `/${branchSlug}/home`;
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await signIn("credentials", {
      username: username.trim().toLowerCase(),
      password,
      branchSlug,
      mode: "branch",
      redirect: false,
    });
    setLoading(false);
    if (res?.error) {
      toast.error("Invalid credentials or branch access.");
      return;
    }
    toast.success(`Welcome to ${branchName}`);
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border border-amber-500/30 bg-stone-900/80 p-6 shadow-xl backdrop-blur-md"
    >
      <h1 className="text-xl font-semibold tracking-tight text-amber-100">{branchName}</h1>
      <p className="text-sm text-stone-400">Staff sign in</p>
      <input
        type="text"
        autoComplete="username"
        placeholder="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        className="w-full rounded-xl border border-stone-600 bg-stone-950/80 px-4 py-3 text-sm text-stone-100 outline-none ring-amber-500/40 focus:ring-2"
      />
      <input
        type="password"
        autoComplete="current-password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="w-full rounded-xl border border-stone-600 bg-stone-950/80 px-4 py-3 text-sm text-stone-100 outline-none ring-amber-500/40 focus:ring-2"
      />
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 py-3 text-sm font-semibold text-stone-950 shadow-lg disabled:opacity-50"
      >
        {loading ? "Signing in…" : "Enter"}
      </button>
    </form>
  );
}
