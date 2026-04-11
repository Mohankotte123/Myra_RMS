import { Schema, Types, model, models } from "mongoose";

export const USER_ROLES = ["SUPER_ADMIN", "BRANCH_ADMIN", "WAITER", "KITCHEN"] as const;

const UserSchema = new Schema(
  {
    username: { type: String, required: true, trim: true, lowercase: true },
    password: { type: String, required: true },
    role: { type: String, enum: USER_ROLES, required: true, index: true },
    branchId: { type: Types.ObjectId, ref: "Branch", default: null, index: true },
    assignedTables: { type: [Number], default: [] },
  },
  { timestamps: true },
);

UserSchema.index({ username: 1 }, { unique: true });
UserSchema.index({ branchId: 1, role: 1 });

export const UserModel = models.User || model("User", UserSchema);
