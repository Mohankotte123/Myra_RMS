"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

export function BranchNav({ branchSlug }: { branchSlug: string }) {
  const { data } = useSession();
  const role = data?.user?.role;
  const isAdmin = role === "BRANCH_ADMIN" || role === "SUPER_ADMIN";
  const canWaiter = role === "WAITER" || role === "BRANCH_ADMIN" || role === "SUPER_ADMIN";
  const canKitchen = role === "KITCHEN" || role === "BRANCH_ADMIN" || role === "SUPER_ADMIN";

  const link =
    "rounded-xl border border-stone-600 bg-stone-950/60 px-3 py-2 text-xs font-medium text-stone-200 transition hover:border-amber-500/40 hover:text-amber-100 sm:text-sm";

  return (
    <nav className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-amber-500/20 bg-stone-900/70 p-3 shadow-lg backdrop-blur-sm">
      {canWaiter ? (
        <>
          <Link href={`/${branchSlug}/waiter/dashboard`} className={link}>
            Waiter hub
          </Link>
          <Link href={`/${branchSlug}/waiter`} className={link}>
            Floor
          </Link>
        </>
      ) : null}
      {canKitchen ? (
        <>
          <Link href={`/${branchSlug}/kitchen/dashboard`} className={link}>
            Kitchen hub
          </Link>
          <Link href={`/${branchSlug}/kitchen`} className={link}>
            Live KDS
          </Link>
        </>
      ) : null}
      {isAdmin ? (
        <>
          <Link href={`/${branchSlug}/admin/dashboard`} className={link}>
            Command
          </Link>
          <Link href={`/${branchSlug}/admin/billing`} className={link}>
            Billing
          </Link>
          <Link
            href={`/${branchSlug}/admin/staff`}
            className="rounded-xl border border-amber-500/30 bg-amber-950/30 px-3 py-2 text-xs font-medium text-amber-100 sm:text-sm"
          >
            Staff
          </Link>
        </>
      ) : null}
      <Link href="/" className={`${link} text-stone-500`}>
        Branches
      </Link>
      <button
        type="button"
        onClick={() =>
          void signOut({ redirect: false }).then(() => {
            window.location.assign(`/${branchSlug}/login`);
          })
        }
        className="ml-auto rounded-xl border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs font-medium text-red-200 sm:text-sm"
      >
        Sign out
      </button>
    </nav>
  );
}
