import Link from "next/link";

export function BranchNav({ branchSlug }: { branchSlug: string }) {
  return (
    <nav className="mb-4 flex flex-wrap gap-2">
      <Link href={`/${branchSlug}/waiter`} className="rounded border bg-white px-3 py-1 text-sm">
        Waiter
      </Link>
      <Link href={`/${branchSlug}/kitchen`} className="rounded border bg-white px-3 py-1 text-sm">
        Kitchen
      </Link>
      <Link href={`/${branchSlug}/admin`} className="rounded border bg-white px-3 py-1 text-sm">
        Admin
      </Link>
      <Link href="/" className="rounded border bg-white px-3 py-1 text-sm">
        Switch Branch
      </Link>
    </nav>
  );
}
