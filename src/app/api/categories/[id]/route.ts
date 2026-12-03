import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/utils/prisma";
import { requireRole } from "@/utils/auth";
import { categorySchema } from "@/model/category";

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { error } = await requireRole();
  if (error) return error;

  const { id } = await params;
  const categoryId = parseId(id);
  if (!categoryId) {
    return NextResponse.json({ error: "Invalid category ID" }, { status: 400 });
  }

  try {
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      include: { _count: { select: { products: true } } },
    });

    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    return NextResponse.json({ data: category });
  } catch (err) {
    console.error(`GET /api/categories/${categoryId} failed:`, err);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { error } = await requireRole("ADMIN");
  if (error) return error;

  const { id } = await params;
  const categoryId = parseId(id);
  if (!categoryId) {
    return NextResponse.json({ error: "Invalid category ID" }, { status: 400 });
  }

  const parsed = categorySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid data" },
      { status: 400 },
    );
  }

  try {
    const existing = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!existing) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    const category = await prisma.category.update({
      where: { id: categoryId },
      data: parsed.data,
      include: { _count: { select: { products: true } } },
    });

    return NextResponse.json({ data: category });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "A category with this name already exists" },
        { status: 409 },
      );
    }
    console.error(`PUT /api/categories/${categoryId} failed:`, err);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { error } = await requireRole("ADMIN");
  if (error) return error;

  const { id } = await params;
  const categoryId = parseId(id);
  if (!categoryId) {
    return NextResponse.json({ error: "Invalid category ID" }, { status: 400 });
  }

  try {
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      include: { _count: { select: { products: true } } },
    });

    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    if (category._count.products > 0) {
      return NextResponse.json(
        { error: "Cannot delete a category that has associated products" },
        { status: 409 },
      );
    }

    await prisma.category.delete({ where: { id: categoryId } });
    return NextResponse.json({ data: { id: categoryId } });
  } catch (err) {
    console.error(`DELETE /api/categories/${categoryId} failed:`, err);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}
