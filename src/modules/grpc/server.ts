// gRPC inventory server (Unit 3: gRPC). Independent process: npm run grpc:server
import "dotenv/config";
import path from "node:path";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import { prisma } from "../../utils/prisma";

const PORT = Number(process.env.GRPC_PORT) || 50051;
const PROTO_PATH = path.join(process.cwd(), "src/modules/grpc/inventory.proto");

const definition = protoLoader.loadSync(PROTO_PATH, { keepCase: false, longs: Number, defaults: true });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const proto = grpc.loadPackageDefinition(definition) as any;

type ProductRow = { sku: string; name: string; stock: number; minStock: number };

function toReply(p: ProductRow) {
  return { sku: p.sku, name: p.name, stock: p.stock, minStock: p.minStock, lowStock: p.stock < p.minStock };
}

const handlers: grpc.UntypedServiceImplementation = {
  async GetStock(call: grpc.ServerUnaryCall<{ sku: string }, unknown>, callback: grpc.sendUnaryData<unknown>) {
    const sku = call.request.sku?.trim();
    if (!sku) {
      return callback({ code: grpc.status.INVALID_ARGUMENT, details: "sku is required" });
    }
    try {
      const product = await prisma.product.findUnique({ where: { sku } });
      if (!product) {
        return callback({ code: grpc.status.NOT_FOUND, details: `Product ${sku} not found` });
      }
      callback(null, toReply(product));
    } catch (error) {
      console.error("[grpc] GetStock failed:", error);
      callback({ code: grpc.status.INTERNAL, details: "Unexpected error" });
    }
  },

  async ListLowStock(_call: grpc.ServerUnaryCall<unknown, unknown>, callback: grpc.sendUnaryData<unknown>) {
    try {
      const products = await prisma.product.findMany({
        where: { stock: { lt: prisma.product.fields.minStock } },
        orderBy: { stock: "asc" },
      });
      callback(null, { products: products.map(toReply) });
    } catch (error) {
      console.error("[grpc] ListLowStock failed:", error);
      callback({ code: grpc.status.INTERNAL, details: "Unexpected error" });
    }
  },
};

const server = new grpc.Server();
server.addService(proto.stockfacil.inventory.InventoryService.service, handlers);

// Insecure credentials are acceptable for a local demo; production would use TLS (grpc.ServerCredentials.createSsl).
server.bindAsync(`0.0.0.0:${PORT}`, grpc.ServerCredentials.createInsecure(), (error, port) => {
  if (error) {
    console.error("[grpc] Could not start the server:", error.message);
    process.exit(1);
  }
  console.log(`[grpc] InventoryService listening on localhost:${port}`);
});
