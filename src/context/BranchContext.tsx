"use client";

import { createContext, useContext } from "react";
import type { BranchMeta } from "@/types/rms";

const BranchContext = createContext<BranchMeta | null>(null);

export function BranchProvider({
  branch,
  children,
}: {
  branch: BranchMeta;
  children: React.ReactNode;
}) {
  return <BranchContext.Provider value={branch}>{children}</BranchContext.Provider>;
}

export function useBranch() {
  const branch = useContext(BranchContext);
  if (!branch) {
    throw new Error("useBranch must be used within BranchProvider.");
  }
  return branch;
}
