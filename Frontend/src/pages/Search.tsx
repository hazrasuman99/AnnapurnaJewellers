import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getCategories, getSuggestions } from "../api/catalog";
import { qk } from "../api/queryClient";
import { useDebounced } from "../hooks/useDebounced";
import { addRecentSearch, clearRecentSearches, getRecentSearches } from "../lib/recentSearches";
import { Chip, ListRow, Skeleton } from "../components/ui";

/** Full-screen search (phones): suggestions as you type, recent searches, categories. */
export default function SearchPage() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [term, setTerm] = useState("");
  const [recent, setRecent] = useState<string[]>(getRecentSearches);
  const debounced = useDebounced(term);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const suggestions = useQuery({
    queryKey: qk.suggest(debounced.trim().toLowerCase()),
    queryFn: () => getSuggestions(debounced),
    enabled: debounced.trim().length >= 2,
  });
  const categories = useQuery({ queryKey: ["categories"], queryFn: getCategories, staleTime: 10 * 60_000 });

  const runSearch = (q: string) => {
    const t = q.trim();
    if (!t) return;
    addRecentSearch(t);
    navigate(`/products?search=${encodeURIComponent(t)}`);
  };
  const onSubmit = (e: FormEvent) => { e.preventDefault(); runSearch(term); };

  const typing = term.trim().length >= 2;

  return (
    <div className="max-w-2xl mx-auto px-4 py-3 space-y-6">
      <form onSubmit={onSubmit} role="search" className="relative">
        <span aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 opacity-60">🔍</span>
        <input
          ref={inputRef}
          type="search"
          enterKeyHint="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Search rings, necklaces, bangles…"
          aria-label="Search products"
          className="w-full min-h-[48px] rounded-full border border-line bg-surface pl-11 pr-4 text-base text-ink focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </form>

      {typing ? (
        <section aria-label="Suggestions">
          {suggestions.isLoading ? (
            <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" rounded="control" />)}</div>
          ) : suggestions.data && suggestions.data.length > 0 ? (
            <div className="divide-y divide-line rounded-card border border-line bg-surface overflow-hidden">
              {suggestions.data.map((s) => (
                <ListRow
                  key={`${s.type}-${s.id}`}
                  leading={s.type === "product" ? "💍" : "🏷️"}
                  title={s.name}
                  onClick={() => { addRecentSearch(term); navigate(s.type === "product" ? `/products/${s.id}` : `/products?search=${encodeURIComponent(s.name)}`); }}
                />
              ))}
              <ListRow leading="🔍" title={`See all results for “${term.trim()}”`} onClick={() => runSearch(term)} />
            </div>
          ) : (
            <p className="text-sm text-ink-muted px-1">No matches yet — press search to look through everything.</p>
          )}
        </section>
      ) : (
        <>
          {recent.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Recent</h2>
                <button type="button" className="text-sm text-accent min-h-tap px-2" onClick={() => { clearRecentSearches(); setRecent([]); }}>Clear</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((r) => <Chip key={r} onClick={() => runSearch(r)}>🕘 {r}</Chip>)}
              </div>
            </section>
          )}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Shop by category</h2>
            <div className="flex flex-wrap gap-2">
              {(categories.data ?? []).map((c) => <Chip key={c.id} onClick={() => runSearch(c.name)}>{c.name}</Chip>)}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
