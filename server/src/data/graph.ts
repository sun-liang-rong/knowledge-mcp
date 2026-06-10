import type { AppData, GraphEdge, EdgeType } from "./types.js";

function normalize(s: string): string {
  return s.toLowerCase().replace(/-/g, "_").replace(/\s+/g, "_");
}

function buildRefIndex(data: AppData): Map<string, string[]> {
  const index = new Map<string, Set<string>>();

  function add(key: string, id: string) {
    let set = index.get(key);
    if (!set) {
      set = new Set();
      index.set(key, set);
    }
    set.add(id);
  }

  for (const id of data.terms.keys()) {
    const n = normalize(id);
    add(n, id);
    // Add suffix segments: "react_use_effect" -> "use_effect", "effect"
    const parts = id.split("_");
    for (let i = 1; i < parts.length; i++) {
      const segment = parts.slice(i).join("_");
      add(normalize(segment), id);
    }
  }

  // Also index by term name and translation
  for (const [id, term] of data.terms) {
    if (term.term) add(normalize(term.term), id);
    if (term.translation) add(normalize(term.translation), id);
  }

  // Convert sets to arrays
  const result = new Map<string, string[]>();
  for (const [key, set] of index) {
    result.set(key, Array.from(set));
  }
  return result;
}

function resolveRef(
  ref: string,
  category: string,
  validIds: Set<string>,
  refIndex: Map<string, string[]>
): string | undefined {
  // 1. Exact match
  if (validIds.has(ref)) return ref;

  // 2. Hyphen -> underscore
  const underscored = ref.replace(/-/g, "_");
  if (underscored !== ref && validIds.has(underscored)) return underscored;

  // 3. Same-category prefix
  const withPrefix = `${category}_${ref}`;
  if (validIds.has(withPrefix)) return withPrefix;
  const withPrefixUs = `${category}_${underscored}`;
  if (validIds.has(withPrefixUs)) return withPrefixUs;

  // 4. Lookup via ref index (normalized)
  const key = normalize(ref);
  const candidates = refIndex.get(key);
  if (!candidates || candidates.length === 0) return undefined;

  // Prefer same-category match
  const sameCat = candidates.filter((c) => c.startsWith(category + "_"));
  if (sameCat.length === 1) return sameCat[0];
  if (candidates.length === 1) return candidates[0];

  return undefined; // ambiguous
}

function addEdge(
  edges: Map<string, GraphEdge[]>,
  source: string,
  target: string,
  type: EdgeType
) {
  let list = edges.get(source);
  if (!list) {
    list = [];
    edges.set(source, list);
  }
  list.push({ source, target, type });
}

export function buildGraph(data: AppData) {
  const validIds = new Set(data.terms.keys());
  const refIndex = buildRefIndex(data);
  const edges = new Map<string, GraphEdge[]>();
  const reverseEdges = new Map<string, GraphEdge[]>();

  let resolved = 0;
  let ambiguous = 0;
  let unresolved = 0;

  function resolve(ref: string, category: string): string | undefined {
    const result = resolveRef(ref, category, validIds, refIndex);
    if (result) resolved++;
    else {
      const key = normalize(ref);
      const candidates = refIndex.get(key);
      if (candidates && candidates.length > 1) ambiguous++;
      else unresolved++;
    }
    return result;
  }

  // Process related_terms
  for (const [id, term] of data.terms) {
    const cat = term.category;
    for (const ref of term.related_terms || []) {
      const target = resolve(ref, cat);
      if (target) {
        addEdge(edges, id, target, "related");
        addEdge(reverseEdges, target, id, "related");
      }
    }
  }

  // Process skill_tree
  for (const [id, term] of data.terms) {
    const cat = term.category;
    const st = term.skill_tree;
    if (!st) continue;

    for (const ref of st.prerequisites || []) {
      const target = resolve(ref, cat);
      if (target) {
        addEdge(edges, id, target, "prerequisite");
        addEdge(reverseEdges, target, id, "next_skill");
      }
    }

    for (const ref of st.next_skills || []) {
      const target = resolve(ref, cat);
      if (target) {
        addEdge(edges, id, target, "next_skill");
        addEdge(reverseEdges, target, id, "prerequisite");
      }
    }

    for (const ref of st.related_skills || []) {
      const target = resolve(ref, cat);
      if (target) {
        addEdge(edges, id, target, "related_skill");
        addEdge(reverseEdges, target, id, "related_skill");
      }
    }
  }

  // Deduplicate edges per node
  for (const [key, list] of edges) {
    const seen = new Set<string>();
    edges.set(
      key,
      list.filter((e) => {
        const k = `${e.target}:${e.type}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
    );
  }
  for (const [key, list] of reverseEdges) {
    const seen = new Set<string>();
    reverseEdges.set(
      key,
      list.filter((e) => {
        const k = `${e.source}:${e.type}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
    );
  }

  const totalEdges = Array.from(edges.values()).reduce((s, l) => s + l.length, 0);
  const nodesWithEdges = edges.size;
  console.error(
    `Knowledge graph: ${totalEdges} edges, ${nodesWithEdges} nodes with outgoing edges (resolved=${resolved}, ambiguous=${ambiguous}, unresolved=${unresolved})`
  );

  data.graph = { edges, reverseEdges };
}
