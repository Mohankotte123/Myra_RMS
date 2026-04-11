import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { canAccessBranch, canManageStaff, requireSession } from "@/lib/auth/guards";
import { getBranchBySlug } from "@/lib/api/branch";
import { connectDb } from "@/lib/db";
import { UserModel } from "@/lib/models/User";
import type { UserRole } from "@/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const preferredRegion = "bom1";

const STAFF_ROLES = ["WAITER", "KITCHEN"] as const;

export async function GET(
  _req: Request,
  { params }: { params: { branchSlug: string } },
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

  const users = await UserModel.find({
    branchId: branch._id,
    role: { $in: [...STAFF_ROLES] },
  })
    .select("-password")
    .sort({ username: 1 })
    .lean();

  return NextResponse.json(
    users.map((u) => ({
      _id: String(u._id),
      username: u.username,
      role: u.role,
      assignedTables: u.assignedTables || [],
      branchId: String(u.branchId),
    })),
  );
}

export async function POST(
  req: Request,
  { params }: { params: { branchSlug: string } },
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

  const body = await req.json();
  const username = String(body.username || "")
    .trim()
    .toLowerCase();
  const password = String(body.password || "");
  const staffRole = body.role as string;
  const assignedTables = Array.isArray(body.assignedTables)
    ? body.assignedTables.map((n: unknown) => Number(n)).filter((n: number) => !Number.isNaN(n))
    : [];

  if (!username || !password || !(STAFF_ROLES as readonly string[]).includes(staffRole)) {
    return NextResponse.json({ error: "Invalid staff payload." }, { status: 400 });
  }

  const hash = await bcrypt.hash(password, 10);
  try {
    const created = await UserModel.create({
      username,
      password: hash,
      role: staffRole,
      branchId: branch._id,
      assignedTables: staffRole === "WAITER" ? assignedTables : [],
    });
    return NextResponse.json(
      {
        _id: String(created._id),
        username: created.username,
        role: created.role,
        assignedTables: created.assignedTables || [],
        branchId: String(created.branchId),
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json({ error: "Username already exists." }, { status: 409 });
  }
}
