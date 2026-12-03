// SOAP price service (Unit 3: SOAP). Independent process: npm run soap:server
// The contract is src/modules/soap/inventory.wsdl; it is published at http://localhost:8001/wsdl?wsdl
import "dotenv/config";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import * as soap from "soap";
import { prisma } from "../../utils/prisma";

const PORT = Number(process.env.SOAP_PORT) || 8001;
const wsdl = fs.readFileSync(path.join(process.cwd(), "src/modules/soap/inventory.wsdl"), "utf8");

// Structure required by the "soap" library: service -> port -> operation (names from the WSDL).
const service = {
  InventoryService: {
    InventoryPort: {
      async GetProductPrice(args: { sku?: string }) {
        const sku = String(args.sku ?? "").trim();
        const product = sku ? await prisma.product.findUnique({ where: { sku } }) : null;

        if (!product) {
          return { found: false, sku, name: "", price: 0, currency: "USD" };
        }
        return { found: true, sku: product.sku, name: product.name, price: product.price, currency: "USD" };
      },
    },
  },
};

const server = http.createServer((_req, res) => {
  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not found. The SOAP endpoint is /wsdl");
});

server.listen(PORT, () => {
  soap.listen(server, "/wsdl", service, wsdl, () => {
    console.log(`[soap] InventoryService listening on http://localhost:${PORT}/wsdl (contract: /wsdl?wsdl)`);
  });
});
