import { Types } from "mongoose";
import { UserModel } from "@/lib/models/User";
import { serializeOrderSession, serializeOrderSessionList } from "@/lib/order-session-utils";
import type { OrderSession } from "@/types";

type OrderLean = Parameters<typeof serializeOrderSession>[0];

export async function serializeOrdersWithWaiterNames(
  docs: OrderLean[],
  mode: "full" | "list" = "full",
): Promise<OrderSession[]> {
  if (!docs.length) return [];
  const ids = [...new Set(docs.map((d) => String(d.waiterId)))];
  const users = await UserModel.find({ _id: { $in: ids.map((id) => new Types.ObjectId(id)) } })
    .select("_id username")
    .lean();
  const map: Record<string, string> = Object.fromEntries(
    users.map((u) => [String(u._id), String((u as { username: string }).username)]),
  );
  return docs.map((d) => ({
    ...(mode === "list" ? serializeOrderSessionList(d) : serializeOrderSession(d)),
    waiterUsername: map[String(d.waiterId)] ?? "—",
  }));
}
