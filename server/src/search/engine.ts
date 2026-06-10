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
