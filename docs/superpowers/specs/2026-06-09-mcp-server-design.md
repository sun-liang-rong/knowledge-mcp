# 中文开发者知识图谱 MCP 服务设计

## 概述

为中文开发者知识图谱（3,297+ JSON 术语定义）构建 MCP 服务，支持：
- AI Coding Agent（Claude Code、Copilot、Cursor）实时查询术语
- RAG 系统 / 知识库接入语义检索

## 架构

```
┌─────────────────────────────────────────────┐
│              MCP Server (TS/Node)            │
│                                             │
│  ┌───────────┐  ┌──────────────────────┐    │
│  │ Data Layer │  │   Search Engine      │    │
│  │ - Loader   │  │   - Fuse.js          │    │
│  │ - Index    │  │   - 模糊/关键词/标签  │    │
│  │ - Cache    │  │   - 中英文双向        │    │
│  └─────┬─────┘  └──────────┬───────────┘    │
│        │                   │                │
│  ┌─────┴───────────────────┴───────────┐    │
│  │            MCP Handler               │    │
│  │  - Tools    - Resources   - Prompts  │    │
│  └─────────────────┬───────────────────┘    │
│                    │                        │
│         ┌──────────┴──────────┐             │
│         │  Transport Layer    │             │
│         │  - stdio  - HTTP/SSE│             │
│         └─────────────────────┘             │
└─────────────────────────────────────────────┘
```

**启动流程**：Loader 读取 `terms/**/*.json` + `categories.json` + `index.json` → 构建内存索引 → Fuse.js 初始化搜索 → 注册 MCP handlers → 启动传输层。

**数据流**：Client 请求 → Transport → MCP Handler → Search/Index → 返回结果。

## MCP 能力

### Tools（5个）

| Tool | 描述 | 参数 |
|------|------|------|
| `search_terms` | 模糊搜索术语 | `query: string`, `category?: string`, `difficulty?: string`, `limit?: number` |
| `get_term` | 获取术语完整定义 | `id: string` |
| `list_categories` | 列出所有类别 | 无 |
| `list_terms_by_category` | 按类别浏览术语 | `category: string`, `difficulty?: string`, `limit?: number` |
| `get_related_terms` | 查询关联术语图谱 | `id: string`, `depth?: number`（默认1，最大3，递归时维护已访问集合避免循环引用） |

### Resources（3个 URI 模板）

| URI | 描述 | 返回 |
|-----|------|------|
| `dict://categories` | 类别目录 | 所有类别及子类别列表 |
| `dict://term/{id}` | 单个术语详情 | 完整 JSON 定义 |
| `dict://category/{id}` | 类别下所有术语 | 术语摘要列表 |

### Prompts（3个模板）

| Prompt | 描述 | 参数 |
|--------|------|------|
| `explain_term` | 解释术语 | `term: string`, `detail_level?: "brief"\|"full"` |
| `compare_terms` | 对比两个术语 | `term1: string`, `term2: string` |
| `learning_path` | 生成学习路径 | `category: string`, `current_level?: string` |

## 搜索引擎

使用 Fuse.js 做模糊搜索，搜索字段和权重：

| 字段 | 权重 | 说明 |
|------|------|------|
| `term` | 0.35 | 英文术语名，最高优先 |
| `translation` | 0.30 | 中文翻译，次高优先 |
| `tags` | 0.15 | 标签匹配 |
| `definition` | 0.10 | 定义内容 |
| `category` | 0.10 | 类别名 |

**搜索特性**：
- 中英文双向：输入 "闭包" 能匹配到 `closure`，输入 "closure" 也能匹配
- 支持按 `category`、`difficulty` 过滤
- `threshold` 设为 0.3（平衡精确与召回）
- 返回结果按 Fuse.js 相关度排序，默认最多返回 10 条

**索引构建**：启动时从内存数据构建 Fuse 实例，无需持久化。

## 项目结构

```
dict/
├── terms/                    # 现有数据（不动）
├── categories.json           # 现有数据（不动）
├── index.json                # 现有数据（不动）
├── server/                   # MCP 服务（新增）
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── index.ts          # 入口，启动传输层
│   │   ├── server.ts         # MCP Server 注册（tools/resources/prompts）
│   │   ├── transport/
│   │   │   ├── stdio.ts      # stdio 传输
│   │   │   └── http.ts       # HTTP/SSE 传输
│   │   ├── data/
│   │   │   ├── loader.ts     # 加载 JSON 数据到内存
│   │   │   └── types.ts      # TypeScript 类型定义
│   │   ├── search/
│   │   │   └── engine.ts     # Fuse.js 搜索引擎
│   │   └── handlers/
│   │       ├── tools.ts      # 5个 Tool handlers
│   │       ├── resources.ts  # 3个 Resource handlers
│   │       └── prompts.ts    # 3个 Prompt handlers
│   └── .env.example
├── ARCHITECTURE.md
├── CLAUDE.md
└── ...
```

## 技术选型

| 包 | 用途 |
|----|------|
| `@modelcontextprotocol/sdk` | MCP 官方 SDK |
| `fuse.js` | 模糊搜索引擎 |
| `zod` | 参数校验（MCP SDK 配套） |
| `dotenv` | 环境变量 |
| `express` + `cors` | HTTP 传输层 |
| `typescript` / `tsx` | 开发编译 |

## 配置

```env
# 传输模式：stdio | http | both
TRANSPORT=both

# HTTP 模式配置
PORT=3000
HOST=localhost

# 数据路径（相对于 server/）
DATA_PATH=../terms
CATEGORIES_PATH=../categories.json
INDEX_PATH=../index.json
```

## 错误处理

- **术语不存在**：返回 MCP 错误码 `-32001`，消息 "Term not found: {id}"
- **类别不存在**：返回 MCP 错误码 `-32002`，消息 "Category not found: {id}"
- **搜索无结果**：正常返回空数组 `[]`，不是错误
- **数据加载失败**：启动时直接 crash 并输出明确错误信息（文件路径、原因）

## 启动方式

### stdio 模式（给 Claude Code 等本地 Agent）

```json
// claude_desktop_config.json 或 .claude/settings.json
{
  "mcpServers": {
    "dev-dict": {
      "command": "node",
      "args": ["server/dist/index.js"],
      "env": { "TRANSPORT": "stdio" }
    }
  }
}
```

### HTTP 模式（给 RAG 系统、远程客户端）

```bash
TRANSPORT=http PORT=3000 node server/dist/index.js
# 端点: http://localhost:3000/mcp
```

### 双模式

```bash
TRANSPORT=both PORT=3000 node server/dist/index.js
# stdio 和 HTTP 同时运行
```

## 开发命令

```bash
cd server
npm install       # 安装依赖
npm run dev       # tsx 监听模式开发
npm run build     # 编译到 dist/
npm start         # 运行编译后代码
```

## 成功标准

1. stdio 模式下，Claude Code 能成功调用所有 5 个 Tools
2. HTTP 模式下，能通过 `/mcp` 端点访问所有能力
3. 搜索 "闭包" 能返回 `closure` 相关术语
4. 搜索 "closure" 能返回中文翻译结果
5. 启动时间 < 3 秒（加载 3K+ JSON 文件）
6. 内存占用 < 100MB
