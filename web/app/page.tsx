import Link from "next/link";
import { sql, STATUSES, SOURCES, CATEGORIES, type Problem, type Status } from "@/lib/db";
import { ProblemCard } from "./ProblemCard";

export const dynamic = "force-dynamic";

type Search = { status?: string; source?: string; category?: string; sort?: string };

const SORTS = {
  interet: "Intérêt",
  recent: "Récents",
  score: "Popularité",
  facile: "Plus faciles",
} as const;

function pick<T extends string>(value: string | undefined, allowed: readonly T[]): T | null {
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const status = pick(params.status, Object.keys(STATUSES) as Status[]) ?? "a_lire";
  const source = pick(params.source, SOURCES);
  const category = pick(params.category, CATEGORIES);
  const sort = pick(params.sort, Object.keys(SORTS) as (keyof typeof SORTS)[]) ?? "interet";

  // L'ordre est choisi parmi une liste fermée, donc pas d'injection possible.
  const orderBy = {
    interet: "interest DESC NULLS LAST, score DESC",
    recent: "collected_at DESC",
    score: "score DESC",
    facile: "difficulty ASC NULLS LAST, interest DESC NULLS LAST",
  }[sort];

  const problems = (await sql.query(
    `SELECT id, source, url, title, tags, score, category, difficulty, interest, summary, status, collected_at
       FROM problems
      WHERE status = $1
        AND ($2::text IS NULL OR source = $2)
        AND ($3::text IS NULL OR category = $3)
      ORDER BY ${orderBy}
      LIMIT 100`,
    [status, source, category],
  )) as Problem[];

  const counts = (await sql`SELECT status, count(*)::int AS n FROM problems GROUP BY status`) as {
    status: Status;
    n: number;
  }[];
  const countOf = (s: Status) => counts.find((c) => c.status === s)?.n ?? 0;

  const href = (patch: Partial<Search>) => {
    const next = { status, source, category, sort, ...patch };
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v) q.set(k, v);
    return `/?${q.toString()}`;
  };

  return (
    <>
      <nav className="tabs">
        {(Object.keys(STATUSES) as Status[]).map((s) => (
          <Link key={s} href={href({ status: s })} className={s === status ? "tab active" : "tab"}>
            {STATUSES[s]} <span className="count">{countOf(s)}</span>
          </Link>
        ))}
      </nav>

      <div className="filters">
        <FilterRow label="Source" items={SOURCES} current={source} make={(v) => href({ source: v })} />
        <FilterRow label="Catégorie" items={CATEGORIES} current={category} make={(v) => href({ category: v })} />
        <div className="filter-row">
          <span className="label">Tri</span>
          {(Object.keys(SORTS) as (keyof typeof SORTS)[]).map((s) => (
            <Link key={s} href={href({ sort: s })} className={s === sort ? "chip active" : "chip"}>
              {SORTS[s]}
            </Link>
          ))}
        </div>
      </div>

      {problems.length === 0 ? (
        <p className="empty">Rien ici pour l&apos;instant. Le bot passe chaque matin.</p>
      ) : (
        problems.map((p) => <ProblemCard key={p.id} p={p} />)
      )}
    </>
  );
}

function FilterRow({
  label,
  items,
  current,
  make,
}: {
  label: string;
  items: readonly string[];
  current: string | null;
  make: (v: string | undefined) => string;
}) {
  return (
    <div className="filter-row">
      <span className="label">{label}</span>
      <Link href={make(undefined)} className={current ? "chip" : "chip active"}>
        Tout
      </Link>
      {items.map((v) => (
        <Link key={v} href={make(v)} className={v === current ? "chip active" : "chip"}>
          {v}
        </Link>
      ))}
    </div>
  );
}
