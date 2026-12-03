import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/utils/prisma";
import { notifyStockChange } from "@/modules/realtime/notify";

// Supplier delivery webhook (Unit 3: Webhook).
// An external supplier system calls this endpoint when it delivers goods.
// This path is public in src/proxy.ts, so it is protected by an HMAC-SHA256 signature:
//   x-signature: sha256=<hex HMAC of the raw request body, using WEBHOOK_SECRET>

const deliverySchema = z.object({
  sku: z.string().trim().min(1, "sku is required").max(30),
  quantity: z.coerce.number().int("quantity must be an integer").positive("quantity must be greater than 0").max(100000),
  reference: z.string().trim().min(1, "reference is required").max(100),
});

function signatureIsValid(rawBody: string, header: string | null, secret: string): boolean {
  if (!header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const received = header.slice("sha256=".length);
  const a = Buffer.from(received, "hex");
  const b = Buffer.from(expected, "hex");
  // timingSafeEqual avoids revealing, through response time, how many characters matched.
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) {
    console.error("WEBHOOK_SECRET is not configured");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }

  // The signature is calculated over the exact bytes received, so read the body as text first.
  const rawBody = await request.text();
  if (!signatureIsValid(rawBody, request.headers.get("x-signature"), secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = deliverySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data" }, { status: 400 });
  }

  const { sku, quantity, reference } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { sku } });
      if (!product) return { kind: "not_found" as const };

      // Movements need a user: deliveries are registered under the first administrator.
      const admin = await tx.user.findFirst({ where: { role: "ADMIN" }, orderBy: { id: "asc" } });
      if (!admin) return { kind: "no_admin" as const };

      const updated = await tx.product.update({
        where: { id: product.id },
        data: { stock: product.stock + quantity },
      });

      const movement = await tx.movement.create({
        data: {
          productId: product.id,
          type: "IN",
          quantity,
          reason: `Supplier delivery ${reference} (webhook)`,
          userId: admin.id,
        },
      });

      return { kind: "ok" as const, product: updated, movement };
    });

    if (result.kind === "not_found") {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    if (result.kind === "no_admin") {
      return NextResponse.json({ error: "No administrator available to register the delivery" }, { status: 409 });
    }

    await notifyStockChange(result.product, "webhook");

    return NextResponse.json(
      {
        data: {
          movementId: result.movement.id,
          sku: result.product.sku,
          newStock: result.product.stock,
          reference,
        },
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("POST /api/webhooks/supplier failed:", err);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}
