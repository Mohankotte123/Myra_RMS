import Link from "next/link";
import { notFound } from "next/navigation";
import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { OrderModel } from "@/lib/models/Order";
import { serializeOrderSession } from "@/lib/order-session-utils";
import { BillHeader } from "@/components/rms/bill-header";
import { PrintButton } from "@/components/rms/print-button";

export const dynamic = "force-dynamic";

export default async function InvoicePage({
  params,
}: {
  params: { branchSlug: string; orderId: string };
}) {
  await connectDb();
  const branch = await getBranchBySlug(params.branchSlug);
  if (!branch) notFound();

  const doc = await OrderModel.findOne({
    _id: params.orderId,
    branchId: branch._id,
  }).lean();
  if (!doc) notFound();

  const session = serializeOrderSession(doc as Parameters<typeof serializeOrderSession>[0]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-950 to-stone-900 p-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between print:hidden">
          <Link
            href={`/${params.branchSlug}/admin/billing`}
            className="rounded-xl border border-amber-500/30 px-4 py-2 text-sm text-amber-100"
          >
            Back
          </Link>
          <PrintButton />
        </div>
        <article className="rounded-2xl border border-amber-500/25 bg-stone-900/90 p-8 shadow-2xl print:border-stone-300 print:bg-white print:shadow-none">
          <BillHeader />
          <p className="mt-4 text-center text-sm font-medium text-stone-300 print:text-stone-700">
            Outlet · {branch.name}
          </p>
          <div className="my-6 h-px bg-gradient-to-r from-transparent via-amber-500/40 to-transparent print:via-stone-300" />
          <div className="flex justify-between text-sm text-stone-300">
            <p>Invoice #{session._id.slice(-6).toUpperCase()}</p>
            <p>Table {session.tableNumber}</p>
          </div>
          <p className="mt-2 text-sm text-stone-400">
            {new Date(session.createdAt).toLocaleString()}
          </p>
          <div className="mt-6 space-y-2">
            {(session.aggregatedItems ?? []).map((item, idx) => (
              <div key={`${item.name}-${idx}`} className="flex justify-between text-sm text-stone-200">
                <p>
                  {item.name} × {item.qty}
                </p>
                <p>Rs. {(item.qty * item.price).toFixed(2)}</p>
              </div>
            ))}
          </div>
          <div className="my-6 h-px bg-gradient-to-r from-transparent via-amber-500/40 to-transparent" />
          <div className="space-y-2 text-sm text-stone-300">
            <div className="flex justify-between">
              <span>Sub total</span>
              <span>Rs. {(session.subTotal ?? 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>GST (5%)</span>
              <span>Rs. {(session.tax ?? 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between border-t border-amber-500/20 pt-3 text-lg font-semibold text-amber-50">
              <span>Total</span>
              <span>Rs. {(session.total ?? 0).toFixed(2)}</span>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
