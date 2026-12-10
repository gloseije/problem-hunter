"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FeedItem, Filters } from "@/lib/constants";
import { loadMore } from "./actions";
import { ProblemCard } from "./ProblemCard";

/** Fil avec défilement infini : la page suivante se charge quand on approche du bas. */
export function Feed({
  initialItems,
  initialHasMore,
  filters,
  showHero,
}: {
  initialItems: FeedItem[];
  initialHasMore: boolean;
  filters: Filters;
  showHero: boolean;
}) {
  const [items, setItems] = useState(initialItems);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  const next = useCallback(async () => {
    if (busy.current || !hasMore) return;
    busy.current = true;
    setLoading(true);
    setError(false);
    try {
      const page = await loadMore(filters, items.length);
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...page.items.filter((p) => !seen.has(p.id))];
      });
      setHasMore(page.hasMore);
    } catch {
      setError(true);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [filters, hasMore, items.length]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore || error) return;
    const io = new IntersectionObserver((entries) => entries[0].isIntersecting && next(), {
      rootMargin: "600px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [next, hasMore, error]);

  if (items.length === 0) {
    return <p className="empty">Rien ici pour l&apos;instant. Le bot passe chaque matin à 6 h 17.</p>;
  }

  const [first, ...rest] = items;

  return (
    <div className="feed">
      {showHero ? <ProblemCard p={first} variant="hero" /> : <ProblemCard p={first} />}
      {rest.map((p) => (
        <ProblemCard key={p.id} p={p} />
      ))}

      <div ref={sentinel} className="feed-end">
        {loading && <span className="spinner" aria-label="Chargement" />}
        {error && (
          <button className="pill" onClick={next}>
            Réessayer
          </button>
        )}
        {!hasMore && !loading && <span className="muted">Vous êtes à jour ✓</span>}
        {hasMore && !loading && !error && (
          <button className="pill" onClick={next}>
            Charger plus
          </button>
        )}
      </div>
    </div>
  );
}
