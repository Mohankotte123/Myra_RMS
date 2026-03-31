import { Schema, model, models } from "mongoose";

const BranchSchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    location: { type: String, required: true },
    gst: { type: Number, default: 5 },
    logo: { type: String, default: "" },
    tableCount: { type: Number, default: 7 },
  },
  { timestamps: true },
);

export const BranchModel = models.Branch || model("Branch", BranchSchema);
