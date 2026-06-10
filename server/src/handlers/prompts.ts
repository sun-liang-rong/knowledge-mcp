import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { AppData } from "../data/types.js";

export function registerPrompts(server: McpServer, data: AppData) {
  // explain_term
  server.registerPrompt(
    "explain_term",
    {
      description: "解释一个开发者术语，提供中英文对照和代码示例",
      argsSchema: {
        term: z.string().describe("要解释的术语名称或ID"),
        detail_level: z.enum(["brief", "full"]).optional().describe("详细程度：brief=简要，full=完整"),
      },
    },
    async ({ term, detail_level }) => {
      let termData = data.terms.get(term);
      if (!termData) {
        for (const t of data.terms.values()) {
          if (t.term.toLowerCase() === term.toLowerCase() || t.translation === term) {
            termData = t;
            break;
          }
        }
      }

      let contextSection = "";
      if (termData) {
        if (detail_level === "brief") {
          contextSection = `\n\n术语参考：\n- 英文: ${termData.term}\n- 中文: ${termData.translation}\n- 定义: ${termData.definition}\n- 难度: ${termData.difficulty}`;
        } else {
          contextSection = `\n\n术语参考：\n- 英文: ${termData.term}\n- 中文: ${termData.translation}\n- 层级: ${termData.layer}\n- 难度: ${termData.difficulty}\n- 定义: ${termData.definition}\n- 实际含义: ${termData.actual_meaning}\n- 使用场景: ${termData.when_used}\n${termData.example ? `- 代码示例:\n${termData.example}` : ""}\n${termData.best_practices?.length ? `- 最佳实践: ${termData.best_practices.join("；")}` : ""}\n${termData.common_mistakes?.length ? `- 常见错误: ${termData.common_mistakes.join("；")}` : ""}\n${termData.related_terms?.length ? `- 相关术语: ${termData.related_terms.join(", ")}` : ""}`;
        }
      }

      return {
        messages: [
          {
            role: "user" as const,
            content: { type: "text" as const, text: `请解释开发者术语 "${term}"，用中文回答，包含英文对照。${contextSection}` },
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
      argsSchema: {
        term1: z.string().describe("第一个术语名称或ID"),
        term2: z.string().describe("第二个术语名称或ID"),
      },
    },
    async ({ term1, term2 }) => {
      function findTerm(name: string) {
        let found = data.terms.get(name);
        if (!found) {
          for (const t of data.terms.values()) {
            if (t.term.toLowerCase() === name.toLowerCase() || t.translation === name) {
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
            role: "user" as const,
            content: { type: "text" as const, text: `请对比以下两个开发者术语的异同："${term1}" 和 "${term2}"。从定义、使用场景、优缺点等方面进行对比，用中文回答。${contextSection}` },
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
      argsSchema: {
        category: z.string().describe("技术类别，如 frontend, backend, ai"),
        current_level: z.enum(["beginner", "intermediate", "advanced", "expert"]).optional().describe("当前水平"),
      },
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
          ([level, ts]) =>
            `\n${level}(${ts.length}个术语): ${ts.slice(0, 5).map((t) => `${t.term}(${t.translation})`).join(", ")}${ts.length > 5 ? " ..." : ""}`
        )
        .join("");

      return {
        messages: [
          {
            role: "user" as const,
            content: { type: "text" as const, text: `请为"${category}"领域生成学习路径建议。${levelInfo}${catInfo}${termSummary}\n\n请按从初级到高级的顺序，推荐核心术语的学习顺序，并说明每个阶段应该掌握的关键概念。用中文回答。` },
          },
        ],
      };
    }
  );
}
