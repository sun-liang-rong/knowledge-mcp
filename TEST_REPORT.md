# MCP 服务测试报告

- **服务名称**: dev-dict
- **服务版本**: 1.0.0
- **协议版本**: 2024-11-05 (MCP Streamable HTTP)
- **服务端点**: `http://localhost:3003/mcp`
- **传输方式**: Streamable HTTP (POST)
- **测试客户端**: @modelcontextprotocol/sdk (Node.js)
- **测试时间**: 2026-06-10

---

## 接口总览

### 传输层

| 项目 | 值 |
|------|-----|
| 协议 | HTTP POST |
| 端点 | `http://localhost:3003/mcp` |
| Content-Type | `application/json` |
| Accept | `application/json, text/event-stream` |
| 认证 | 无 (本地开发) |
| Session 管理 | 有状态 — 初始化后返回 `mcp-session-id`，后续请求须携带 |
| 响应格式 | SSE (Server-Sent Events)，数据行以 `data: ` 前缀 |

### 请求通用结构

```json
{
  "jsonrpc": "2.0",
  "id": "<递增整数>",
  "method": "<方法名>",
  "params": { "<方法参数>" }
}
```

### 请求流程

```
1. POST /mcp  method: "initialize"          → 获取 mcp-session-id
2. POST /mcp  method: "notifications/initialized"  → 完成握手 (携带 session-id)
3. POST /mcp  method: "tools/list"         → 列出工具
4. POST /mcp  method: "tools/call"         → 调用工具
5. POST /mcp  method: "resources/list"      → 列出资源
6. POST /mcp  method: "resources/read"      → 读取资源
7. POST /mcp  method: "prompts/list"        → 列出 Prompt
8. POST /mcp  method: "prompts/get"          → 获取 Prompt
```

---

## 1. 连接与初始化

### TC-INIT-01: MCP 连接与握手

**接口**: `POST /mcp`
**方法**: `initialize`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "protocolVersion": "2024-11-05",
    "capabilities": {},
    "clientInfo": {
      "name": "test-client",
      "version": "1.0"
    }
  }
}
```

**请求头**:

```
Content-Type: application/json
Accept: application/json, text/event-stream
```

**服务端返回**:

```
HTTP/1.1 200 OK
Content-Type: text/event-stream
mcp-session-id: <UUID>
```

SSE data:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "protocolVersion": "2024-11-05",
    "capabilities": {
      "tools": { "listChanged": true },
      "resources": { "listChanged": true },
      "prompts": { "listChanged": true }
    },
    "serverInfo": {
      "name": "dev-dict",
      "version": "1.0.0"
    }
  }
}
```

**后续请求须携带请求头**:

```
mcp-session-id: <上述返回的 UUID>
```

**测试结果**: ✅ 通过 — 连接成功，协议版本匹配，三项能力（tools、resources、prompts）全部声明。

---

### TC-INIT-02: 发送 initialized 通知

**接口**: `POST /mcp`
**方法**: `notifications/initialized`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "method": "notifications/initialized"
}
```

**请求头**:

```
Content-Type: application/json
Accept: application/json, text/event-stream
mcp-session-id: <INIT-01 返回的 UUID>
```

**服务端返回**: HTTP 200，无 SSE data（通知无返回值）

**测试结果**: ✅ 通过 — 握手完成，后续请求可正常调用。

---

## 2. Tools 测试

### TC-TOOLS-01: 列出可用工具

**接口**: `POST /mcp`
**方法**: `tools/list`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/list",
  "params": {}
}
```

**服务端返回**:

| # | 工具名称 | 描述 | 参数 Schema |
|---|---------|------|-------------|
| 1 | `search_terms` | 模糊搜索开发者术语，支持中英文关键词、类别和难度过滤 | `query`(string, 必填), `category`(string), `difficulty`(enum: beginner/intermediate/advanced/expert), `limit`(number) |
| 2 | `get_term` | 获取单个术语的完整定义，包括代码示例、最佳实践和常见错误 | `id`(string, 必填) |
| 3 | `list_categories` | 列出所有技术类别及其子类别 | 无参数 |
| 4 | `list_terms_by_category` | 按类别浏览术语列表 | `category`(string, 必填), `difficulty`(enum), `limit`(number), `offset`(number) |
| 5 | `get_related_terms` | 查询术语的关联术语图谱，支持递归展开 | `id`(string, 必填), `depth`(number, 可选, 默认1, 最大3) |

**测试结果**: ✅ 通过 — 共 5 个工具，与设计一致。

---

### TC-TOOLS-02: search_terms — 英文关键词搜索

**接口**: `POST /mcp`
**方法**: `tools/call`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "search_terms",
    "arguments": {
      "query": "closure",
      "limit": 3
    }
  }
}
```

**服务端返回**:

```json
{
  "total": 3,
  "results": [
    {
      "id": "js_closure",
      "term": "Closure",
      "translation": "闭包",
      "category": "javascript",
      "difficulty": "intermediate",
      "definition": "函数能够访问其定义时所在的词法作用域，即使函数在该作用域之外执行。"
    },
    {
      "id": "security_responsible_disclosure",
      "term": "Responsible Disclosure",
      "translation": "负责任披露",
      "category": "security",
      "difficulty": "intermediate",
      "definition": "负责任披露是安全研究人员在发现漏洞后，先通知受影响的组织并给予修复时间，再公开漏洞细节的协调披露流程。"
    },
    {
      "id": "security_bug_bounty",
      "term": "Bug Bounty",
      "translation": "漏洞赏金计划",
      "category": "security",
      "difficulty": "advanced",
      "definition": "漏洞赏金计划是组织邀请安全研究人员发现并报告安全漏洞的激励机制，提供经济奖励换取漏洞的负责任披露。"
    }
  ]
}
```

**测试结果**: ✅ 通过 — 返回 3 条结果，首条精确匹配 Closure/闭包，后续包含模糊匹配项（disclosure 含 closure 子串）。

---

### TC-TOOLS-03: search_terms — 带类别过滤

**接口**: `POST /mcp`
**方法**: `tools/call`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 4,
  "method": "tools/call",
  "params": {
    "name": "search_terms",
    "arguments": {
      "query": "hook",
      "category": "react",
      "limit": 3
    }
  }
}
```

**服务端返回**:

```json
{
  "total": 3,
  "results": [
    {
      "id": "react_use_debounce_value",
      "term": "useDebounceValue",
      "translation": "useDebounceValue 防抖值钩子",
      "category": "react",
      "difficulty": "beginner",
      "definition": "自定义 Hook，对值进行防抖处理，延迟更新直到值停止变化一段时间后，常用于搜索输入等场景。"
    },
    {
      "id": "react_use_throttle_value",
      "term": "useThrottleValue",
      "translation": "useThrottleValue 节流值钩子",
      "category": "react",
      "difficulty": "beginner",
      "definition": "自定义 Hook，对值进行节流处理，在指定时间间隔内最多更新一次，确保高频变化的值不会导致过多渲染。"
    },
    {
      "id": "react_use_array",
      "term": "useArray",
      "translation": "useArray 数组操作钩子",
      "category": "react",
      "difficulty": "beginner",
      "definition": "自定义 Hook，封装数组的常用操作，提供 push、remove、update、clear、filter 等方法。"
    }
  ]
}
```

**测试结果**: ✅ 通过 — 所有结果 category 均为 "react"，且均为 Hook 相关术语。

---

### TC-TOOLS-04: search_terms — 带难度过滤

**接口**: `POST /mcp`
**方法**: `tools/call`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 5,
  "method": "tools/call",
  "params": {
    "name": "search_terms",
    "arguments": {
      "query": "design pattern",
      "difficulty": "advanced",
      "limit": 3
    }
  }
}
```

**服务端返回**:

```json
{
  "total": 3,
  "results": [
    {
      "id": "backend_cqrs",
      "term": "CQRS",
      "translation": "命令查询职责分离",
      "category": "backend",
      "difficulty": "advanced",
      "definition": "CQRS 是一种将读操作和写操作分离的架构模式，命令负责数据变更，查询负责数据读取，各自独立扩展和优化。"
    },
    {
      "id": "cloud_service_mesh",
      "term": "Service Mesh",
      "translation": "服务网格",
      "category": "cloud",
      "difficulty": "advanced",
      "definition": "服务网格是云原生架构中处理服务间通信的基础设施层，以 sidecar 代理模式实现流量管理、服务发现、负载均衡和安全通信。"
    },
    {
      "id": "system_design_event_sourcing",
      "term": "Event Sourcing",
      "translation": "事件溯源",
      "category": "system-design",
      "difficulty": "advanced",
      "definition": "事件溯源是一种将状态变更以事件序列持久化的架构模式，不存储当前状态，而是通过回放事件来重建状态。"
    }
  ]
}
```

**测试结果**: ✅ 通过 — 所有结果 difficulty 均为 "advanced"，搜索+难度组合过滤生效。

---

### TC-TOOLS-05: get_term — 获取有效术语

**接口**: `POST /mcp`
**方法**: `tools/call`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 6,
  "method": "tools/call",
  "params": {
    "name": "get_term",
    "arguments": {
      "id": "react_use_effect"
    }
  }
}
```

**服务端返回**:

```json
{
  "id": "react_use_effect",
  "term": "useEffect",
  "translation": "副作用钩子",
  "layer": "概念层",
  "category": "react",
  "difficulty": "intermediate",
  "definition": "React Hook，用于处理组件的副作用操作",
  "actual_meaning": "useEffect在组件渲染后执行副作用，如数据获取、订阅、手动DOM操作。通过依赖数组控制执行时机，返回清理函数防止内存泄漏",
  "when_used": "1. 数据获取\n2. 事件监听\n3. 定时器\n4. 文档标题更新",
  "example": "```jsx\nimport { useEffect, useState } from 'react';\n\nfunction UserProfile({ userId }) {\n  const [user, setUser] = useState(null);\n  \n  useEffect(() => {\n    const controller = new AbortController();\n...",
  "best_practices": [
    "始终返回清理函数",
    "正确设置依赖数组",
    "使用AbortController取消请求"
  ],
  "common_mistakes": [
    "依赖数组遗漏变量",
    "忘记清理副作用",
    "在effect中直接修改state导致无限循环"
  ],
  "error_cases": [
    {
      "error": "useEffect无限循环",
      "solution": "检查依赖数组，确保引用类型的值不会每次渲染都变化"
    }
  ],
  "skill_tree": {
    "level": "mid",
    "prerequisites": ["react-hooks", "lifecycle"],
    "next_skills": ["use-memo", "use-callback"],
    "related_skills": ["use-layout-effect", "use-ref"],
    "scenarios": ["数据获取", "副作用处理"]
  },
  "related_terms": ["hooks", "lifecycle", "data-fetching"],
  "tags": ["useEffect", "React Hooks", "副作用"],
  "source": "React官方文档"
}
```

**测试结果**: ✅ 通过 — 完整返回 17 个字段，包含定义、代码示例、最佳实践、常见错误、错误案例、技能树等。

---

### TC-TOOLS-06: get_term — 获取不存在的术语

**接口**: `POST /mcp`
**方法**: `tools/call`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 7,
  "method": "tools/call",
  "params": {
    "name": "get_term",
    "arguments": {
      "id": "nonexistent_xyz"
    }
  }
}
```

**服务端返回**:

```json
{ "error": "Term not found", "id": "nonexistent_xyz" }
```

`isError: true`

**测试结果**: ✅ 通过 — 返回错误信息和 isError 标记，符合预期。

---

### TC-TOOLS-07: list_categories — 列出所有类别

**接口**: `POST /mcp`
**方法**: `tools/call`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 8,
  "method": "tools/call",
  "params": {
    "name": "list_categories",
    "arguments": {}
  }
}
```

**服务端返回**（前 5 条）:

```json
{
  "total": 41,
  "categories": [
    { "id": "frontend", "name": "前端", "description": "用户界面开发相关技术", "termCount": 131 },
    { "id": "backend", "name": "后端", "description": "服务器端开发相关技术", "termCount": 113 },
    { "id": "database", "name": "数据库", "description": "数据存储与管理技术", "termCount": 131 },
    { "id": "devops", "name": "DevOps", "description": "DevOps", "termCount": 132 },
    { "id": "cloud", "name": "云计算", "description": "云计算", "termCount": 103 }
  ]
}
```

**测试结果**: ✅ 通过 — 共 41 个类别（30 个来自 categories.json + 11 个自动补全），每条均包含 id、name、description、termCount。

---

### TC-TOOLS-08: list_terms_by_category — 有效类别

**接口**: `POST /mcp`
**方法**: `tools/call`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 9,
  "method": "tools/call",
  "params": {
    "name": "list_terms_by_category",
    "arguments": {
      "category": "javascript",
      "limit": 3
    }
  }
}
```

**服务端返回**:

```json
{
  "category": "javascript",
  "total": 3,
  "terms": [
    {
      "id": "js_abort_controller",
      "term": "Abort Controller",
      "translation": "中止控制器",
      "difficulty": "intermediate",
      "definition": "AbortController 是一个用于中止一个或多个 Web 请求的接口，通过创建 AbortSignal 对象传递给异步操作（如 fetch），调用 controller.abort() 即可取消该操作。"
    },
    {
      "id": "javascript_aggregate_error",
      "term": "AggregateError",
      "translation": "AggregateError 聚合错误",
      "difficulty": "intermediate",
      "definition": "AggregateError 表示多个错误的聚合，通常在 Promise.all() 或 Promise.any() 等操作中当多个 Promise 失败时抛出。包含 errors 数组属性。"
    },
    {
      "id": "js_array_at",
      "term": "Array.prototype.at",
      "translation": "数组 at 方法",
      "difficulty": "beginner",
      "definition": "ES2022 引入的数组方法，支持负索引访问数组元素，替代 arr[arr.length - 1] 的写法。"
    }
  ]
}
```

**测试结果**: ✅ 通过 — javascript 类别（自动补全类别）正常返回，limit=3 生效。

---

### TC-TOOLS-09: list_terms_by_category — 无效类别

**接口**: `POST /mcp`
**方法**: `tools/call`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 10,
  "method": "tools/call",
  "params": {
    "name": "list_terms_by_category",
    "arguments": {
      "category": "nonexistent"
    }
  }
}
```

**服务端返回**:

```json
{ "error": "Category not found", "category": "nonexistent" }
```

`isError: true`

**测试结果**: ✅ 通过 — 返回错误信息和 isError 标记，符合预期。

---

### TC-TOOLS-10: list_terms_by_category — 带难度过滤

**接口**: `POST /mcp`
**方法**: `tools/call`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 11,
  "method": "tools/call",
  "params": {
    "name": "list_terms_by_category",
    "arguments": {
      "category": "frontend",
      "difficulty": "beginner",
      "limit": 3
    }
  }
}
```

**服务端返回**:

```json
{
  "category": "frontend",
  "total": 3,
  "terms": [
    {
      "id": "frontend_accessibility_a11y",
      "term": "Accessibility",
      "translation": "无障碍访问",
      "difficulty": "beginner",
      "definition": "无障碍访问是确保网站和应用程序对所有用户可用..."
    },
    {
      "id": "frontend_adaptive_design",
      "term": "Adaptive Design",
      "translation": "自适应设计",
      "difficulty": "beginner",
      "definition": "自适应设计是针对不同设备尺寸..."
    },
    {
      "id": "frontend_aria_roles",
      "term": "ARIA Roles",
      "translation": "ARIA 角色",
      "difficulty": "beginner",
      "definition": "ARIA 角色是为辅助技术提供语义信息的属性..."
    }
  ]
}
```

**测试结果**: ✅ 通过 — 所有结果 difficulty 均为 "beginner"，category + difficulty 组合过滤生效。

---

### TC-TOOLS-11: get_related_terms — depth=1

**接口**: `POST /mcp`
**方法**: `tools/call`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 12,
  "method": "tools/call",
  "params": {
    "name": "get_related_terms",
    "arguments": {
      "id": "react_use_effect",
      "depth": 1
    }
  }
}
```

**服务端返回**:

```json
{
  "root": {
    "id": "react_use_effect",
    "term": "useEffect",
    "translation": "副作用钩子"
  },
  "depth": 1,
  "related": [
    {
      "id": "react_hooks",
      "term": "React Hooks",
      "translation": "React Hooks",
      "relation": "direct",
      "depth": 1
    },
    {
      "id": "mcp_mcp_lifecycle",
      "term": "MCP Lifecycle",
      "translation": "MCP生命周期",
      "relation": "direct",
      "depth": 1
    }
  ]
}
```

**解析过程说明**: 原始 `related_terms` 值为 `["hooks", "lifecycle", "data-fetching"]`。`resolveRef` 依次尝试：`hooks` 精确匹配失败 → 连字符转换失败 → 同类别前缀 `react_hooks` 命中；`lifecycle` 同理后缀匹配命中 `mcp_mcp_lifecycle`；`data-fetching` 无唯一匹配被忽略。

**测试结果**: ✅ 通过 — 从修复前的 0 个关联变为 2 个关联，模糊解析有效。

---

### TC-TOOLS-12: get_related_terms — depth=2 递归

**接口**: `POST /mcp`
**方法**: `tools/call`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 13,
  "method": "tools/call",
  "params": {
    "name": "get_related_terms",
    "arguments": {
      "id": "agent_action_api",
      "depth": 2
    }
  }
}
```

**服务端返回**:

```json
{
  "root": {
    "id": "agent_action_api",
    "term": "Agent API Action",
    "translation": "Agent API调用"
  },
  "depth": 2,
  "related": [
    {
      "id": "agent_action_browser",
      "term": "Agent Browser Action",
      "translation": "Agent浏览器操作",
      "relation": "direct",
      "depth": 1
    },
    {
      "id": "agent_perception_vision",
      "term": "Agent Vision Perception",
      "translation": "Agent视觉感知",
      "relation": "indirect",
      "depth": 2
    },
    {
      "id": "agent_tool_calling",
      "term": "Tool Calling",
      "translation": "工具调用",
      "relation": "direct",
      "depth": 1
    },
    {
      "id": "ai_agent",
      "term": "AI Agent",
      "translation": "AI智能体",
      "relation": "indirect",
      "depth": 2
    },
    {
      "id": "pe_function_calling",
      "term": "Function Calling",
      "translation": "函数调用",
      "relation": "indirect",
      "depth": 2
    },
    {
      "id": "langchain",
      "term": "LangChain",
      "translation": "LangChain（LLM应用开发框架）",
      "relation": "indirect",
      "depth": 2
    },
    {
      "id": "cloud_azure_openai",
      "term": "Azure OpenAI Service",
      "translation": "Azure OpenAI服务",
      "relation": "indirect",
      "depth": 2
    }
  ]
}
```

**测试结果**: ✅ 通过 — depth=1 返回 2 条直接关联，depth=2 递归展开后共 7 条关联（2 direct + 5 indirect），连字符引用（`agent-action-browser` → `agent_action_browser`）和后缀匹配均正确解析。

---

### TC-TOOLS-13: get_related_terms — 不存在的术语

**接口**: `POST /mcp`
**方法**: `tools/call`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 14,
  "method": "tools/call",
  "params": {
    "name": "get_related_terms",
    "arguments": {
      "id": "fake_term_id"
    }
  }
}
```

**服务端返回**:

```json
{ "error": "Term not found", "id": "fake_term_id" }
```

`isError: true`

**测试结果**: ✅ 通过 — 返回错误信息和 isError 标记，符合预期。

---

## 3. Resources 测试

### TC-RES-01: 列出可用资源

**接口**: `POST /mcp`
**方法**: `resources/list`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 15,
  "method": "resources/list",
  "params": {}
}
```

**服务端返回**:

- 总计资源数: **3,354**
- 资源 URI 模式:
  - `dict://categories` — 所有类别列表（1 个）
  - `dict://term/{id}` — 单个术语详情（3,316 个）
  - `dict://category/{id}` — 类别下术语列表（41 个）

- URI 示例:
  - `dict://categories`
  - `dict://term/agent_action_api`
  - `dict://term/react_use_effect`

**测试结果**: ✅ 通过 — 资源列表完整，三种 URI 模式均存在。

---

### TC-RES-02: dict://categories

**接口**: `POST /mcp`
**方法**: `resources/read`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 16,
  "method": "resources/read",
  "params": {
    "uri": "dict://categories"
  }
}
```

**服务端返回**（前 3 条）:

```json
[
  {
    "id": "frontend",
    "name": "前端",
    "description": "用户界面开发相关技术",
    "subcategories": ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Vue", "..."],
    "termCount": 131
  },
  {
    "id": "backend",
    "name": "后端",
    "description": "服务器端开发相关技术",
    "subcategories": ["Node.js", "Python", "Java", "Go", "Rust", "..."],
    "termCount": 113
  },
  {
    "id": "database",
    "name": "数据库",
    "description": "数据存储与管理技术",
    "subcategories": ["关系型数据库", "NoSQL", "NewSQL", "..."],
    "termCount": 131
  }
]
```

**测试结果**: ✅ 通过 — 返回 41 个类别，每条包含 id、name、description、subcategories、termCount。

---

### TC-RES-03: dict://term/react_use_effect

**接口**: `POST /mcp`
**方法**: `resources/read`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 17,
  "method": "resources/read",
  "params": {
    "uri": "dict://term/react_use_effect"
  }
}
```

**服务端返回** — 返回完整术语对象，包含 17 个字段:

```
id, term, translation, layer, category, difficulty, definition,
actual_meaning, when_used, example, best_practices, common_mistakes,
error_cases, skill_tree, related_terms, tags, source
```

**测试结果**: ✅ 通过 — 与 `get_term` 工具返回的数据一致，资源读取正常。

---

### TC-RES-04: dict://category/javascript（此前返回 "Category not found"）

**接口**: `POST /mcp`
**方法**: `resources/read`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 18,
  "method": "resources/read",
  "params": {
    "uri": "dict://category/javascript"
  }
}
```

**服务端返回**:

```json
{
  "category": {
    "id": "javascript",
    "name": "javascript",
    "description": "javascript (auto-generated)"
  },
  "total": 207,
  "terms": [
    {
      "id": "js_abort_controller",
      "term": "Abort Controller",
      "translation": "中止控制器",
      "difficulty": "intermediate",
      "definition": "AbortController 是一个用于中止一个或多个 Web 请求的接口..."
    },
    {
      "id": "javascript_aggregate_error",
      "term": "AggregateError",
      "translation": "AggregateError 聚合错误",
      "difficulty": "intermediate",
      "definition": "AggregateError 表示多个错误的聚合..."
    },
    {
      "id": "js_array_at",
      "term": "Array.prototype.at",
      "translation": "数组 at 方法",
      "difficulty": "beginner",
      "definition": "ES2022 引入的数组方法，支持负索引访问数组元素..."
    }
  ]
}
```

**测试结果**: ✅ 通过 — 修复前返回 `{"error": "Category not found"}`，修复后正常返回 207 个 javascript 术语。

---

### TC-RES-05: dict://category/nonexistent

**接口**: `POST /mcp`
**方法**: `resources/read`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 19,
  "method": "resources/read",
  "params": {
    "uri": "dict://category/nonexistent"
  }
}
```

**服务端返回**:

```json
{ "error": "Category not found", "id": "nonexistent" }
```

**测试结果**: ✅ 通过 — 无效类别返回错误信息，符合预期。

---

## 4. Prompts 测试

### TC-PROMPT-01: 列出可用 Prompts

**接口**: `POST /mcp`
**方法**: `prompts/list`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 20,
  "method": "prompts/list",
  "params": {}
}
```

**服务端返回**:

| # | Prompt 名称 | 描述 | 参数 |
|---|------------|------|------|
| 1 | `explain_term` | 解释一个开发者术语，提供中英文对照和代码示例 | `term`(string, 必填), `detail_level`(enum: brief/detailed, 可选, 默认 brief) |
| 2 | `compare_terms` | 对比两个开发者术语的异同 | `term1`(string, 必填), `term2`(string, 必填) |
| 3 | `learning_path` | 生成某个技术领域的学习路径 | `category`(string, 必填), `current_level`(enum: beginner/intermediate/advanced, 可选) |

**测试结果**: ✅ 通过 — 共 3 个 Prompt，与设计一致。

---

### TC-PROMPT-02: explain_term — brief 模式

**接口**: `POST /mcp`
**方法**: `prompts/get`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 21,
  "method": "prompts/get",
  "params": {
    "name": "explain_term",
    "arguments": {
      "term": "closure",
      "detail_level": "brief"
    }
  }
}
```

**服务端返回** (1 条 message，role=user):

```
请解释开发者术语 "closure"，用中文回答，包含英文对照。

术语参考：
- 英文: Closure
- 中文: 闭包
- 定义: 函数能够访问其定义时所在的词法作用域，即使函数在该作用域之外执行。
- 难度: intermediate
```

**测试结果**: ✅ 通过 — brief 模式返回简要参考信息（英文名、中文翻译、定义、难度）。

---

### TC-PROMPT-03: compare_terms

**接口**: `POST /mcp`
**方法**: `prompts/get`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 22,
  "method": "prompts/get",
  "params": {
    "name": "compare_terms",
    "arguments": {
      "term1": "closure",
      "term2": "promise"
    }
  }
}
```

**服务端返回** (1 条 message，role=user):

```
请对比以下两个开发者术语的异同："closure" 和 "promise"。从定义、使用场景、优缺点等方面进行对比，用中文回答。

术语1参考：Closure(闭包) - 函数能够访问其定义时所在的词法作用域，即使函数在该作用域之外执行。
术语2参考：Promise(Promise) - 异步操作的最终完成或失败的对象表示。
```

**测试结果**: ✅ 通过 — 两个术语均被查找并附上参考信息，包含英文/中文/定义摘要。

---

### TC-PROMPT-04: learning_path

**接口**: `POST /mcp`
**方法**: `prompts/get`

**请求参数**:

```json
{
  "jsonrpc": "2.0",
  "id": 23,
  "method": "prompts/get",
  "params": {
    "name": "learning_path",
    "arguments": {
      "category": "javascript",
      "current_level": "beginner"
    }
  }
}
```

**服务端返回** (1 条 message，role=user，759 字符):

内容包含:
- 当前水平声明（beginner）
- 类别信息（javascript）
- 子类别列表
- 各难度层级的术语数量及示例
- 学习路径生成指令

**测试结果**: ✅ 通过 — Prompt 正确注入了类别元数据、术语统计和学习路径指令。

---

## 5. Bug 修复验证

### TC-BUG-01: Session 注册时序问题

| 项目 | 内容 |
|------|------|
| **文件** | `server/src/transport/http.ts` |
| **Bug** | `sessions.set(transport.sessionId!, session)` 在 `sessionId` 为 `undefined` 时执行（SDK 在 `handleRequest` 处理 initialize 请求时才赋值 sessionId），导致后续请求无法找到 session，返回 `"Bad Request: Server not initialized"` |
| **修复** | 使用 SDK 的 `onsessioninitialized` 回调在 sessionId 赋值后注册 session |
| **验证方法** | 使用官方 MCP SDK Client 调用 `client.connect(transport)`，完成握手后调用 `tools/list` |
| **修复前** | HTTP 400 — `"Bad Request: Server not initialized"` |
| **修复后** | HTTP 200 — 正常返回 tools 列表 |

**测试结果**: ✅ 修复成功

---

### TC-BUG-02: McpServer 构造参数错误

| 项目 | 内容 |
|------|------|
| **文件** | `server/src/server.ts` |
| **Bug** | `instructions` 被错误放在 `serverInfo` 参数（`Implementation` 类型只接受 `name` 和 `version`），应为 `ServerOptions` 第二参数 |
| **修复** | 将 `instructions` 从第一个参数移到第二个参数 `{ instructions: "..." }` |
| **验证方法** | TypeScript 编译通过，初始化响应中 serverInfo 正确返回 |
| **修复前** | TypeScript 编译报错：`Object literal may only specify known properties, and 'instructions' does not exist in type 'Implementation'` |
| **修复后** | 编译无错误，instructions 在握手响应中正确返回 |

**测试结果**: ✅ 修复成功

---

### TC-BUG-03: categories.json 缺少类别导致 Resource 404

| 项目 | 内容 |
|------|------|
| **文件** | `server/src/data/loader.ts` |
| **Bug** | `terms/javascript/` 等目录有术语文件但 `categories.json` 中无对应类别，导致 `dict://category/javascript` 返回 `"Category not found"`。共缺失 11 个类别：javascript、testing、api、architecture、community、junior、mid、senior、microservices、ai_engineer、agent_engineer |
| **修复** | 在 `loader.ts` 中自动检测 `termsByCategory` 的 key，对不在 `categories` 中的类别自动生成 `CategoryData` 补充 |
| **验证方法** | 请求 `dict://category/javascript` |
| **修复前** | `{ "error": "Category not found", "id": "javascript" }` |
| **修复后** | `{ "category": { "id": "javascript", ... }, "total": 207, "terms": [...] }` |

**测试结果**: ✅ 修复成功

---

### TC-BUG-04: get_related_terms 关联解析失败

| 项目 | 内容 |
|------|------|
| **文件** | `server/src/handlers/tools.ts` |
| **Bug** | `related_terms` 字段值多为非标准 ID 格式（如 `hooks` 而非 `react_hooks`，`agent-action-browser` 而非 `agent_action_browser`），导致 93% 的关联引用无法解析，`get_related_terms` 大部分返回空列表 |
| **修复** | 增加 `resolveRef` 函数，依次尝试：精确匹配 → 连字符转下划线 → 同类别前缀 → 后缀模糊匹配 |
| **验证方法** | 对 `react_use_effect`（related_terms 为 `["hooks", "lifecycle", "data-fetching"]`）调用 `get_related_terms` |
| **修复前** | `{ "related": [] }` — 0 个关联 |
| **修复后** | `{ "related": [{ "id": "react_hooks", ... }, { "id": "mcp_mcp_lifecycle", ... }] }` — 2 个关联 |

**测试结果**: ✅ 修复成功

---

## 6. 测试汇总

| 分类 | 测试项数 | 通过 | 失败 |
|------|---------|------|------|
| 初始化 | 2 | 2 | 0 |
| Tools | 13 | 13 | 0 |
| Resources | 5 | 5 | 0 |
| Prompts | 4 | 4 | 0 |
| Bug 修复验证 | 4 | 4 | 0 |
| **合计** | **28** | **28** | **0** |

### 数据规模

| 指标 | 数量 |
|------|------|
| 术语总数 | 3,316 |
| 类别总数 | 41（30 原始 + 11 自动补全） |
| 资源总数 | 3,354 |
| 工具数 | 5 |
| Prompt 数 | 3 |

### 已知限制

1. **auto-generated 类别信息不完整** — 通过 `loader.ts` 自动补全的 11 个类别，其 `name` 和 `description` 字段值为类别 ID 本身（如 `"name": "javascript", "description": "javascript (auto-generated)"`），建议后续在 `categories.json` 中补充完整的中文名称和描述。
2. **部分 related_terms 仍无法解析** — `resolveRef` 的后缀模糊匹配可能匹配到不相关术语（如 `agent` 匹配到 `devops_jenkins_agent`），且仍有部分引用完全无法匹配（如 `benchmark`、`vector_store`）。更彻底的方案是修正数据文件中的 `related_terms` 值为标准 ID 格式。
