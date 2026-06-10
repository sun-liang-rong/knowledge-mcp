import "dotenv/config";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { loadData } from "./data/loader.js";
import { createServer } from "./server.js";
import { startStdio } from "./transport/stdio.js";
import { startHttp } from "./transport/http.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// __dirname is server/dist/ when compiled, go up 2 levels to reach project root (dict/)
const projectRoot = join(dirname(__filename), "..", "..");

async function main() {
  const data = loadData(projectRoot);

  const transport = process.env.TRANSPORT || "both";
  const port = parseInt(process.env.PORT || "3000", 10);
  const host = process.env.HOST || "localhost";

  if (transport === "stdio") {
    const server = createServer(data);
    await startStdio(server);
  } else if (transport === "http") {
    await startHttp(data, port, host);
  } else {
    // "both" — HTTP creates per-client servers internally, stdio needs its own
    await startHttp(data, port, host);
    const stdioServer = createServer(data);
    await startStdio(stdioServer);
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
