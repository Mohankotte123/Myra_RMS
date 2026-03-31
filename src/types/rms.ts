export type Category =
  | "Starters"
  | "Sea Food"
  | "Curries"
  | "Rotis"
  | "Rice Items"
  | "Drinks"
  | "Soups";

export type OrderStatus =
  | "PENDING"
  | "COOKING"
  | "READY"
  | "SERVED"
  | "PAID";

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

export type Order = {
  _id: string;
  tableNumber: number;
  items: OrderItem[];
  status: OrderStatus;
  subTotal: number;
  tax: number;
  total: number;
  branchId: string;
  createdAt: string;
  updatedAt: string;
};
