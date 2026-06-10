import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AppData } from "../data/types.js";

export function registerResources(server: McpServer, data: AppData) {
  // dict://categories
  server.registerResource(
    "categories",
    "dict://categories",
    {
      title: "技术类别目录",
      description: "所有技术类别及其子类别",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          text: JSON.stringify(
            data.categories.map((c) => ({
              id: c.id,
              name: c.name,
              description: c.description,
              subcategories: c.subcategories,
              termCount: data.termsByCategory.get(c.id)?.length ?? 0,
            })),
            null,
            2
          ),
        },
      ],
    })
  );

  // dict://term/{id}
  server.registerResource(
    "term",
    new ResourceTemplate("dict://term/{id}", {
      list: async () => ({
        resources: Array.from(data.terms.values()).map((t) => ({
          uri: `dict://term/${t.id}`,
          name: `${t.term} (${t.translation})`,
          mimeType: "application/json",
        })),
      }),
    }),
    {
      title: "术语详情",
      description: "获取单个术语的完整定义",
      mimeType: "application/json",
    },
    async (uri, { id }) => {
      const termId = Array.isArray(id) ? id[0] : id;
      const term = data.terms.get(termId);
      if (!term) {
        return {
          contents: [
            {
              uri: uri.href,
              text: JSON.stringify({ error: "Term not found", id: termId }),
            },
          ],
        };
      }
      return {
        contents: [
          {
            uri: uri.href,
            text: JSON.stringify(term, null, 2),
          },
        ],
      };
    }
  );

  // dict://category/{id}
  server.registerResource(
    "category",
    new ResourceTemplate("dict://category/{id}", {
      list: async () => ({
        resources: data.categories.map((c) => ({
          uri: `dict://category/${c.id}`,
          name: c.name,
          mimeType: "application/json",
        })),
      }),
    }),
    {
      title: "类别术语列表",
      description: "获取某个类别下所有术语的摘要列表",
      mimeType: "application/json",
    },
    async (uri, { id }) => {
      const catId = Array.isArray(id) ? id[0] : id;
      const category = data.categories.find((c) => c.id === catId);
      const terms = data.termsByCategory.get(catId);

      if (!category) {
        return {
          contents: [
            {
              uri: uri.href,
              text: JSON.stringify({ error: "Category not found", id: catId }),
            },
          ],
        };
      }

      const summaries = (terms || []).map((t) => ({
        id: t.id,
        term: t.term,
        translation: t.translation,
        difficulty: t.difficulty,
        definition: t.definition,
      }));

      return {
        contents: [
          {
            uri: uri.href,
            text: JSON.stringify(
              {
                category: { id: category.id, name: category.name, description: category.description },
                total: summaries.length,
                terms: summaries,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );
}
