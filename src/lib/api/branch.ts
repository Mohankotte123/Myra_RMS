import { unstable_cache } from "next/cache";
import { connectDb } from "@/lib/db";
import { BranchModel } from "@/lib/models/Branch";

/** Stale-while-revalidate: branch metadata changes rarely vs orders. */
export const getBranchBySlug = unstable_cache(
  async (slug: string) => {
    await connectDb();
    return BranchModel.findOne({ slug })
      .select("name slug location gst logo tableCount")
      .lean();
  },
  ["branch-by-slug"],
  { revalidate: 300 },
);
