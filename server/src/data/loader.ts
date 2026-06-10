import { readFileSync, readdirSync, statSync } from "node:fs";
import { resolve, join } from "node:path";
import type { AppData, TermData, CategoriesFile, TermIndex } from "./types.js";
import { buildGraph } from "./graph.js";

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
  const dataPath = process.env.DATA_PATH || join(baseDir, "terms");
  const categoriesPath =
    process.env.CATEGORIES_PATH || join(baseDir, "categories.json");
  const indexPath =
    process.env.INDEX_PATH || join(baseDir, "index.json");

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

  // Auto-fill categories that exist in terms but not in categories.json
  const knownCategoryIds = new Set(categories.map((c) => c.id));
  for (const catId of termsByCategory.keys()) {
    if (!knownCategoryIds.has(catId)) {
      categories.push({
        id: catId,
        name: catId,
        description: `${catId} (auto-generated)`,
        subcategories: [],
      });
      knownCategoryIds.add(catId);
    }
  }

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

  const appData: AppData = { terms, categories, termIndex, termsByCategory, graph: { edges: new Map(), reverseEdges: new Map() } };
  buildGraph(appData);

  return appData;
}
