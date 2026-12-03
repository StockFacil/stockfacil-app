import { NextResponse } from "next/server";
import { Prisma, type MovementType } from "@/generated/prisma/client";
import { prisma } from "@/utils/prisma";
import { requireRole } from "@/utils/auth";
import { movementSchema, movementTypes } from "@/model/movement";
import { notifyStockUpdated } from "@/modules/realtime/notify";

export async function GET(request: Request) {
  const { error } = await requireRole();
  if (error) return error;

  try {
    const params = new URL(request.url).searchParams;
    const productIdParam = Number(params.get("productId"));
    const productId = Number.isInteger(productIdParam) && productIdParam > 0 ? productIdParam : undefined;
    const typeParam = params.get("type");
    const type =
      typeParam && (movementTypes as readonly string[]).includes(typeParam)
        ? (typeParam as MovementType)
        : undefined;
    const page = Math.max(1, Number(params.get("page")) || 1);
    const limit = Math.min(50, Math.max(1, Number(params.get("limit")) || 10));

    const where: Prisma.MovementWhereInput = {
      ...(productId && { productId }),
      ...(type && { type }),
    };

    const [movements, total] = await Promise.all([
      prisma.movement.findMany({
        where,
        include: {
          product: { select: { id: true, sku: true, name: true, stock: true } },
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.movement.count({ where }),
    ]);

    return NextResponse.json({
      data: movements,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error("GET /api/movements failed:", err);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { session, error } = await requireRole();
  if (error) return error;

  const parsed = movementSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid data" },
      { status: 400 },
    );
  }

  const { productId, type, quantity, reason } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) {
        return { kind: "not_found" as const };
      }

      let newStock: number;
      if (type === "IN") {
        newStock = product.stock + quantity;
      } else if (type === "OUT") {
        newStock = product.stock - quantity;
        if (newStock < 0) {
          return { kind: "insufficient_stock" as const, currentStock: product.stock };
        }
      } else {
        newStock = quantity;
      }

      await tx.product.update({
        where: { id: productId },
        data: { stock: newStock },
      });

      const movement = await tx.movement.create({
        data: {
          productId,
          type,
          quantity,
          reason,
          userId: session.userId,
        },
        include: {
          product: { select: { id: true, sku: true, name: true, stock: true, minStock: true } },
          user: { select: { id: true, name: true, email: true } },
        },
      });

      return { kind: "ok" as const, movement };
    });

    if (result.kind === "not_found") {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (result.kind === "insufficient_stock") {
      return NextResponse.json(
        { error: `Insufficient stock (available: ${result.currentStock})` },
        { status: 400 },
      );
    }

    // RF-07: publish stock updates and low-stock alerts. Notifications never fail the movement.
    await notifyStockUpdated(result.movement.product, "movement");

    if (result.movement.product.stock < result.movement.product.minStock) {
      try {
        const realtimeUrl = process.env.REALTIME_URL ?? "http://localhost:4001";
        const realtimeSecret = process.env.REALTIME_SECRET;
        if (realtimeSecret) {
          await fetch(`${realtimeUrl}/emit`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-realtime-secret": realtimeSecret,
            },
            body: JSON.stringify({
              event: "stock:low",
              payload: {
                productId: result.movement.product.id,
                sku: result.movement.product.sku,
                name: result.movement.product.name,
                stock: result.movement.product.stock,
                minStock: result.movement.product.minStock,
              },
            }),
            signal: AbortSignal.timeout(1500),
          });
        }
      } catch (realtimeError) {
        console.error("[realtime] stock:low not delivered:", realtimeError);
      }
    }

    return NextResponse.json({ data: result.movement }, { status: 201 });
  } catch (err) {
    console.error("POST /api/movements failed:", err);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}
