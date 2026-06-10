import { randomUUID } from "node:crypto";
import { createServer as createHttpServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import type { AppData } from "../data/types.js";
import { createServer } from "../server.js";

export async function startHttp(data: AppData, port: number, host: string) {
  const app = createMcpExpressApp({ host });

  // Stateful sessions: each client gets its own McpServer + transport
  const sessions = new Map<string, { server: McpServer; transport: StreamableHTTPServerTransport }>();

  app.post("/mcp", async (req, res) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;
    let session = sessionId ? sessions.get(sessionId) : undefined;

    if (!session) {
      // New session: create a fresh server + transport per client
      const server = createServer(data);
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (sid: string) => {
          // Session ID is assigned when the initialize request is processed,
          // so we register the session here instead of after server.connect()
          sessions.set(sid, { server, transport });
        },
      });
      await server.connect(transport);
      // Note: do NOT sessions.set(transport.sessionId!) here — sessionId is
      // undefined until handleRequest processes the initialize request.
      session = { server, transport };
    }

    await session.transport.handleRequest(
      req as IncomingMessage,
      res as ServerResponse,
      req.body
    );
  });

  app.get("/mcp", async (req, res) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;
    const session = sessionId ? sessions.get(sessionId) : undefined;
    if (!session) {
      res.status(400).json({ error: "Invalid or missing session ID" });
      return;
    }
    await session.transport.handleRequest(
      req as IncomingMessage,
      res as ServerResponse
    );
  });

  app.delete("/mcp", async (req, res) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;
    if (sessionId && sessions.has(sessionId)) {
      const session = sessions.get(sessionId)!;
      await session.transport.close();
      sessions.delete(sessionId);
    }
    res.status(200).end();
  });

  const httpServer = createHttpServer(app);
  httpServer.listen(port, host, () => {
    console.error(`MCP server running on http://${host}:${port}/mcp`);
  });
}
