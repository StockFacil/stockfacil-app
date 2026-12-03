// gRPC client (Unit 3: gRPC). Run while the server is running: npm run grpc:client [sku]
import "dotenv/config";
import path from "node:path";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";

const ADDRESS = `localhost:${Number(process.env.GRPC_PORT) || 50051}`;
const PROTO_PATH = path.join(process.cwd(), "src/modules/grpc/inventory.proto");

const definition = protoLoader.loadSync(PROTO_PATH, { keepCase: false, longs: Number, defaults: true });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const proto = grpc.loadPackageDefinition(definition) as any;
const client = new proto.stockfacil.inventory.InventoryService(ADDRESS, grpc.credentials.createInsecure());

const sku = process.argv[2] ?? "BEV-001";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function call<T>(method: string, request: object): Promise<T> {
  return new Promise((resolve, reject) => {
    client[method](request, (error: grpc.ServiceError | null, reply: T) => (error ? reject(error) : resolve(reply)));
  });
}

async function main() {
  console.log(`[grpc] Connecting to ${ADDRESS}\n`);

  try {
    const stock = await call("GetStock", { sku });
    console.log(`GetStock("${sku}") ->`, stock);
  } catch (error) {
    const e = error as grpc.ServiceError;
    console.log(`GetStock("${sku}") -> error ${grpc.status[e.code]}: ${e.details}`);
  }

  const low = await call<{ products: unknown[] }>("ListLowStock", {});
  console.log(`\nListLowStock() -> ${low.products.length} products`);
  console.table(low.products);

  client.close();
}

main().catch((error) => {
  console.error("[grpc] Is the server running? (npm run grpc:server)", (error as grpc.ServiceError).details ?? error);
  process.exit(1);
});
