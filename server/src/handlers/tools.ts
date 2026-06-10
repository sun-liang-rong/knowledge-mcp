import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { AppData, EdgeType } from "../data/types.js";
import { SearchEngine } from "../search/engine.js";

export function registerTools(
  server: McpServer,
  data: AppData,
  search: SearchEngine
) {
  // search_terms
  server.registerTool(
    "search_terms",
    {
      description: "模糊搜索开发者术语，支持中英文关键词、类别和难度过滤",
      inputSchema: {
        query: z.string().describe("搜索关键词，支持中英文"),
        category: z.string().optional().describe("按类别过滤，如 frontend, backend, ai"),
        difficulty: z.enum(["beginner", "intermediate", "advanced", "expert"]).optional().describe("按难度过滤"),
        limit: z.number().optional().describe("返回结果数量，默认10"),
      },
    },
    async ({ query, category, difficulty, limit }) => {
      const results = search.search({ query, category, difficulty, limit: limit ?? 10 });
      const summaries = results.map((t) => ({
        id: t.id,
        term: t.term,
        translation: t.translation,
        category: t.category,
        difficulty: t.difficulty,
        definition: t.definition,
      }));
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ total: summaries.length, results: summaries }, null, 2) }],
      };
    }
  );

  // get_term
  server.registerTool(
    "get_term",
    {
      description: "获取单个术语的完整定义，包括代码示例、最佳实践和常见错误",
      inputSchema: {
        id: z.string().describe("术语ID，格式为 category_term_name"),
      },
    },
    async ({ id }) => {
      const term = data.terms.get(id);
      if (!term) {
        return {
          content: [{ type: "text" as const, text: JSON.stringify({ error: "Term not found", id }) }],
          isError: true,
        };
      }
      return {
        content: [{ type: "text" as const, text: JSON.stringify(term, null, 2) }],
      };
    }
  );

  // list_categories
  server.registerTool(
    "list_categories",
    {
      description: "列出所有技术类别及其子类别",
    },
    async () => {
      const categories = data.categories.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        subcategories: c.subcategories,
        termCount: data.termsByCategory.get(c.id)?.length ?? 0,
      }));
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ total: categories.length, categories }, null, 2) }],
      };
    }
  );

  // list_terms_by_category
  server.registerTool(
    "list_terms_by_category",
    {
      description: "按类别浏览术语列表",
      inputSchema: {
        category: z.string().describe("类别ID，如 frontend, backend, ai"),
        difficulty: z.enum(["beginner", "intermediate", "advanced", "expert"]).optional().describe("按难度过滤"),
        limit: z.number().optional().describe("返回结果数量，默认50"),
      },
    },
    async ({ category, difficulty, limit }) => {
      let terms = data.termsByCategory.get(category);
      if (!terms) {
        return {
          content: [{ type: "text" as const, text: JSON.stringify({ error: "Category not found", category }) }],
          isError: true,
        };
      }
      if (difficulty) {
        terms = terms.filter((t) => t.difficulty === difficulty);
      }
      const summaries = terms.slice(0, limit ?? 50).map((t) => ({
        id: t.id,
        term: t.term,
        translation: t.translation,
        difficulty: t.difficulty,
        definition: t.definition,
      }));
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ category, total: summaries.length, terms: summaries }, null, 2) }],
      };
    }
  );

  // get_related_terms
  server.registerTool(
    "get_related_terms",
    {
      description: "查询术语的关联术语图谱，支持递归展开和关系类型过滤",
      inputSchema: {
        id: z.string().describe("术语ID"),
        depth: z.number().optional().describe("递归深度，默认1，最大3"),
        relation_type: z.enum(["related", "prerequisite", "next_skill", "related_skill"]).optional().describe("按关系类型过滤"),
      },
    },
    async ({ id, depth, relation_type }) => {
      const maxDepth = Math.min(depth ?? 1, 3);
      const term = data.terms.get(id);
      if (!term) {
        return {
          content: [{ type: "text" as const, text: JSON.stringify({ error: "Term not found", id }) }],
          isError: true,
        };
      }

      const visited = new Set<string>();
      const result: Array<{ id: string; term: string; translation: string; relation: string; type: EdgeType; depth: number }> = [];

      function collect(currentId: string, currentDepth: number, relation: string) {
        if (currentDepth > maxDepth || visited.has(currentId)) return;
        visited.add(currentId);
        const outEdges = data.graph.edges.get(currentId) || [];
        for (const edge of outEdges) {
          if (relation_type && edge.type !== relation_type) continue;
          if (visited.has(edge.target)) continue;
          const targetTerm = data.terms.get(edge.target);
          if (!targetTerm) continue;
          result.push({
            id: targetTerm.id,
            term: targetTerm.term,
            translation: targetTerm.translation,
            relation,
            type: edge.type,
            depth: currentDepth,
          });
          collect(edge.target, currentDepth + 1, "indirect");
        }
      }
      collect(id, 1, "direct");

      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            root: { id: term.id, term: term.term, translation: term.translation },
            depth: maxDepth,
            related: result,
          }, null, 2),
        }],
      };
    }
  );

  // get_term_graph
  server.registerTool(
    "get_term_graph",
    {
      description: "获取术语的知识图谱子图，包含节点和边，支持可视化",
      inputSchema: {
        id: z.string().describe("术语ID"),
        depth: z.number().optional().describe("展开深度，默认2，最大3"),
        relation_type: z.enum(["related", "prerequisite", "next_skill", "related_skill"]).optional().describe("按关系类型过滤"),
      },
    },
    async ({ id, depth, relation_type }) => {
      const maxDepth = Math.min(depth ?? 2, 3);
      const term = data.terms.get(id);
      if (!term) {
        return {
          content: [{ type: "text" as const, text: JSON.stringify({ error: "Term not found", id }) }],
          isError: true,
        };
      }

      const visitedNodes = new Map<string, { id: string; term: string; translation: string; category: string; difficulty: string }>();
      const collectedEdges: Array<{ source: string; target: string; type: EdgeType }> = [];

      function collect(currentId: string, currentDepth: number) {
        if (currentDepth > maxDepth) return;
        const currentTerm = data.terms.get(currentId);
        if (!currentTerm) return;

        if (!visitedNodes.has(currentId)) {
          visitedNodes.set(currentId, {
            id: currentTerm.id,
            term: currentTerm.term,
            translation: currentTerm.translation,
            category: currentTerm.category,
            difficulty: currentTerm.difficulty,
          });
        }

        if (currentDepth === maxDepth) return;

        const outEdges = data.graph.edges.get(currentId) || [];
        for (const edge of outEdges) {
          if (relation_type && edge.type !== relation_type) continue;
          if (!data.terms.has(edge.target)) continue;

          collectedEdges.push({ source: edge.source, target: edge.target, type: edge.type });

          if (!visitedNodes.has(edge.target)) {
            collect(edge.target, currentDepth + 1);
          }
        }
      }
      collect(id, 0);

      // Deduplicate edges
      const seenEdges = new Set<string>();
      const uniqueEdges = collectedEdges.filter((e) => {
        const key = `${e.source}->${e.target}:${e.type}`;
        if (seenEdges.has(key)) return false;
        seenEdges.add(key);
        return true;
      });

      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            root: id,
            depth: maxDepth,
            nodes: Array.from(visitedNodes.values()),
            edges: uniqueEdges,
          }, null, 2),
        }],
      };
    }
  );
}
