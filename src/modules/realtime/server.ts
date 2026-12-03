// Real-time notification server (Unit 3: WebSocket, RF-07).
// Runs as a separate process: npm run realtime
//
// - Browsers connect with socket.io-client and receive "stock:low" and "stock:updated" events.
// - The Next.js API publishes events with POST /emit, protected by the x-realtime-secret header.
import "dotenv/config";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { Server } from "socket.io";

const PORT = Number(process.env.REALTIME_PORT) || 4001;
const ALLOWED_ORIGIN = process.env.APP_ORIGIN || "http://localhost:3000";
const SECRET = process.env.REALTIME_SECRET;

if (!SECRET || SECRET.length < 16) {
  console.error("REALTIME_SECRET must be set in .env (at least 16 characters)");
  process.exit(1);
}

const ALLOWED_EVENTS = new Set(["stock:low", "stock:updated"]);
const MAX_BODY_BYTES = 10_000;

function secretMatches(received: string | undefined): boolean {
  if (!received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(SECRET!);
  return a.length === b.length && timingSafeEqual(a, b);
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > MAX_BODY_BYTES) {
        reject(new Error("Body too large"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function sendJson(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

const httpServer = createServer(async (req, res) => {
  if (req.method === "POST" && req.url === "/emit") {
    if (!secretMatches(req.headers["x-realtime-secret"] as string | undefined)) {
      return sendJson(res, 401, { error: "Invalid realtime secret" });
    }
    try {
      const { event, payload } = JSON.parse(await readBody(req)) as { event?: string; payload?: unknown };
      if (!event || !ALLOWED_EVENTS.has(event)) {
        return sendJson(res, 400, { error: "Unknown event" });
      }
      io.emit(event, payload);
      console.log(`[realtime] ${event}`, payload);
      return sendJson(res, 200, { data: { delivered: true, clients: io.engine.clientsCount } });
    } catch {
      return sendJson(res, 400, { error: "Invalid request body" });
    }
  }

  if (req.method === "GET" && req.url === "/health") {
    return sendJson(res, 200, { data: { status: "ok", clients: io.engine.clientsCount } });
  }

  // Let socket.io handle its own paths; everything else is 404.
  if (!req.url?.startsWith("/socket.io")) {
    sendJson(res, 404, { error: "Not found" });
  }
});

const io = new Server(httpServer, {
  cors: { origin: ALLOWED_ORIGIN, methods: ["GET", "POST"] },
});

io.on("connection", (socket) => {
  console.log(`[realtime] client connected (${socket.id}), total: ${io.engine.clientsCount}`);
  socket.on("disconnect", () => console.log(`[realtime] client disconnected (${socket.id})`));
});

httpServer.listen(PORT, () => {
  console.log(`[realtime] WebSocket server listening on http://localhost:${PORT} (origin allowed: ${ALLOWED_ORIGIN})`);
});
