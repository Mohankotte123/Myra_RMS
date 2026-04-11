import { Schema, Types, model, models } from "mongoose";

const OrderItemSchema = new Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const RoundSchema = new Schema(
  {
    items: { type: [OrderItemSchema], required: true },
    kitchenStatus: {
      type: String,
      enum: ["PENDING", "COOKING", "READY", "SERVED"],
      default: "PENDING",
    },
  },
  { timestamps: true },
);

/** One active dining session per table: multiple kitchen rounds, single bill when paid. */
const OrderSessionSchema = new Schema(
  {
    tableNumber: { type: Number, required: true, min: 1, max: 99, index: true },
    branchId: { type: Types.ObjectId, ref: "Branch", required: true, index: true },
    waiterId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    rounds: { type: [RoundSchema], default: [] },
    isPaid: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

OrderSessionSchema.index({ branchId: 1, isPaid: 1, updatedAt: -1 });
OrderSessionSchema.index({ branchId: 1, isPaid: 1, tableNumber: 1 });
OrderSessionSchema.index({ branchId: 1, createdAt: -1 });
OrderSessionSchema.index(
  { branchId: 1, tableNumber: 1 },
  { unique: true, partialFilterExpression: { isPaid: false } },
);

export const OrderModel = models.OrderSession || model("OrderSession", OrderSessionSchema);
