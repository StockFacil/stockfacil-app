import { connection, NextResponse } from "next/server";
import { prisma } from "@/utils/prisma";
import { requireRole } from "@/utils/auth";

export async function GET() {
  await connection();

  const { error } = await requireRole();
  if (error) return error;

  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [products, lowStockProducts, todayMovements] = await Promise.all([
      prisma.product.findMany({
        select: { price: true, stock: true },
      }),
      prisma.product.findMany({
        where: { stock: { lt: prisma.product.fields.minStock } },
        include: { category: true },
        orderBy: { stock: "asc" },
      }),
      prisma.movement.findMany({
        where: { createdAt: { gte: startOfToday } },
        include: {
          product: { select: { id: true, sku: true, name: true, stock: true } },
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const totalProducts = products.length;
    const inventoryValue = Number(
      products.reduce((sum, item) => sum + item.price * item.stock, 0).toFixed(2),
    );

    return NextResponse.json({
      data: {
        totalProducts,
        lowStockCount: lowStockProducts.length,
        lowStockProducts,
        inventoryValue,
        todayMovementsCount: todayMovements.length,
        todayMovements,
      },
    });
  } catch (err) {
    console.error("GET /api/dashboard failed:", err);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}
