import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { BranchModel } from "@/lib/models/Branch";
import { MenuModel } from "@/lib/models/Menu";
import { UserModel } from "@/lib/models/User";
import { OrderModel } from "@/lib/models/Order";
import type { Category } from "@/types/rms";

dotenv.config({ path: ".env.local" });

const MONGODB_URI = process.env.MONGODB_URI;

const baseMenu: Array<{ name: string; price: number; category: Category; isVeg: boolean }> = [
  { name: "Gobi 65", price: 220, category: "Starters", isVeg: true },
  { name: "Chicken 555", price: 280, category: "Starters", isVeg: false },
  { name: "Tiger Chicken", price: 290, category: "Starters", isVeg: false },
  { name: "Paneer 65", price: 240, category: "Starters", isVeg: true },
  { name: "Veg Manchurian", price: 190, category: "Starters", isVeg: true },
  { name: "Chilli Chicken", price: 270, category: "Starters", isVeg: false },
  { name: "Dragon Chicken", price: 300, category: "Starters", isVeg: false },
  { name: "Chicken Lollipop", price: 320, category: "Starters", isVeg: false },
  { name: "Paneer Tikka", price: 260, category: "Starters", isVeg: true },
  { name: "Mushroom Pepper Fry", price: 250, category: "Starters", isVeg: true },
  { name: "Baby Corn 65", price: 230, category: "Starters", isVeg: true },
  { name: "Apollo Fish", price: 350, category: "Sea Food", isVeg: false },
  { name: "Pamphlet Fry", price: 600, category: "Sea Food", isVeg: false },
  { name: "Prawns 65", price: 350, category: "Sea Food", isVeg: false },
  { name: "Fish Fry", price: 320, category: "Sea Food", isVeg: false },
  { name: "Fish Pulusu", price: 340, category: "Sea Food", isVeg: false },
  { name: "Prawns Curry", price: 380, category: "Sea Food", isVeg: false },
  { name: "Crab Masala", price: 450, category: "Sea Food", isVeg: false },
  { name: "Vanjaram Fry", price: 420, category: "Sea Food", isVeg: false },
  { name: "Talapia Fry", price: 300, category: "Sea Food", isVeg: false },
  { name: "Chicken Curry", price: 260, category: "Curries", isVeg: false },
  { name: "Mutton Curry", price: 340, category: "Curries", isVeg: false },
  { name: "Paneer Butter Masala", price: 240, category: "Curries", isVeg: true },
  { name: "Kadai Paneer", price: 250, category: "Curries", isVeg: true },
  { name: "Butter Chicken", price: 320, category: "Curries", isVeg: false },
  { name: "Chicken Tikka Masala", price: 330, category: "Curries", isVeg: false },
  { name: "Dal Tadka", price: 180, category: "Curries", isVeg: true },
  { name: "Dal Fry", price: 170, category: "Curries", isVeg: true },
  { name: "Mix Veg Curry", price: 200, category: "Curries", isVeg: true },
  { name: "Mushroom Masala", price: 220, category: "Curries", isVeg: true },
  { name: "Egg Masala", price: 190, category: "Curries", isVeg: false },
  { name: "Butter Pulka", price: 30, category: "Rotis", isVeg: true },
  { name: "Plain Roti", price: 25, category: "Rotis", isVeg: true },
  { name: "Butter Roti", price: 35, category: "Rotis", isVeg: true },
  { name: "Naan", price: 45, category: "Rotis", isVeg: true },
  { name: "Butter Naan", price: 55, category: "Rotis", isVeg: true },
  { name: "Garlic Naan", price: 60, category: "Rotis", isVeg: true },
  { name: "Kulcha", price: 60, category: "Rotis", isVeg: true },
  { name: "Tandoori Roti", price: 35, category: "Rotis", isVeg: true },
  { name: "Rumali Roti", price: 45, category: "Rotis", isVeg: true },
  { name: "Chicken Dum Biryani", price: 350, category: "Rice Items", isVeg: false },
  { name: "Mutton Dum Biryani", price: 420, category: "Rice Items", isVeg: false },
  { name: "Prawns Biryani", price: 380, category: "Rice Items", isVeg: false },
  { name: "Paneer Biryani", price: 280, category: "Rice Items", isVeg: true },
  { name: "Veg Biryani", price: 240, category: "Rice Items", isVeg: true },
  { name: "Egg Biryani", price: 260, category: "Rice Items", isVeg: false },
  { name: "Chicken Fried Rice", price: 230, category: "Rice Items", isVeg: false },
  { name: "Veg Fried Rice", price: 200, category: "Rice Items", isVeg: true },
  { name: "Jeera Rice", price: 170, category: "Rice Items", isVeg: true },
  { name: "Curd Rice", price: 150, category: "Rice Items", isVeg: true },
  { name: "Steamed Rice", price: 120, category: "Rice Items", isVeg: true },
  { name: "Lemon Soda", price: 60, category: "Drinks", isVeg: true },
  { name: "Mint Lime", price: 70, category: "Drinks", isVeg: true },
  { name: "Sweet Lime Soda", price: 70, category: "Drinks", isVeg: true },
  { name: "Masala Soda", price: 70, category: "Drinks", isVeg: true },
  { name: "Coke", price: 50, category: "Drinks", isVeg: true },
  { name: "Sprite", price: 50, category: "Drinks", isVeg: true },
  { name: "Thumbs Up", price: 50, category: "Drinks", isVeg: true },
  { name: "Fresh Lime Water", price: 60, category: "Drinks", isVeg: true },
  { name: "Butter Milk", price: 50, category: "Drinks", isVeg: true },
  { name: "Mango Juice", price: 90, category: "Drinks", isVeg: true },
  { name: "Orange Juice", price: 90, category: "Drinks", isVeg: true },
  { name: "Water Bottle", price: 20, category: "Drinks", isVeg: true },
  { name: "Tomato Soup", price: 120, category: "Soups", isVeg: true },
  { name: "Sweet Corn Soup", price: 130, category: "Soups", isVeg: true },
  { name: "Hot and Sour Soup", price: 140, category: "Soups", isVeg: true },
  { name: "Veg Manchow Soup", price: 150, category: "Soups", isVeg: true },
  { name: "Chicken Manchow Soup", price: 170, category: "Soups", isVeg: false },
  { name: "Chicken Clear Soup", price: 160, category: "Soups", isVeg: false },
  { name: "Talumein Soup", price: 170, category: "Soups", isVeg: true },
  { name: "Mutton Soup", price: 190, category: "Soups", isVeg: false },
  { name: "Veg Noodles", price: 180, category: "Starters", isVeg: true },
  { name: "Chicken Noodles", price: 210, category: "Starters", isVeg: false },
  { name: "Paneer Noodles", price: 220, category: "Starters", isVeg: true },
  { name: "Veg Spring Roll", price: 190, category: "Starters", isVeg: true },
  { name: "Chicken Spring Roll", price: 240, category: "Starters", isVeg: false },
  { name: "Corn Salt Pepper", price: 200, category: "Starters", isVeg: true },
  { name: "Pepper Chicken", price: 310, category: "Starters", isVeg: false },
  { name: "Mutton Pepper Fry", price: 390, category: "Starters", isVeg: false },
  { name: "Chicken 65", price: 260, category: "Starters", isVeg: false },
  { name: "Paneer Chilli", price: 250, category: "Starters", isVeg: true },
  { name: "Veg Pakoda", price: 170, category: "Starters", isVeg: true },
  { name: "Onion Pakoda", price: 160, category: "Starters", isVeg: true },
  { name: "Chilli Prawns", price: 380, category: "Sea Food", isVeg: false },
  { name: "Fish Tikka", price: 360, category: "Sea Food", isVeg: false },
];

async function seed() {
  if (!MONGODB_URI) {
    throw new Error("Set MONGODB_URI in .env.local before seeding.");
  }

  await mongoose.connect(MONGODB_URI, { dbName: "myra_rms" });

  await BranchModel.deleteMany({ slug: { $in: ["chirala", "bapatla"] } });

  const branchDocs = await BranchModel.findOneAndUpdate(
    { slug: "myra-branch-1" },
    {
      name: "Myra Branch 1",
      slug: "myra-branch-1",
      location: "Myra Branch 1",
      tableCount: 7,
      gst: 5,
    },
    { upsert: true, new: true },
  );

  const secondBranch = await BranchModel.findOneAndUpdate(
    { slug: "myra-branch-2" },
    {
      name: "Myra Branch 2",
      slug: "myra-branch-2",
      location: "Myra Branch 2",
      tableCount: 7,
      gst: 5,
    },
    { upsert: true, new: true },
  );

  for (const branch of [branchDocs, secondBranch]) {
    await MenuModel.deleteMany({ branchId: branch._id });
    await MenuModel.insertMany(baseMenu.map((item) => ({ ...item, branchId: branch._id })));
  }

  await OrderModel.deleteMany({});
  await UserModel.deleteMany({});

  const defaultPassword = process.env.SEED_USER_PASSWORD || "changeme123";
  const hash = await bcrypt.hash(defaultPassword, 10);
  const tablesAll = [1, 2, 3, 4, 5, 6, 7];

  await UserModel.create([
    { username: "superadmin", password: hash, role: "SUPER_ADMIN" },
    {
      username: "branch1_admin",
      password: hash,
      role: "BRANCH_ADMIN",
      branchId: branchDocs._id,
    },
    {
      username: "branch2_admin",
      password: hash,
      role: "BRANCH_ADMIN",
      branchId: secondBranch._id,
    },
    {
      username: "branch1_waiter",
      password: hash,
      role: "WAITER",
      branchId: branchDocs._id,
      assignedTables: tablesAll,
    },
    {
      username: "branch2_waiter",
      password: hash,
      role: "WAITER",
      branchId: secondBranch._id,
      assignedTables: tablesAll,
    },
    {
      username: "branch1_kitchen",
      password: hash,
      role: "KITCHEN",
      branchId: branchDocs._id,
    },
    {
      username: "branch2_kitchen",
      password: hash,
      role: "KITCHEN",
      branchId: secondBranch._id,
    },
  ]);

  console.log(`Seeded ${baseMenu.length} menu items for each branch.`);
  console.log(
    `Seeded users (password: ${defaultPassword}): superadmin, branch1_admin, branch2_admin, branch1_waiter, …`,
  );
  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
