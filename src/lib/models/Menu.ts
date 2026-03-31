import { Schema, Types, model, models } from "mongoose";

const MenuSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    category: {
      type: String,
      required: true,
      enum: ["Starters", "Sea Food", "Curries", "Rotis", "Rice Items", "Drinks", "Soups"],
    },
    isVeg: { type: Boolean, default: false },
    branchId: { type: Types.ObjectId, ref: "Branch", required: true, index: true },
  },
  { timestamps: true },
);

MenuSchema.index({ branchId: 1, category: 1, name: 1 });

export const MenuModel = models.Menu || model("Menu", MenuSchema);
