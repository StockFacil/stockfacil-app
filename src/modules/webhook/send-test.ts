// Sends test deliveries to the supplier webhook: one correctly signed and one with a wrong signature.
// Usage (with "npm run dev" running): npx tsx src/modules/webhook/send-test.ts
import "dotenv/config";
import { createHmac } from "node:crypto";

const APP_URL = "http://localhost:3000";
const SECRET = process.env.WEBHOOK_SECRET;

if (!SECRET) {
  console.error("WEBHOOK_SECRET is missing in .env");
  process.exit(1);
}

const sku = process.argv[2] ?? "BEV-003";
const quantity = Number(process.argv[3] ?? 12);

async function send(label: string, secret: string) {
  const body = JSON.stringify({ sku, quantity, reference: `PO-${Date.now()}` });
  const signature = "sha256=" + createHmac("sha256", secret).update(body).digest("hex");

  const response = await fetch(`${APP_URL}/api/webhooks/supplier`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-signature": signature },
    body,
  });
  console.log(`\n${label}`);
  console.log(`  POST /api/webhooks/supplier -> ${response.status}`);
  console.log(`  ${await response.text()}`);
  return response.status;
}

async function main() {
  const validStatus = await send("1) Valid signature (expected 201, stock increases)", SECRET!);
  const invalidStatus = await send("2) Wrong signature (expected 401, nothing changes)", "not-the-real-secret");

  if (validStatus !== 201) {
    throw new Error(`Valid signature test returned HTTP ${validStatus}, expected 201`);
  }
  if (invalidStatus !== 401) {
    throw new Error(`Invalid signature test returned HTTP ${invalidStatus}, expected 401`);
  }
}

main().catch((error) => {
  console.error("Could not reach the app. Is \"npm run dev\" running?", error instanceof Error ? error.message : error);
  process.exit(1);
});
