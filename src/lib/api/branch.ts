import { BranchModel } from "@/lib/models/Branch";

export async function getBranchBySlug(slug: string) {
  return BranchModel.findOne({ slug }).lean();
}
