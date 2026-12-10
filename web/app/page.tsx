import Link from "next/link";
import { CATEGORIES, CATEGORY_LABELS, SORTS, SOURCES, SOURCE_LABELS, STATUSES, type Filters, type Sort } from "@/lib/db";
import { getCounts, getFeed, parseFilters } from "@/lib/feed";
import { todayLabel } from "@/lib/format";
import { BottomNav } from "./BottomNav";
import { Feed } from "./Feed";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const filters = parseFilters(await searchParams);
  const [{ items, hasMore }, counts] = await Promise.all([getFeed(filters), getCounts()]);

  const href = (patch: Partial<Filters>) => {
    const f = { ...filters, ...patch };
    const q = new URLSearchParams();
    if (f.status !== "a_lire") q.set("status", f.status);
    if (f.source) q.set("source", f.source);
    if (f.category) q.set("category", f.category);
    if (f.kind) q.set("kind", f.kind);
    if (f.sort !== "interet") q.set("sort", f.sort);
    const s = q.toString();
    return s ? `/?${s}` : "/";
  };

  const isFeed = filters.status === "a_lire";
  // La clé force un fil neuf quand les filtres changent.
  const feedKey = JSON.stringify(filters);

  return (
    <>
      <header className="masthead">
        <div className="masthead-row">
          <div>
            <p className="dateline">{todayLabel()}</p>
            <h1 className="brand">{isFeed ? "Problem Hunter" : STATUSES[filters.status]}</h1>
          </div>
          <span className="total">{counts[filters.status]} problèmes</span>
        </div>
      </header>

      <nav className="sections" aria-label="Rubriques">
        <Link
          href={href({ category: null, kind: null })}
          className={filters.category || filters.kind ? "section" : "section active"}
        >
          Tout
        </Link>
        <Link
          href={href({ category: null, kind: "idee" })}
          className={filters.kind === "idee" && !filters.category ? "section active" : "section"}
        >
          Idées
        </Link>
        {CATEGORIES.map((c) => (
          <Link key={c} href={href({ category: c, kind: null })} className={c === filters.category ? "section active" : "section"}>
            {CATEGORY_LABELS[c]}
          </Link>
        ))}
      </nav>

      <div className="toolbar">
        {(Object.keys(SORTS) as Sort[]).map((s) => (
          <Link key={s} href={href({ sort: s })} className={s === filters.sort ? "pill active" : "pill"}>
            {SORTS[s]}
          </Link>
        ))}
        <span className="sep" />
        {SOURCES.map((s) => (
          <Link
            key={s}
            href={href({ source: s === filters.source ? null : s })}
            className={s === filters.source ? "pill active" : "pill"}
          >
            {SOURCE_LABELS[s]}
          </Link>
        ))}
      </div>

      <main className="page">
        <Feed
          key={feedKey}
          initialItems={items}
          initialHasMore={hasMore}
          filters={filters}
          showHero={filters.sort === "interet"}
        />
      </main>

      <BottomNav current={filters.status === "ignore" ? null : filters.status} counts={counts} />
    </>
  );
}
