import { connection, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/utils/prisma";
import { requireRole } from "@/utils/auth";
import { categorySchema } from "@/model/category";

export async function GET() {
  await connection();

  const { error } = await requireRole();
  if (error) return error;

  try {
    const categories = await prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ data: categories });
  } catch (err) {
    console.error("GET /api/categories failed:", err);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { error } = await requireRole("ADMIN");
  if (error) return error;

  const parsed = categorySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid data" },
      { status: 400 },
    );
  }

  try {
    const category = await prisma.category.create({
      data: parsed.data,
      include: { _count: { select: { products: true } } },
    });

    return NextResponse.json({ data: category }, { status: 201 });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "A category with this name already exists" },
        { status: 409 },
      );
    }
    console.error("POST /api/categories failed:", err);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}
