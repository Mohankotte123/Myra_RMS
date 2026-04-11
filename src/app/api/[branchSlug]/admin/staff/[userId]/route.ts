import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Types } from "mongoose";
import { canAccessBranch, canManageStaff, requireSession } from "@/lib/auth/guards";
import { getBranchBySlug } from "@/lib/api/branch";
import { connectDb } from "@/lib/db";
import { UserModel } from "@/lib/models/User";
import type { UserRole } from "@/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const preferredRegion = "bom1";

export async function PATCH(
  req: Request,
  { params }: { params: { branchSlug: string; userId: string } },
) {
  const session = await requireSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const role = session.user.role as UserRole;
  if (!canManageStaff(role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return NextResponse.json({ error: "Branch not found." }, { status: 404 });
  if (!canAccessBranch(role, session.user.branchSlug, params.branchSlug)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const user = await UserModel.findOne({
    _id: new Types.ObjectId(params.userId),
    branchId: branch._id,
    role: { $in: ["WAITER", "KITCHEN"] },
  }).select("username password role assignedTables branchId");
  if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });

  if (body.username) user.username = String(body.username).trim().toLowerCase();
  if (body.password) user.password = await bcrypt.hash(String(body.password), 10);
  if (body.role === "WAITER" || body.role === "KITCHEN") user.role = body.role;
  if (user.role === "KITCHEN") {
    user.assignedTables = [];
  } else if (user.role === "WAITER" && Array.isArray(body.assignedTables)) {
    user.assignedTables = body.assignedTables.map((n: unknown) => Number(n)).filter((n: number) => !Number.isNaN(n));
  }

  try {
    await user.save();
  } catch {
    return NextResponse.json({ error: "Username conflict." }, { status: 409 });
  }

  return NextResponse.json({
    _id: String(user._id),
    username: user.username,
    role: user.role,
    assignedTables: user.assignedTables || [],
    branchId: String(user.branchId),
  });
}

export async function DELETE(
  _req: Request,
  { params }: { params: { branchSlug: string; userId: string } },
) {
  await connectDb();
  const session = await requireSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const role = session.user.role as UserRole;
  if (!canManageStaff(role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) return NextResponse.json({ error: "Branch not found." }, { status: 404 });
  if (!canAccessBranch(role, session.user.branchSlug, params.branchSlug)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const res = await UserModel.deleteOne({
    _id: new Types.ObjectId(params.userId),
    branchId: branch._id,
    role: { $in: ["WAITER", "KITCHEN"] },
  });
  if (res.deletedCount === 0) return NextResponse.json({ error: "User not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
