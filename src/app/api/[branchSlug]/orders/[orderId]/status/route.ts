import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { OrderModel } from "@/lib/models/Order";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: { branchSlug: string; orderId: string } },
) {
  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return NextResponse.json({ error: "Branch not found." }, { status: 404 });

  const body = await req.json();
  const allowed = ["PENDING", "COOKING", "READY", "SERVED", "PAID"];
  if (!allowed.includes(body.status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }
  const updated = await OrderModel.findOneAndUpdate(
    { _id: params.orderId, branchId: branch._id },
    { status: body.status },
    { new: true },
  ).lean();

  if (!updated) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  return NextResponse.json(updated);
}
