import {
  sql,
  STATUSES,
  SOURCES,
  CATEGORIES,
  KINDS,
  SORTS,
  PAGE_SIZE,
  type Filters,
  type FeedItem,
  type Status,
  type Sort,
} from "./db";

function pick<T extends string>(value: unknown, allowed: readonly T[]): T | null {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

/** Transforme des paramètres d'URL (non fiables) en filtres valides. */
export function parseFilters(raw: Record<string, unknown>): Filters {
  return {
    status: pick(raw.status, Object.keys(STATUSES) as Status[]) ?? "a_lire",
    source: pick(raw.source, SOURCES),
    category: pick(raw.category, CATEGORIES),
    kind: pick(raw.kind, KINDS),
    sort: pick(raw.sort, Object.keys(SORTS) as Sort[]) ?? "interet",
  };
}

// L'ordre est choisi dans une liste fermée : pas d'injection possible.
// L'id en dernier garantit un ordre stable d'une page à l'autre.
const ORDER_BY: Record<Sort, string> = {
  interet: "interest DESC NULLS LAST, score DESC, id DESC",
  recent: "coalesce(posted_at, collected_at) DESC, id DESC",
  score: "score DESC, id DESC",
  facile: "difficulty ASC NULLS LAST, interest DESC NULLS LAST, id DESC",
};

/** Une page du fil. On demande un élément de plus pour savoir s'il en reste. */
export async function getFeed(f: Filters, offset = 0): Promise<{ items: FeedItem[]; hasMore: boolean }> {
  const safeOffset = Math.max(0, Math.floor(offset));
  const rows = (await sql.query(
    `SELECT id, source, title, summary, category, kind, difficulty, interest, score, status,
            posted_at, collected_at,
            nullif(left(regexp_replace(coalesce(body, ''), '\\s+', ' ', 'g'), 220), '') AS excerpt
       FROM problems
      WHERE status = $1
        AND ($2::text IS NULL OR source = $2)
        AND ($3::text IS NULL OR category = $3)
        AND ($4::text IS NULL OR kind = $4)
      ORDER BY ${ORDER_BY[f.sort]}
      LIMIT $5 OFFSET $6`,
    [f.status, f.source, f.category, f.kind, PAGE_SIZE + 1, safeOffset],
  )) as FeedItem[];
  return { items: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

export async function getCounts(): Promise<Record<Status, number>> {
  const rows = (await sql`SELECT status, count(*)::int AS n FROM problems GROUP BY status`) as {
    status: Status;
    n: number;
  }[];
  const counts = { a_lire: 0, interessant: 0, en_cours: 0, resolu: 0, ignore: 0 };
  for (const r of rows) counts[r.status] = r.n;
  return counts;
}
