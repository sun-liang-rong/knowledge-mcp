# Dev-Dict MCP Server Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a TypeScript MCP server that exposes 3,297+ Chinese developer term definitions as Tools, Resources, and Prompts via stdio and HTTP/SSE transports.

**Architecture:** Single-process Node.js server loads all JSON term data into memory at startup, builds a Fuse.js index for fuzzy search, and registers MCP handlers. Supports dual transport (stdio + HTTP) controlled by environment variable.

**Tech Stack:** TypeScript, @modelcontextprotocol/sdk, fuse.js, zod, express, @modelcontextprotocol/express, @modelcontextprotocol/node

---

## File Structure

| Action | File | Responsibility |
|--------|------|----------------|
| Create | `server/package.json` | Project config and dependencies |
| Create | `server/tsconfig.json` | TypeScript compilation config |
| Create | `server/.env.example` | Environment variable template |
| Create | `server/src/data/types.ts` | TypeScript type definitions for term data |
| Create | `server/src/data/loader.ts` | Load JSON files from disk into memory |
| Create | `server/src/search/engine.ts` | Fuse.js search engine wrapper |
| Create | `server/src/handlers/tools.ts` | 5 MCP tool handlers |
| Create | `server/src/handlers/resources.ts` | 3 MCP resource handlers |
| Create | `server/src/handlers/prompts.ts` | 3 MCP prompt handlers |
| Create | `server/src/server.ts` | McpServer instance creation and handler registration |
| Create | `server/src/transport/stdio.ts` | Stdio transport setup |
| Create | `server/src/transport/http.ts` | HTTP/SSE transport setup with Express |
| Create | `server/src/index.ts` | Entry point, data loading and transport startup |

---

### Task 1: Project Scaffolding

**Files:**
- Create: `server/package.json`
- Create: `server/tsconfig.json`
- Create: `server/.env.example`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "dev-dict-mcp-server",
  "version": "1.0.0",
  "description": "MCP server for Chinese Developer Knowledge Graph",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "^2.0.0",
    "fuse.js": "^7.0.0",
    "zod": "^3.25.0",
    "dotenv": "^16.4.0"
  },
  "devDependencies": {
    "typescript": "^5.7.0",
    "tsx": "^4.19.0",
    "@types/node": "^22.0.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "Node16",
    "moduleResolution": "Node16",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3: Create .env.example**

```env
# Transport mode: stdio | http | both
TRANSPORT=both

# HTTP mode config
PORT=3000
HOST=localhost

# Data paths (relative to server/)
DATA_PATH=../terms
CATEGORIES_PATH=../categories.json
INDEX_PATH=../index.json
```

- [ ] **Step 4: Install dependencies**

Run: `cd server && npm install`
Expected: dependencies installed successfully

- [ ] **Step 5: Commit**

```bash
git add server/package.json server/tsconfig.json server/.env.example server/package-lock.json
git commit -m "feat: scaffold MCP server project with dependencies"
```

---

### Task 2: Type Definitions & Data Loader

**Files:**
- Create: `server/src/data/types.ts`
- Create: `server/src/data/loader.ts`

- [ ] **Step 1: Create types.ts**

```typescript
export interface TermData {
  id: string;
  term: string;
  translation: string;
  layer: string;
  category: string;
  sub_category?: string;
  difficulty: "beginner" | "intermediate" | "advanced" | "expert";
  definition: string;
  actual_meaning: string;
  when_used: string;
  example: string;
  best_practices?: string[];
  common_mistakes?: string[];
  common_misunderstanding?: string[];
  error_cases?: Array<{ error: string; description?: string; solution: string }>;
  skill_tree?: {
    level: "junior" | "mid" | "senior" | "architect";
    prerequisites?: string[];
    next_skills?: string[];
    related_skills?: string[];
    scenarios?: string[];
  };
  related_terms?: string[];
  tags?: string[];
  source?: string;
  verified?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CategoryData {
  id: string;
  name: string;
  description: string;
  subcategories: string[];
}

export interface CategoriesFile {
  categories: CategoryData[];
  metadata: {
    version: string;
    created: string;
    last_updated: string;
    total_categories: number;
    total_subcategories: number;
  };
}

export interface TermIndex {
  id: string;
  term: string;
  translation: string;
  category: string;
  difficulty: string;
  file: string;
}

export interface AppData {
  terms: Map<string, TermData>;
  categories: CategoryData[];
  termIndex: TermIndex[];
  termsByCategory: Map<string, TermData[]>;
}
```

- [ ] **Step 2: Create loader.ts**

```typescript
import { readFileSync, readdirSync, statSync } from "node:fs";
import { resolve, join } from "node:path";
import type { AppData, TermData, CategoriesFile, TermIndex } from "./types.js";

function loadJsonFile<T>(filePath: string): T {
  const absPath = resolve(filePath);
  const raw = readFileSync(absPath, "utf-8");
  return JSON.parse(raw) as T;
}

function loadTermsFromDir(dirPath: string): TermData[] {
  const terms: TermData[] = [];
  const absDir = resolve(dirPath);

  function walkDir(dir: string) {
    const entries = readdirSync(dir);
    for (const entry of entries) {
      const fullPath = join(dir, entry);
      const stat = statSync(fullPath);
      if (stat.isDirectory()) {
        walkDir(fullPath);
      } else if (entry.endsWith(".json")) {
        try {
          const term = loadJsonFile<TermData>(fullPath);
          terms.push(term);
        } catch (err) {
          console.error(`Failed to load ${fullPath}:`, err);
        }
      }
    }
  }

  walkDir(absDir);
  return terms;
}

export function loadData(baseDir: string): AppData {
  const dataPath = process.env.DATA_PATH || join(baseDir, "..", "terms");
  const categoriesPath =
    process.env.CATEGORIES_PATH || join(baseDir, "..", "categories.json");
  const indexPath =
    process.env.INDEX_PATH || join(baseDir, "..", "index.json");

  // Load terms
  const termsArray = loadTermsFromDir(dataPath);
  const terms = new Map<string, TermData>();
  const termsByCategory = new Map<string, TermData[]>();

  for (const term of termsArray) {
    terms.set(term.id, term);
    const cat = term.category;
    if (!termsByCategory.has(cat)) {
      termsByCategory.set(cat, []);
    }
    termsByCategory.get(cat)!.push(term);
  }

  // Load categories
  const categoriesFile = loadJsonFile<CategoriesFile>(categoriesPath);
  const categories = categoriesFile.categories;

  // Load index
  let termIndex: TermIndex[] = [];
  try {
    const indexFile = loadJsonFile<{ terms: TermIndex[] }>(indexPath);
    termIndex = indexFile.terms || [];
  } catch {
    // index.json may be outdated; rebuild from loaded terms
    termIndex = termsArray.map((t) => ({
      id: t.id,
      term: t.term,
      translation: t.translation,
      category: t.category,
      difficulty: t.difficulty,
      file: `terms/${t.category}/${t.id.replace(t.category + "_", "")}.json`,
    }));
  }

  console.error(
    `Loaded ${terms.size} terms, ${categories.length} categories`
  );

  return { terms, categories, termIndex, termsByCategory };
}
```

- [ ] **Step 3: Verify compilation**

Run: `cd server && npx tsc --noEmit`
Expected: no errors

- [ ] **Step 4: Commit**

```bash
git add server/src/data/types.ts server/src/data/loader.ts
git commit -m "feat: add type definitions and JSON data loader"
```

---

### Task 3: Search Engine

**Files:**
- Create: `server/src/search/engine.ts`

- [ ] **Step 1: Create engine.ts**

```typescript
import Fuse from "fuse.js";
import type { TermData } from "../data/types.js";

export interface SearchOptions {
  query: string;
  category?: string;
  difficulty?: string;
  limit?: number;
}

export class SearchEngine {
  private fuse: Fuse<TermData>;

  constructor(terms: TermData[]) {
    this.fuse = new Fuse(terms, {
      keys: [
        { name: "term", weight: 0.35 },
        { name: "translation", weight: 0.3 },
        { name: "tags", weight: 0.15 },
        { name: "definition", weight: 0.1 },
        { name: "category", weight: 0.1 },
      ],
      threshold: 0.3,
      includeScore: true,
      ignoreLocation: true,
    });
  }

  search(options: SearchOptions): TermData[] {
    const { query, category, difficulty, limit = 10 } = options;

    const results = this.fuse.search(query, { limit: limit * 3 });

    let filtered = results.map((r) => r.item);

    if (category) {
      filtered = filtered.filter((t) => t.category === category);
    }
    if (difficulty) {
      filtered = filtered.filter((t) => t.difficulty === difficulty);
    }

    return filtered.slice(0, limit);
  }
}
```

- [ ] **Step 2: Verify compilation**

Run: `cd server && npx tsc --noEmit`
Expected: no errors

- [ ] **Step 3: Commit**

```bash
git add server/src/search/engine.ts
git commit -m "feat: add Fuse.js search engine with weighted fields"
```

---

### Task 4: MCP Tool Handlers

**Files:**
- Create: `server/src/handlers/tools.ts`

- [ ] **Step 1: Create tools.ts**

```typescript
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { AppData } from "../data/types.js";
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
      description:
        "模糊搜索开发者术语，支持中英文关键词、类别和难度过滤",
      inputSchema: z.object({
        query: z.string().describe("搜索关键词，支持中英文"),
        category: z
          .string()
          .optional()
          .describe("按类别过滤，如 frontend, backend, ai"),
        difficulty: z
          .enum(["beginner", "intermediate", "advanced", "expert"])
          .optional()
          .describe("按难度过滤"),
        limit: z
          .number()
          .optional()
          .default(10)
          .describe("返回结果数量，默认10"),
      }),
    },
    async ({ query, category, difficulty, limit }) => {
      const results = search.search({
        query,
        category,
        difficulty,
        limit: limit ?? 10,
      });

      const summaries = results.map((t) => ({
        id: t.id,
        term: t.term,
        translation: t.translation,
        category: t.category,
        difficulty: t.difficulty,
        definition: t.definition,
      }));

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              { total: summaries.length, results: summaries },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // get_term
  server.registerTool(
    "get_term",
    {
      description: "获取单个术语的完整定义，包括代码示例、最佳实践和常见错误",
      inputSchema: z.object({
        id: z.string().describe("术语ID，格式为 category_term_name"),
      }),
    },
    async ({ id }) => {
      const term = data.terms.get(id);
      if (!term) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({ error: "Term not found", id }),
            },
          ],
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
      inputSchema: z.object({}),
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
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({ total: categories.length, categories }, null, 2),
          },
        ],
      };
    }
  );

  // list_terms_by_category
  server.registerTool(
    "list_terms_by_category",
    {
      description: "按类别浏览术语列表",
      inputSchema: z.object({
        category: z.string().describe("类别ID，如 frontend, backend, ai"),
        difficulty: z
          .enum(["beginner", "intermediate", "advanced", "expert"])
          .optional()
          .describe("按难度过滤"),
        limit: z
          .number()
          .optional()
          .default(50)
          .describe("返回结果数量，默认50"),
      }),
    },
    async ({ category, difficulty, limit }) => {
      let terms = data.termsByCategory.get(category);
      if (!terms) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({ error: "Category not found", category }),
            },
          ],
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
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              { category, total: summaries.length, terms: summaries },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // get_related_terms
  server.registerTool(
    "get_related_terms",
    {
      description: "查询术语的关联术语图谱，支持递归展开",
      inputSchema: z.object({
        id: z.string().describe("术语ID"),
        depth: z
          .number()
          .optional()
          .default(1)
          .describe("递归深度，默认1，最大3"),
      }),
    },
    async ({ id, depth }) => {
      const maxDepth = Math.min(depth ?? 1, 3);
      const term = data.terms.get(id);
      if (!term) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({ error: "Term not found", id }),
            },
          ],
          isError: true,
        };
      }

      const visited = new Set<string>();
      const result: Array<{
        id: string;
        term: string;
        translation: string;
        relation: string;
        depth: number;
      }> = [];

      function collectRelated(
        currentId: string,
        currentDepth: number,
        relation: string
      ) {
        if (currentDepth > maxDepth || visited.has(currentId)) return;
        visited.add(currentId);

        const currentTerm = data.terms.get(currentId);
        if (!currentTerm) return;

        const related = currentTerm.related_terms || [];
        for (const relId of related) {
          if (visited.has(relId)) continue;
          const relTerm = data.terms.get(relId);
          if (relTerm) {
            result.push({
              id: relTerm.id,
              term: relTerm.term,
              translation: relTerm.translation,
              relation,
              depth: currentDepth,
            });
            collectRelated(relId, currentDepth + 1, "indirect");
          }
        }
      }

      collectRelated(id, 1, "direct");

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              { root: { id: term.id, term: term.term, translation: term.translation }, depth: maxDepth, related: result },
              null,
              2
            ),
          },
        ],
      };
    }
  );
}
```

- [ ] **Step 2: Verify compilation**

Run: `cd server && npx tsc --noEmit`
Expected: no errors

- [ ] **Step 3: Commit**

```bash
git add server/src/handlers/tools.ts
git commit -m "feat: add 5 MCP tool handlers"
```

---

### Task 5: MCP Resource Handlers

**Files:**
- Create: `server/src/handlers/resources.ts`

- [ ] **Step 1: Create resources.ts**

```typescript
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/server";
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
      const term = data.terms.get(id);
      if (!term) {
        return {
          contents: [
            {
              uri: uri.href,
              text: JSON.stringify({ error: "Term not found", id }),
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
      const category = data.categories.find((c) => c.id === id);
      const terms = data.termsByCategory.get(id);

      if (!category) {
        return {
          contents: [
            {
              uri: uri.href,
              text: JSON.stringify({ error: "Category not found", id }),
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
```

- [ ] **Step 2: Verify compilation**

Run: `cd server && npx tsc --noEmit`
Expected: no errors

- [ ] **Step 3: Commit**

```bash
git add server/src/handlers/resources.ts
git commit -m "feat: add 3 MCP resource handlers"
```

---

### Task 6: MCP Prompt Handlers

**Files:**
- Create: `server/src/handlers/prompts.ts`

- [ ] **Step 1: Create prompts.ts**

```typescript
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { AppData } from "../data/types.js";

export function registerPrompts(server: McpServer, data: AppData) {
  // explain_term
  server.registerPrompt(
    "explain_term",
    {
      description: "解释一个开发者术语，提供中英文对照和代码示例",
      argsSchema: z.object({
        term: z.string().describe("要解释的术语名称或ID"),
        detail_level: z
          .enum(["brief", "full"])
          .optional()
          .default("full")
          .describe("详细程度：brief=简要，full=完整"),
      }),
    },
    async ({ term, detail_level }) => {
      // Try to find the term by ID or by name
      let termData = data.terms.get(term);
      if (!termData) {
        for (const t of data.terms.values()) {
          if (
            t.term.toLowerCase() === term.toLowerCase() ||
            t.translation === term
          ) {
            termData = t;
            break;
          }
        }
      }

      let contextSection = "";
      if (termData) {
        if (detail_level === "brief") {
          contextSection = `

术语参考：
- 英文: ${termData.term}
- 中文: ${termData.translation}
- 定义: ${termData.definition}
- 难度: ${termData.difficulty}`;
        } else {
          contextSection = `

术语参考：
- 英文: ${termData.term}
- 中文: ${termData.translation}
- 层级: ${termData.layer}
- 难度: ${termData.difficulty}
- 定义: ${termData.definition}
- 实际含义: ${termData.actual_meaning}
- 使用场景: ${termData.when_used}
${termData.example ? `- 代码示例:\n${termData.example}` : ""}
${termData.best_practices?.length ? `- 最佳实践: ${termData.best_practices.join("；")}` : ""}
${termData.common_mistakes?.length ? `- 常见错误: ${termData.common_mistakes.join("；")}` : ""}
${termData.related_terms?.length ? `- 相关术语: ${termData.related_terms.join(", ")}` : ""}`;
        }
      }

      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `请解释开发者术语 "${term}"，用中文回答，包含英文对照。${contextSection}`,
            },
          },
        ],
      };
    }
  );

  // compare_terms
  server.registerPrompt(
    "compare_terms",
    {
      description: "对比两个开发者术语的异同",
      argsSchema: z.object({
        term1: z.string().describe("第一个术语名称或ID"),
        term2: z.string().describe("第二个术语名称或ID"),
      }),
    },
    async ({ term1, term2 }) => {
      function findTerm(name: string) {
        let found = data.terms.get(name);
        if (!found) {
          for (const t of data.terms.values()) {
            if (
              t.term.toLowerCase() === name.toLowerCase() ||
              t.translation === name
            ) {
              found = t;
              break;
            }
          }
        }
        return found;
      }

      const t1 = findTerm(term1);
      const t2 = findTerm(term2);

      let contextSection = "";
      if (t1) {
        contextSection += `\n\n术语1参考：${t1.term}(${t1.translation}) - ${t1.definition}`;
      }
      if (t2) {
        contextSection += `\n术语2参考：${t2.term}(${t2.translation}) - ${t2.definition}`;
      }

      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `请对比以下两个开发者术语的异同："${term1}" 和 "${term2}"。从定义、使用场景、优缺点等方面进行对比，用中文回答。${contextSection}`,
            },
          },
        ],
      };
    }
  );

  // learning_path
  server.registerPrompt(
    "learning_path",
    {
      description: "生成某个技术领域的学习路径",
      argsSchema: z.object({
        category: z.string().describe("技术类别，如 frontend, backend, ai"),
        current_level: z
          .enum(["beginner", "intermediate", "advanced", "expert"])
          .optional()
          .describe("当前水平"),
      }),
    },
    async ({ category, current_level }) => {
      const catData = data.categories.find((c) => c.id === category);
      const terms = data.termsByCategory.get(category) || [];

      const byDifficulty = {
        beginner: terms.filter((t) => t.difficulty === "beginner"),
        intermediate: terms.filter((t) => t.difficulty === "intermediate"),
        advanced: terms.filter((t) => t.difficulty === "advanced"),
        expert: terms.filter((t) => t.difficulty === "expert"),
      };

      const levelInfo = current_level ? `\n当前水平: ${current_level}` : "";
      const catInfo = catData
        ? `\n类别: ${catData.name} - ${catData.description}\n子类别: ${catData.subcategories.join(", ")}`
        : "";

      const termSummary = Object.entries(byDifficulty)
        .map(
          ([level, ts) =>
            `\n${level}(${ts.length}个术语): ${ts.slice(0, 5).map((t) => `${t.term}(${t.translation})`).join(", ")}${ts.length > 5 ? " ..." : ""}`
        )
        .join("");

      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `请为"${category}"领域生成学习路径建议。${levelInfo}${catInfo}${termSummary}\n\n请按从初级到高级的顺序，推荐核心术语的学习顺序，并说明每个阶段应该掌握的关键概念。用中文回答。`,
            },
          },
        ],
      };
    }
  );
}
```

- [ ] **Step 2: Verify compilation**

Run: `cd server && npx tsc --noEmit`
Expected: no errors

- [ ] **Step 3: Commit**

```bash
git add server/src/handlers/prompts.ts
git commit -m "feat: add 3 MCP prompt handlers"
```

---

### Task 7: MCP Server Assembly & Transport Layer

**Files:**
- Create: `server/src/server.ts`
- Create: `server/src/transport/stdio.ts`
- Create: `server/src/transport/http.ts`
- Create: `server/src/index.ts`

- [ ] **Step 1: Create server.ts**

```typescript
import { McpServer } from "@modelcontextprotocol/server";
import type { AppData } from "../data/types.js";
import { SearchEngine } from "../search/engine.js";
import { registerTools } from "../handlers/tools.js";
import { registerResources } from "../handlers/resources.js";
import { registerPrompts } from "../handlers/prompts.js";

export function createServer(data: AppData): McpServer {
  const server = new McpServer({
    name: "dev-dict",
    version: "1.0.0",
  });

  const search = new SearchEngine(Array.from(data.terms.values()));

  registerTools(server, data, search);
  registerResources(server, data);
  registerPrompts(server, data);

  return server;
}
```

- [ ] **Step 2: Create transport/stdio.ts**

```typescript
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import type { McpServer } from "@modelcontextprotocol/server";

export async function startStdio(server: McpServer) {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("MCP server running on stdio");
}
```

- [ ] **Step 3: Create transport/http.ts**

```typescript
import { randomUUID } from "node:crypto";
import { createServer as createHttpServer } from "node:http";
import type { McpServer } from "@modelcontextprotocol/server";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import { createMcpExpressApp } from "@modelcontextprotocol/express";

export async function startHttp(server: McpServer, port: number, host: string) {
  const app = createMcpExpressApp();

  // Stateful: reuse transport per session
  const sessions = new Map<string, NodeStreamableHTTPServerTransport>();

  app.post("/mcp", async (req, res) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;

    let transport: NodeStreamableHTTPServerTransport;
    if (sessionId && sessions.has(sessionId)) {
      transport = sessions.get(sessionId)!;
    } else {
      transport = new NodeStreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
      });
      await server.connect(transport);

      const sid = (transport as unknown as { sessionId: string }).sessionId;
      if (sid) {
        sessions.set(sid, transport);
      }
    }

    await transport.handleRequest(req, res, req.body);
  });

  // SSE endpoint for GET requests (streamable HTTP spec)
  app.get("/mcp", async (req, res) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;
    if (!sessionId || !sessions.has(sessionId)) {
      res.status(400).json({ error: "Invalid or missing session ID" });
      return;
    }
    const transport = sessions.get(sessionId)!;
    await transport.handleRequest(req, res);
  });

  // DELETE to close session
  app.delete("/mcp", async (req, res) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;
    if (sessionId && sessions.has(sessionId)) {
      sessions.delete(sessionId);
    }
    res.status(200).end();
  });

  const httpServer = createHttpServer(app);
  httpServer.listen(port, host, () => {
    console.error(`MCP server running on http://${host}:${port}/mcp`);
  });
}
```

- [ ] **Step 4: Create index.ts**

```typescript
import "dotenv/config";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { loadData } from "./data/loader.js";
import { createServer } from "./server.js";
import { startStdio } from "./transport/stdio.js";
import { startHttp } from "./transport/http.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function main() {
  const data = loadData(__dirname);
  const server = createServer(data);

  const transport = process.env.TRANSPORT || "both";
  const port = parseInt(process.env.PORT || "3000", 10);
  const host = process.env.HOST || "localhost";

  if (transport === "stdio") {
    await startStdio(server);
  } else if (transport === "http") {
    await startHttp(server, port, host);
  } else {
    // "both" — start HTTP first, then stdio
    await startHttp(server, port, host);
    const stdioServer = createServer(data);
    await startStdio(stdioServer);
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
```

- [ ] **Step 5: Build and verify**

Run: `cd server && npm run build`
Expected: compilation successful, dist/ folder created

- [ ] **Step 6: Test stdio mode startup**

Run: `cd server && TRANSPORT=stdio DATA_PATH=../terms CATEGORIES_PATH=../categories.json INDEX_PATH=../index.json timeout 5 node dist/index.js || true`
Expected: prints "Loaded N terms, M categories" and "MCP server running on stdio"

- [ ] **Step 7: Commit**

```bash
git add server/src/server.ts server/src/transport/ server/src/index.ts
git commit -m "feat: add server assembly, stdio and HTTP transports, entry point"
```

---

### Task 8: HTTP Transport Dependencies & Final Integration

**Files:**
- Modify: `server/package.json`

- [ ] **Step 1: Add HTTP transport dependencies to package.json**

Add to `dependencies`:
```json
"@modelcontextprotocol/express": "^2.0.0",
"@modelcontextprotocol/node": "^2.0.0"
```

- [ ] **Step 2: Install new dependencies**

Run: `cd server && npm install`
Expected: @modelcontextprotocol/express and @modelcontextprotocol/node installed

- [ ] **Step 3: Rebuild**

Run: `cd server && npm run build`
Expected: compilation successful

- [ ] **Step 4: Test HTTP mode startup**

Run: `cd server && TRANSPORT=http PORT=3000 DATA_PATH=../terms CATEGORIES_PATH=../categories.json INDEX_PATH=../index.json timeout 5 node dist/index.js || true`
Expected: prints "Loaded N terms, M categories" and "MCP server running on http://localhost:3000/mcp"

- [ ] **Step 5: Test search via tool call**

Run: `cd server && echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | TRANSPORT=stdio DATA_PATH=../terms CATEGORIES_PATH=../categories.json INDEX_PATH=../index.json node dist/index.js 2>/dev/null | head -1`
Expected: JSON response listing 5 tools

- [ ] **Step 6: Commit**

```bash
git add server/package.json server/package-lock.json
git commit -m "feat: add HTTP transport dependencies and verify integration"
```

---

### Task 9: Add .gitignore & Final Polish

**Files:**
- Create: `server/.gitignore`

- [ ] **Step 1: Create server/.gitignore**

```
node_modules/
dist/
.env
```

- [ ] **Step 2: Commit**

```bash
git add server/.gitignore
git commit -m "chore: add .gitignore for server"
```

---

## Self-Review

**1. Spec coverage:**
- 5 Tools (search_terms, get_term, list_categories, list_terms_by_category, get_related_terms) → Task 4
- 3 Resources (dict://categories, dict://term/{id}, dict://category/{id}) → Task 5
- 3 Prompts (explain_term, compare_terms, learning_path) → Task 6
- Fuse.js search with weighted fields → Task 3
- stdio transport → Task 7
- HTTP/SSE transport → Task 7, Task 8
- Environment config (.env) → Task 1
- Error handling (term not found, category not found) → Task 4, Task 5
- Circular reference protection in get_related_terms → Task 4 (visited Set)

**2. Placeholder scan:** No TBD/TODO found. All steps contain complete code.

**3. Type consistency:** TermData, AppData, CategoryData types defined in Task 2 and used consistently across Tasks 3-6. SearchEngine constructor and search method signatures match usage in tools.ts.
