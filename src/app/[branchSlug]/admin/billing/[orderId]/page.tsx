import Link from "next/link";
import { notFound } from "next/navigation";
import { connectDb } from "@/lib/db";
import { getBranchBySlug } from "@/lib/api/branch";
import { OrderModel } from "@/lib/models/Order";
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

  const order = await OrderModel.findOne({
    _id: params.orderId,
    branchId: branch._id,
  }).lean();
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link href={`/${params.branchSlug}/admin/billing`} className="rounded border px-3 py-1 text-sm">
          Back
        </Link>
        <PrintButton />
      </div>
      <article className="rounded-xl border bg-white p-6">
        <h1 className="text-2xl font-semibold">{branch.name}</h1>
        <p className="text-sm text-muted-foreground">{branch.location}</p>
        <hr className="my-4" />
        <div className="flex justify-between text-sm">
          <p>Invoice: #{String(order._id).slice(-6).toUpperCase()}</p>
          <p>Table: {order.tableNumber}</p>
        </div>
        <p className="mt-1 text-sm">Date: {new Date(order.createdAt).toLocaleString()}</p>
        <div className="mt-4 space-y-2">
          {order.items.map((item: { name: string; qty: number; price: number }, idx: number) => (
            <div key={`${item.name}-${idx}`} className="flex justify-between text-sm">
              <p>
                {item.name} x {item.qty}
              </p>
              <p>Rs. {(item.qty * item.price).toFixed(2)}</p>
            </div>
          ))}
        </div>
        <hr className="my-4" />
        <div className="space-y-1 text-sm">
          <div className="flex justify-between">
            <span>Sub Total</span>
            <span>Rs. {order.subTotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>GST (5%)</span>
            <span>Rs. {order.tax.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-base font-semibold">
            <span>Total</span>
            <span>Rs. {order.total.toFixed(2)}</span>
          </div>
        </div>
      </article>
    </div>
  );
}
