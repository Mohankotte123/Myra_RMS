import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { OrderModel } from "@/lib/models/Order";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { branchSlug: string } },
) {
  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return NextResponse.json({ error: "Branch not found." }, { status: 404 });

  const orders = await OrderModel.find({ branchId: branch._id }).sort({ createdAt: -1 }).lean();
  return NextResponse.json(orders);
}

export async function POST(
  req: Request,
  { params }: { params: { branchSlug: string } },
) {
  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return NextResponse.json({ error: "Branch not found." }, { status: 404 });

  const body = await req.json();
  const existing = await OrderModel.findOne({
    branchId: branch._id,
    tableNumber: body.tableNumber,
    status: { $in: ["PENDING", "COOKING"] },
  });

  if (existing) {
    const mergedMap = new Map<string, { name: string; price: number; qty: number }>();
    for (const item of existing.items) {
      mergedMap.set(item.name, { name: item.name, price: item.price, qty: item.qty });
    }
    for (const item of body.items || []) {
      const prev = mergedMap.get(item.name);
      if (prev) mergedMap.set(item.name, { ...prev, qty: prev.qty + item.qty });
      else mergedMap.set(item.name, item);
    }

    existing.items = Array.from(mergedMap.values());
    existing.status = "PENDING";
    await existing.save();
    return NextResponse.json(existing, { status: 200 });
  }

  const created = await OrderModel.create({
    tableNumber: body.tableNumber,
    items: body.items,
    status: "PENDING",
    branchId: branch._id,
    subTotal: 0,
    tax: 0,
    total: 0,
  });
  return NextResponse.json(created, { status: 201 });
}
