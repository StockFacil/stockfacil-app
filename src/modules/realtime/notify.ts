// Server-side helper used by the API to publish stock events to the real-time server.
// If the real-time server is not running, the error is only logged:
// the stock movement is already saved and must not fail because of a notification.

export interface StockEventProduct {
  id: number;
  sku: string;
  name: string;
  stock: number;
  minStock: number;
}

async function publish(event: "stock:low" | "stock:updated", payload: unknown): Promise<void> {
  const url = process.env.REALTIME_URL ?? "http://localhost:4001";
  const secret = process.env.REALTIME_SECRET;
  if (!url || !secret) return; // real-time notifications are optional

  try {
    const response = await fetch(`${url}/emit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-realtime-secret": secret },
      body: JSON.stringify({ event, payload }),
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) {
      console.error(`[realtime] ${event} not delivered: HTTP ${response.status}`);
    }
  } catch (error) {
    console.error(`[realtime] ${event} not delivered:`, error instanceof Error ? error.message : error);
  }
}

/** Publishes "stock:updated" for every change and "stock:low" when the stock falls below the minimum. */
export async function notifyStockChange(product: StockEventProduct, source: "movement" | "webhook"): Promise<void> {
  const payload = {
    productId: product.id,
    sku: product.sku,
    name: product.name,
    stock: product.stock,
    minStock: product.minStock,
    source,
    at: new Date().toISOString(),
  };

  await publish("stock:updated", payload);
  if (product.stock < product.minStock) {
    await publish("stock:low", payload);
  }
}

/** Publishes only the general stock update event. */
export async function notifyStockUpdated(product: StockEventProduct, source: "movement" | "webhook"): Promise<void> {
  const payload = {
    productId: product.id,
    sku: product.sku,
    name: product.name,
    stock: product.stock,
    minStock: product.minStock,
    source,
    at: new Date().toISOString(),
  };

  await publish("stock:updated", payload);
}
