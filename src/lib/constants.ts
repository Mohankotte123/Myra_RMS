import type { Category } from "@/types/rms";

export const BRANCH_SLUGS = ["myra-branch-1", "myra-branch-2"] as const;
export const DEFAULT_TABLE_COUNT = 7;
export const GST_RATE = 0.05;
export const ORDER_STALE_MINUTES = 20;

export const CATEGORY_ORDER: Category[] = [
  "Starters",
  "Sea Food",
  "Curries",
  "Rotis",
  "Rice Items",
  "Drinks",
  "Soups",
];
