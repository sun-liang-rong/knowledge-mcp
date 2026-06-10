# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Chinese Developer Knowledge Graph containing 3,297+ structured JSON term definitions across 30 technology categories. It serves AI Coding Agents, RAG knowledge bases, IDE plugins, technical translation systems, and developer search engines.

This is a **data-only project** — no build system, no tests, no runtime code. The repository consists entirely of JSON data files and Markdown documentation.

## Repository Structure

- `terms/{category}/{term-slug}.json` — The core data. Each file is one term definition.
- `categories.json` — Master list of 30 categories with subcategories.
- `index.json` — Master index of all terms with basic metadata.
- `skill-tree.json` — Skill dependency graph data.
- `ARCHITECTURE.md` — Full architecture design for 100,000+ term scale.
- `PLAN.md` — Build plan and phased rollout strategy.
- `PROGRESS.md` — Current progress metrics.
- `README.md` — Project documentation and summary.

## Term JSON Schema

Every term file must follow this exact structure:

```json
{
  "id": "{category}_{term_slug}",
  "term": "English Term",
  "translation": "中文翻译",
  "layer": "术语层|概念层|框架层|架构层|Agent层|最佳实践层|错误案例层",
  "category": "{category}",
  "difficulty": "beginner|intermediate|advanced|expert",
  "definition": "简洁定义（中文）",
  "actual_meaning": "实际开发中的含义（中文）",
  "when_used": "使用场景（中文）",
  "example": "代码示例",
  "best_practices": ["最佳实践"],
  "common_mistakes": ["常见错误"],
  "error_cases": [{"error": "错误描述", "solution": "解决方案"}],
  "skill_tree": {
    "level": "junior|mid|senior|architect",
    "prerequisites": [],
    "next_skills": [],
    "related_skills": [],
    "scenarios": []
  },
  "related_terms": [],
  "tags": [],
  "source": "来源"
}
```

Key rules:
- `id` format: `{category}_{term_with_underscores}` (e.g., `javascript_closure`)
- `term` is always English; `translation` is always Chinese
- `definition`, `actual_meaning`, `when_used` are written in Chinese
- `example` contains runnable code with markdown code fences
- `layer` must be one of the 7 defined layers
- `difficulty` must be one of: beginner, intermediate, advanced, expert
- Filenames use lowercase-kebab-case (e.g., `virtual-dom.json`)

## Seven Knowledge Layers

```
Layer 7: Agent层       — 智能体架构、工具调用、记忆系统
Layer 6: 最佳实践层    — 设计模式、性能优化、安全策略
Layer 5: 错误案例层    — 常见错误、调试技巧、故障排查
Layer 4: 架构层        — 分布式系统、微服务、云原生
Layer 3: 框架层        — React/Vue/Spring/Django
Layer 2: 概念层        — 编程范式、数据结构、算法
Layer 1: 术语层        — 基础词汇、技术术语、缩写
```

## 30 Core Categories

| Category | Directory | Category | Directory |
|----------|-----------|----------|-----------|
| Frontend | `terms/frontend/` | AI | `terms/ai/` |
| Backend | `terms/backend/` | LLM | `terms/llm/` |
| Database | `terms/database/` | Prompt Engineering | `terms/prompt-engineering/` |
| DevOps | `terms/devops/` | RAG | `terms/rag/` |
| Cloud | `terms/cloud/` | MCP | `terms/mcp/` |
| Linux | `terms/linux/` | Agent | `terms/agent/` |
| Networking | `terms/networking/` | Claude Code | `terms/claude-code/` |
| Security | `terms/security/` | Codex | `terms/codex/` |
| Git | `terms/git/` | OpenCode | `terms/opencode/` |
| GitHub | `terms/github/` | Aider | `terms/aider/` |
| Docker | `terms/docker/` | LangGraph | `terms/langgraph/` |
| Kubernetes | `terms/kubernetes/` | NestJS | `terms/nestjs/` |
| React | `terms/react/` | Vue | `terms/vue/` |
| TypeScript | `terms/typescript/` | Node.js | `terms/nodejs/` |
| JavaScript | `terms/javascript/` | Python | `terms/python/` |
| System Design | `terms/system-design/` | Testing | `terms/testing/` |

## Working with This Project

When adding new terms:
1. Check existing files with `Glob` to avoid duplicates
2. Use the exact JSON schema above
3. Write files with the `Write` tool to `terms/{category}/{term-slug}.json`
4. Use lowercase-kebab-case for filenames
5. Ensure `id` matches `{category}_{slug_with_underscores}`

When validating terms:
- All required fields must be present
- `layer` must be one of the 7 valid values
- `difficulty` must be one of the 4 valid values
- `skill_tree.level` must be one of: junior, mid, senior, architect
- No duplicate `id` values across the project

When counting terms per category:
```bash
for dir in terms/*/; do count=$(find "$dir" -name "*.json" | wc -l); echo "$(basename $dir): $count"; done | sort -t: -k2 -rn
```
