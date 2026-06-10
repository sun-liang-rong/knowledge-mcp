# 中文开发者知识图谱

全网最完整的中文开发者知识图谱，包含 **3,297+ 高质量词条**，覆盖 30 个核心技术领域，服务于 AI Coding Agent、RAG 知识库、IDE 插件、技术翻译系统、开发者搜索引擎和技术问答系统。

## 项目概况

| 指标 | 数值 |
|------|------|
| 总词条数 | 3,297 |
| 核心分类 | 30 |
| 扩展分类 | 10 |
| 知识层级 | 7 层 |
| 难度梯度 | 4 级 |

## 七层知识结构

```
┌─────────────────────────────────────────────────────────────────┐
│                      Layer 7: Agent层                           │
│         智能体架构、工具调用、记忆系统、多智能体协作               │
├─────────────────────────────────────────────────────────────────┤
│                      Layer 6: 最佳实践层                        │
│         设计模式、性能优化、安全策略、代码规范                     │
├─────────────────────────────────────────────────────────────────┤
│                      Layer 5: 错误案例层                        │
│         常见错误、调试技巧、故障排查、解决方案                     │
├─────────────────────────────────────────────────────────────────┤
│                      Layer 4: 架构层                            │
│         分布式系统、微服务、云原生、系统设计                       │
├─────────────────────────────────────────────────────────────────┤
│                      Layer 3: 框架层                            │
│         React/Vue/Angular、Spring/Django/Express、              │
│         TensorFlow/PyTorch                                      │
├─────────────────────────────────────────────────────────────────┤
│                      Layer 2: 概念层                            │
│         编程范式、数据结构、算法、网络协议、数据库原理              │
├─────────────────────────────────────────────────────────────────┤
│                      Layer 1: 术语层                            │
│         基础词汇、技术术语、缩写、社区俚语                        │
└─────────────────────────────────────────────────────────────────┘
```

## 分类体系

### 各分类词条数

| 排名 | 分类 | 词条数 | | 排名 | 分类 | 词条数 |
|------|------|--------|---|------|------|--------|
| 1 | JavaScript | 207 | | 16 | Security | 100 |
| 2 | AI | 153 | | 17 | Claude Code | 100 |
| 3 | System Design | 141 | | 18 | Docker | 98 |
| 4 | DevOps | 132 | | 19 | Kubernetes | 97 |
| 5 | Database | 131 | | 20 | Networking | 94 |
| 6 | LLM | 126 | | 21 | Testing | 93 |
| 7 | Frontend | 124 | | 22 | React | 86 |
| 8 | Python | 122 | | 23 | Vue | 81 |
| 9 | Prompt Engineering | 119 | | 24 | NestJS | 81 |
| 10 | TypeScript | 118 | | 25 | Git | 75 |
| 11 | Agent | 113 | | 26 | GitHub | 73 |
| 12 | Backend | 111 | | 27 | MCP | 68 |
| 13 | Node.js | 107 | | 28 | LangGraph | 68 |
| 14 | RAG | 104 | | 29 | Linux | 65 |
| 15 | Cloud | 103 | | 30 | Codex/Aider/OpenCode | 62/61/61 |

### 30 个核心分类

| 编号 | 分类 | 说明 |
|------|------|------|
| 1 | Frontend | 前端开发（HTML/CSS/浏览器API/性能优化） |
| 2 | Backend | 后端开发（REST/GraphQL/gRPC/中间件） |
| 3 | Database | 数据库（索引/查询优化/事务/复制） |
| 4 | DevOps | 开发运维（CI/CD/监控/基础设施即代码） |
| 5 | Cloud | 云计算（AWS/Azure/GCP/Serverless） |
| 6 | Linux | 操作系统（Shell/进程管理/文件系统） |
| 7 | Networking | 网络协议（TCP/HTTP/DNS/CDN） |
| 8 | Security | 安全（XSS/CSRF/OAuth/JWT/加密） |
| 9 | Git | 版本控制（分支策略/合并/变基） |
| 10 | GitHub | 代码托管（Actions/PR/Code Review） |
| 11 | Docker | 容器化（镜像/Compose/网络/存储） |
| 12 | Kubernetes | 容器编排（Pod/Service/Deployment） |
| 13 | AI | 人工智能（机器学习/深度学习/NLP） |
| 14 | LLM | 大语言模型（GPT/Claude/微调/量化） |
| 15 | Prompt Engineering | 提示工程（CoT/Few-shot/安全） |
| 16 | RAG | 检索增强生成（向量搜索/分块/重排序） |
| 17 | MCP | 模型上下文协议（Server/Client/Tool） |
| 18 | Agent | 智能体（规划/记忆/工具调用/多智能体） |
| 19 | Claude Code | AI编程助手（CLI/Hooks/MCP集成） |
| 20 | Codex | OpenAI代码生成（API/模型/最佳实践） |
| 21 | OpenCode | 开源代码工具（VS Code/Vim/JetBrains） |
| 22 | Aider | AI编程助手（配置/Git集成/多文件编辑） |
| 23 | LangGraph | LLM工作流框架（图/节点/状态管理） |
| 24 | NestJS | Node.js企业级框架（模块/守卫/拦截器） |
| 25 | React | 前端UI库（Hooks/状态管理/SSR） |
| 26 | Vue | 渐进式前端框架（组合式API/响应式） |
| 27 | TypeScript | JavaScript超集（泛型/类型体操） |
| 28 | Node.js | JavaScript运行时（事件循环/流/模块） |
| 29 | Python | 编程语言（异步/FastAPI/Django） |
| 30 | System Design | 系统设计（分布式/缓存/消息队列） |

## 词条标准格式

每个词条采用统一的 JSON 格式，包含完整结构化数据：

```json
{
  "id": "javascript_closure",
  "term": "Closure",
  "translation": "闭包",
  "layer": "概念层",
  "category": "javascript",
  "difficulty": "intermediate",
  "definition": "函数能够访问其定义时所在的词法作用域，即使函数在该作用域之外执行。",
  "actual_meaning": "闭包是JavaScript的核心概念。当一个函数内部定义了另一个函数，内部函数可以访问外部函数的变量，即使外部函数已经执行完毕。",
  "when_used": "1. 数据封装和私有变量\n2. 回调函数和事件处理\n3. 模块模式\n4. 函数柯里化",
  "example": "```javascript\nfunction createCounter() {\n  let count = 0;\n  return {\n    increment: () => ++count,\n    getCount: () => count\n  };\n}\n```",
  "best_practices": ["避免内存泄漏", "及时释放不需要的引用", "使用闭包实现私有变量"],
  "common_mistakes": ["循环中的闭包问题", "闭包导致内存泄漏", "不理解词法作用域"],
  "error_cases": [{"error": "循环变量共享", "solution": "使用let或IIFE创建独立作用域"}],
  "skill_tree": {
    "level": "mid",
    "prerequisites": ["javascript", "scope"],
    "next_skills": ["higher_order_functions", "design_patterns"],
    "related_skills": ["scope", "prototype", "this"],
    "scenarios": ["数据封装", "回调函数", "模块化"]
  },
  "related_terms": ["scope", "lexical_environment", "garbage_collection"],
  "tags": ["JavaScript", "核心概念", "闭包"],
  "source": "MDN JavaScript文档"
}
```

### 字段说明

| 字段 | 说明 |
|------|------|
| `id` | 唯一标识符，格式：`{category}_{term_slug}` |
| `term` | 英文术语 |
| `translation` | 中文翻译 |
| `layer` | 所属知识层级（术语层/概念层/框架层/架构层/Agent层/最佳实践层/错误案例层） |
| `category` | 所属分类 |
| `difficulty` | 难度级别（beginner/intermediate/advanced/expert） |
| `definition` | 简洁定义 |
| `actual_meaning` | 实际开发中的含义 |
| `when_used` | 使用场景 |
| `example` | 代码示例 |
| `best_practices` | 最佳实践列表 |
| `common_mistakes` | 常见错误列表 |
| `error_cases` | 错误案例及解决方案 |
| `skill_tree` | 技能树关联（前置/后续/关联知识） |
| `related_terms` | 关联术语 |
| `tags` | 标签 |
| `source` | 来源 |

## 文件目录结构

```
dict/
├── README.md                # 项目说明文档
├── ARCHITECTURE.md          # 架构设计文档
├── PLAN.md                  # 构建计划
├── PROGRESS.md              # 工作进展
├── SKILL-TREE.md            # 技能树文档
├── categories.json          # 分类体系（30个主分类）
├── index.json               # 主索引
├── skill-tree.json          # 技能树数据
├── quality/                 # 质量检查
│   └── check-*.json         # 质量检查报告
├── relations/               # 关系图谱
├── scripts/                 # 工具脚本
└── terms/                   # 词条详情目录
    ├── javascript/          # 207个词条
    ├── ai/                  # 153个词条
    ├── system-design/       # 141个词条
    ├── devops/              # 132个词条
    ├── database/            # 131个词条
    ├── llm/                 # 126个词条
    ├── frontend/            # 124个词条
    ├── python/              # 122个词条
    ├── prompt-engineering/  # 119个词条
    ├── typescript/          # 118个词条
    ├── agent/               # 113个词条
    ├── backend/             # 111个词条
    ├── nodejs/              # 107个词条
    ├── rag/                 # 104个词条
    ├── cloud/               # 103个词条
    ├── security/            # 100个词条
    ├── claude-code/         # 100个词条
    ├── docker/              # 98个词条
    ├── kubernetes/          # 97个词条
    ├── networking/          # 94个词条
    ├── testing/             # 93个词条
    ├── react/               # 86个词条
    ├── vue/                 # 81个词条
    ├── nestjs/              # 81个词条
    ├── git/                 # 75个词条
    ├── github/              # 73个词条
    ├── mcp/                 # 68个词条
    ├── langgraph/           # 68个词条
    ├── linux/               # 65个词条
    ├── codex/               # 62个词条
    ├── opencode/            # 61个词条
    └── aider/               # 61个词条
```

## 成长路径覆盖

### 初级开发者 (Junior)

```
├── HTML/CSS/JavaScript 基础
├── React/Vue 基础
├── Node.js/Python 基础
├── SQL/Git 基础
└── API 基础
```

### 中级开发者 (Mid)

```
├── TypeScript 进阶
├── 框架进阶（React/Vue/NestJS）
├── 数据库进阶
├── 测试进阶
└── 安全基础
```

### 高级开发者 (Senior)

```
├── 系统设计
├── 架构模式
├── 性能优化
├── 安全进阶
└── 代码审查
```

### 架构师 (Architect)

```
├── 分布式系统
├── 微服务架构
├── 云架构
└── 技术战略
```

### AI 工程师

```
├── LLM 基础
├── 提示工程
├── RAG
├── Agent 架构
└── 模型微调
```

### DevOps 工程师

```
├── Linux 管理
├── Docker
├── Kubernetes
├── CI/CD
└── 监控告警
```

## 质量保证

- ✅ 所有词条包含完整 JSON 结构
- ✅ 中英文双语（英文术语 + 中文翻译）
- ✅ 包含可运行代码示例
- ✅ 包含常见错误和解决方案
- ✅ 包含技能树关联（前置/后续/关联知识）
- ✅ 覆盖初级到专家的完整难度梯度
- ✅ 无重复词条

## 项目价值

1. **AI Coding Agent 知识库** - 为 AI 编程助手提供结构化技术知识
2. **RAG 知识库** - 支持检索增强生成系统
3. **IDE 插件数据源** - 为编辑器/IDE 提供术语解释
4. **技术翻译系统** - 中英文技术术语对照
5. **开发者搜索引擎** - 结构化技术内容搜索
6. **技术问答系统** - 支持开发者问答场景

## 下一步计划

1. **建立术语间关联关系** - 利用 `related_terms` 和 `skill_tree` 构建知识图谱
2. **质量审查** - 抽样检查词条准确性
3. **持续扩展** - 目标 100,000+ 词条
4. **社区贡献** - 开放社区提交新词条
5. **自动更新** - 从 GitHub/文档自动发现新术语

## 许可证

MIT License
