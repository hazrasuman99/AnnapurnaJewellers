import api from "./client";

export interface Suggestion { type: string; id: string; name: string; }
export interface Category { id: string; name: string; }

/** Type-ahead suggestions (needs ≥ 2 characters). */
export async function getSuggestions(q: string, limit = 8): Promise<Suggestion[]> {
  if (q.trim().length < 2) return [];
  const { data } = await api.get<Suggestion[]>("/products/suggest", { params: { q: q.trim(), limit } });
  return Array.isArray(data) ? data : [];
}

export async function getCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>("/master/categories");
  return Array.isArray(data) ? data : [];
}
