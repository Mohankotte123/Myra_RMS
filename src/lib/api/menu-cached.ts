import { unstable_cache } from "next/cache";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { MenuModel } from "@/lib/models/Menu";

/** Menu changes infrequently; cache reduces DB load under concurrent reads. */
export const getMenuLeanForBranch = unstable_cache(
  async (branchIdHex: string) => {
    await connectDb();
    return MenuModel.find({ branchId: new Types.ObjectId(branchIdHex) })
      .sort({ category: 1, name: 1 })
      .select("name price category isVeg branchId")
      .lean();
  },
  ["menu-by-branch"],
  { revalidate: 120 },
);
