import "dotenv/config";
import { hash } from "bcryptjs";
import { prisma } from "../src/utils/prisma";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing in .env (see .env.example)`);
  return value;
}

const categories = [
  { name: "Beverages", description: "Soft drinks, water and juices" },
  { name: "Snacks", description: "Chips, cookies and candy" },
  { name: "Dairy", description: "Milk, cheese and yogurt" },
  { name: "Cleaning", description: "Household cleaning products" },
];

const products = [
  { sku: "BEV-001", name: "Mineral water 500 ml", price: 0.5, stock: 120, minStock: 24, category: "Beverages" },
  { sku: "BEV-002", name: "Cola 1 L", price: 1.25, stock: 48, minStock: 12, category: "Beverages" },
  { sku: "BEV-003", name: "Orange juice 1 L", price: 1.8, stock: 6, minStock: 10, category: "Beverages" },
  { sku: "BEV-004", name: "Iced tea 500 ml", price: 0.9, stock: 30, minStock: 12, category: "Beverages" },
  { sku: "SNK-001", name: "Potato chips 150 g", price: 1.1, stock: 40, minStock: 15, category: "Snacks" },
  { sku: "SNK-002", name: "Chocolate cookies", price: 0.75, stock: 8, minStock: 20, category: "Snacks" },
  { sku: "SNK-003", name: "Peanuts 100 g", price: 0.6, stock: 25, minStock: 10, category: "Snacks" },
  { sku: "SNK-004", name: "Gummy candy", price: 0.4, stock: 60, minStock: 20, category: "Snacks" },
  { sku: "DAI-001", name: "Whole milk 1 L", price: 1.05, stock: 35, minStock: 20, category: "Dairy" },
  { sku: "DAI-002", name: "Fresh cheese 500 g", price: 3.2, stock: 4, minStock: 8, category: "Dairy" },
  { sku: "DAI-003", name: "Strawberry yogurt 1 L", price: 2.1, stock: 18, minStock: 10, category: "Dairy" },
  { sku: "CLN-001", name: "Dish soap 500 ml", price: 1.6, stock: 22, minStock: 8, category: "Cleaning" },
  { sku: "CLN-002", name: "Bleach 1 L", price: 1.15, stock: 3, minStock: 6, category: "Cleaning" },
  { sku: "CLN-003", name: "Laundry detergent 1 kg", price: 3.5, stock: 14, minStock: 6, category: "Cleaning" },
  { sku: "CLN-004", name: "Paper towels x2", price: 2.25, stock: 20, minStock: 8, category: "Cleaning" },
];

async function main() {
  // Demo passwords come from .env, never from the code (SEG-05).
  const adminPasswordHash = await hash(requireEnv("SEED_ADMIN_PASSWORD"), 10);
  const employeePasswordHash = await hash(requireEnv("SEED_EMPLOYEE_PASSWORD"), 10);

  await prisma.user.upsert({
    where: { email: "admin@stockfacil.com" },
    update: { passwordHash: adminPasswordHash, role: "ADMIN" },
    create: { name: "Admin", email: "admin@stockfacil.com", passwordHash: adminPasswordHash, role: "ADMIN" },
  });

  await prisma.user.upsert({
    where: { email: "employee@stockfacil.com" },
    update: { passwordHash: employeePasswordHash, role: "EMPLOYEE" },
    create: { name: "Employee", email: "employee@stockfacil.com", passwordHash: employeePasswordHash, role: "EMPLOYEE" },
  });

  const categoryIds = new Map<string, number>();
  for (const category of categories) {
    const saved = await prisma.category.upsert({
      where: { name: category.name },
      update: { description: category.description },
      create: category,
    });
    categoryIds.set(category.name, saved.id);
  }

  for (const { category, ...product } of products) {
    const categoryId = categoryIds.get(category)!;
    await prisma.product.upsert({
      where: { sku: product.sku },
      update: { ...product, categoryId },
      create: { ...product, categoryId },
    });
  }

  console.log(`Seed completed: 2 users, ${categories.length} categories, ${products.length} products.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
