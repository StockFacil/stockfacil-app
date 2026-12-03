import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/utils/prisma";
import { requireRole } from "@/utils/auth";
import { productSchema } from "@/model/product";

export async function GET(request: Request) {
  const { error } = await requireRole();
  if (error) return error;

  try {
    const params = new URL(request.url).searchParams;
    const search = params.get("search")?.trim() ?? "";
    const categoryIdParam = Number(params.get("categoryId"));
    const categoryId = Number.isInteger(categoryIdParam) && categoryIdParam > 0 ? categoryIdParam : undefined;
    const lowStock = params.get("lowStock") === "true";
    const page = Math.max(1, Number(params.get("page")) || 1);
    const limit = Math.min(50, Math.max(1, Number(params.get("limit")) || 10));

    const where: Prisma.ProductWhereInput = {
      ...(search && {
        OR: [{ name: { contains: search } }, { sku: { contains: search } }],
      }),
      ...(categoryId && { categoryId }),
      ...(lowStock && { stock: { lt: prisma.product.fields.minStock } }),
    };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: true },
        orderBy: { name: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json({
      data: products,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error("GET /api/products failed:", err);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { error } = await requireRole("ADMIN");
  if (error) return error;

  const parsed = productSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid data" },
      { status: 400 },
    );
  }

  try {
    const category = await prisma.category.findUnique({
      where: { id: parsed.data.categoryId },
    });
    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    const product = await prisma.product.create({
      data: parsed.data,
      include: { category: true },
    });

    return NextResponse.json({ data: product }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "A product with this SKU already exists" },
        { status: 409 },
      );
    }
    console.error("POST /api/products failed:", err);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}
