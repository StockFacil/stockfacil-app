import { connection, NextResponse } from "next/server";
import { prisma } from "@/utils/prisma";

// Public, read-only endpoint for the Jamstack catalog (no session required).
// It only exposes safe fields: no SKU, no exact stock, no minimum stock.
export async function GET() {
    await connection();

    try {
        const products = await prisma.product.findMany({
            include: { category: { select: { name: true } } },
            orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
        });

        return NextResponse.json({
            data: products.map((product) => ({
                id: product.id,
                name: product.name,
                category: product.category.name,
                price: product.price,
                inStock: product.stock > 0,
            })),
        });
    } catch (err) {
        console.error("GET /api/public/catalog failed:", err);
        return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
    }
}