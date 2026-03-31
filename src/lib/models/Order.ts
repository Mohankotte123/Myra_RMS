import { Schema, Types, model, models } from "mongoose";
import { GST_RATE } from "@/lib/constants";

const OrderItemSchema = new Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const OrderSchema = new Schema(
  {
    tableNumber: { type: Number, required: true, min: 1, max: 7, index: true },
    items: { type: [OrderItemSchema], required: true },
    status: {
      type: String,
      enum: ["PENDING", "COOKING", "READY", "SERVED", "PAID"],
      default: "PENDING",
      index: true,
    },
    subTotal: { type: Number, required: true },
    tax: { type: Number, required: true },
    total: { type: Number, required: true },
    branchId: { type: Types.ObjectId, ref: "Branch", required: true, index: true },
  },
  { timestamps: true },
);

OrderSchema.pre("validate", function setTotals() {
  const subTotal = (this.items || []).reduce(
    (acc: number, item: { qty: number; price: number }) => acc + item.qty * item.price,
    0,
  );
  this.subTotal = subTotal;
  this.tax = Number((subTotal * GST_RATE).toFixed(2));
  this.total = Number((subTotal + this.tax).toFixed(2));
});

OrderSchema.index({ branchId: 1, createdAt: -1 });

export const OrderModel = models.Order || model("Order", OrderSchema);
