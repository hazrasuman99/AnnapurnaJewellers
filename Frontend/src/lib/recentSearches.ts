const KEY = "aj_recent_searches";
const MAX = 8;

export function getRecentSearches(): string[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
}
export function addRecentSearch(term: string): void {
  const t = term.trim();
  if (!t) return;
  const next = [t, ...getRecentSearches().filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, MAX);
  localStorage.setItem(KEY, JSON.stringify(next));
}
export function clearRecentSearches(): void {
  localStorage.removeItem(KEY);
}
