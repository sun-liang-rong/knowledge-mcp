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

export type EdgeType = "related" | "prerequisite" | "next_skill" | "related_skill";

export interface GraphEdge {
  source: string;
  target: string;
  type: EdgeType;
}

export interface KnowledgeGraph {
  edges: Map<string, GraphEdge[]>;
  reverseEdges: Map<string, GraphEdge[]>;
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
  graph: KnowledgeGraph;
}
