export type Category =
  | "Starters"
  | "Sea Food"
  | "Curries"
  | "Rotis"
  | "Rice Items"
  | "Drinks"
  | "Soups";

export type BranchMeta = {
  _id: string;
  name: string;
  slug: string;
  location: string;
  gst: number;
  tableCount: number;
  logo?: string;
};

export type MenuItem = {
  _id: string;
  name: string;
  price: number;
  category: Category;
  isVeg: boolean;
  branchId: string;
};

export type OrderItem = {
  name: string;
  price: number;
  qty: number;
};

