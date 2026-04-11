import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { authOptions } from "@/lib/auth/options";
import { canAccessBranch } from "@/lib/auth/guards";
import { subscribeBranchOrderEvents } from "@/lib/realtime/branch-order-events";
import { getServerSession } from "next-auth";
import type { UserRole } from "@/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const preferredRegion = "bom1";

const STREAM_ROLES: UserRole[] = ["KITCHEN", "WAITER", "BRANCH_ADMIN", "SUPER_ADMIN"];

export async function GET(
  req: Request,
  { params }: { params: { branchSlug: string } },
) {
  await connectDb();
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }
  const role = session.user.role as UserRole;
  if (!STREAM_ROLES.includes(role)) {
    return new Response("Forbidden", { status: 403 });
  }
  if (!canAccessBranch(role, session.user.branchSlug, params.branchSlug)) {
    return new Response("Forbidden", { status: 403 });
  }

  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) {
    return new Response("Not found", { status: 404 });
  }
  const branchIdHex = String(branch._id);

  const encoder = new TextEncoder();
  const ctx: {
    unsub: (() => void) | null;
    ping: ReturnType<typeof setInterval> | null;
  } = { unsub: null, ping: null };

  const stream = new ReadableStream({
    start(controller) {
      const write = (obj: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      };

      write({ type: "connected", branch: params.branchSlug });

      ctx.unsub = subscribeBranchOrderEvents(branchIdHex, () => {
        write({ type: "orders" });
      });

      ctx.ping = setInterval(() => write({ type: "ping" }), 25000);

      const shutdown = () => {
        if (ctx.ping) {
          clearInterval(ctx.ping);
          ctx.ping = null;
        }
        ctx.unsub?.();
        ctx.unsub = null;
        try {
          controller.close();
        } catch {
          /* closed */
        }
      };

      req.signal.addEventListener("abort", shutdown);
    },
    cancel() {
      if (ctx.ping) {
        clearInterval(ctx.ping);
        ctx.ping = null;
      }
      ctx.unsub?.();
      ctx.unsub = null;
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
