import { notFound } from "next/navigation";
import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { BranchProvider } from "@/context/BranchContext";
import type { BranchMeta } from "@/types/rms";

export const dynamic = "force-dynamic";

export default async function BranchLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { branchSlug: string };
}) {
  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) notFound();

  const branchMeta: BranchMeta = {
    _id: String(branch._id),
    name: branch.name,
    slug: branch.slug,
    location: branch.location,
    gst: branch.gst,
    logo: branch.logo,
    tableCount: branch.tableCount,
  };

  return <BranchProvider branch={branchMeta}>{children}</BranchProvider>;
}
