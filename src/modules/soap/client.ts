// SOAP client (Unit 3: SOAP). Run while the server is running: npm run soap:client [sku]
import * as soap from "soap";

const WSDL_URL = `http://localhost:${Number(process.env.SOAP_PORT) || 8001}/wsdl?wsdl`;
const sku = process.argv[2] ?? "DAI-002";

async function main() {
  // The client reads the WSDL and generates the GetProductPrice method from it.
  const client = await soap.createClientAsync(WSDL_URL);
  console.log(`[soap] Operations described by the WSDL:`, Object.keys(client.describe().InventoryService.InventoryPort));

  const [result, rawResponse, , rawRequest] = await client.GetProductPriceAsync({ sku });

  console.log(`\nSOAP request sent:\n${rawRequest}`);
  console.log(`\nSOAP response received:\n${rawResponse}`);
  console.log(`\nGetProductPrice("${sku}") ->`, result);
}

main().catch((error) => {
  console.error("[soap] Is the server running? (npm run soap:server)", error instanceof Error ? error.message : error);
  process.exit(1);
});
