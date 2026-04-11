import type { Category, MenuItem, OrderItem } from "./rms";

export type { Category, MenuItem, OrderItem };

export type UserRole = "SUPER_ADMIN" | "BRANCH_ADMIN" | "WAITER" | "KITCHEN";

export type AppUser = {
  id: string;
  username: string;
  role: UserRole;
  branchId: string | null;
  branchSlug: string | null;
  assignedTables: number[];
};

/** Stored user (no password) — aligns with `User` model API responses. */
export type User = {
  _id: string;
  username: string;
  role: UserRole;
  branchId: string | null;
  assignedTables: number[];
};

export type KitchenRoundStatus = "PENDING" | "COOKING" | "READY" | "SERVED";

export type OrderRound = {
  _id: string;
  items: OrderItem[];
  kitchenStatus: KitchenRoundStatus;
  createdAt: string;
  updatedAt: string;
};

/** Session-based order: one document per table until paid; multiple kitchen rounds. */
export type OrderSession = {
  _id: string;
  tableNumber: number;
  branchId: string;
  waiterId: string;
  /** Present when loaded for floor / KDS / API list */
  waiterUsername?: string;
  rounds: OrderRound[];
  isPaid: boolean;
  createdAt: string;
  updatedAt: string;
  /** Computed for billing / detail APIs; omitted on lightweight list payloads */
  subTotal?: number;
  tax?: number;
  total?: number;
  aggregatedItems?: OrderItem[];
};
