import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AppData } from "./data/types.js";
import { SearchEngine } from "./search/engine.js";
import { registerTools } from "./handlers/tools.js";
import { registerResources } from "./handlers/resources.js";
import { registerPrompts } from "./handlers/prompts.js";

export function createServer(data: AppData): McpServer {
  const server = new McpServer(
    { name: "dev-dict", version: "1.0.0" },
    {
      instructions: [
        "You are connected to the Chinese Developer Knowledge Graph (开发者术语知识图谱).",
        "This server provides 3,297+ structured Chinese-English developer term definitions across 30 technology categories.",
        "Use search_terms to find terms by keyword, get_term for full details with code examples,",
        "list_categories to browse all tech domains, list_terms_by_category to explore terms in a domain,",
        "and get_related_terms to traverse the knowledge graph.",
        "All definitions, best practices, and error cases are in Chinese. Term names are in English with Chinese translations.",
      ].join(" "),
    }
  );

  const search = new SearchEngine(Array.from(data.terms.values()));

  registerTools(server, data, search);
  registerResources(server, data);
  registerPrompts(server, data);

  return server;
}
