import { notFound } from "next/navigation";
import { sql, type FeedItem, type Problem } from "@/lib/db";
import { StatusButtons } from "../../StatusButtons";
import { ProblemCard, Level, SourceLine } from "../../ProblemCard";
import { BookmarkButton } from "../../BookmarkButton";
import { BackButton } from "../../BackButton";
import { BottomNav } from "../../BottomNav";
import { saveNotes } from "../../actions";

export const dynamic = "force-dynamic";

export default async function ProblemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id)) notFound();

  const rows = (await sql`
    SELECT id, source, url, title, body, tags, score, author, posted_at, collected_at,
           category, kind, difficulty, interest, summary, status, notes
      FROM problems WHERE id = ${id}`) as Problem[];
  const p = rows[0];
  if (!p) notFound();

  // « À lire aussi » : les plus proches par distance cosinus entre embeddings (pgvector).
  const similar = (await sql`
    SELECT o.id, o.source, o.title, o.summary, o.category, o.kind, o.difficulty, o.interest, o.score,
           o.status, o.posted_at, o.collected_at,
           nullif(left(regexp_replace(coalesce(o.body, ''), '[[:space:]]+', ' ', 'g'), 220), '') AS excerpt
      FROM problems o, problems me
     WHERE me.id = ${id} AND o.id <> me.id
       AND me.embedding IS NOT NULL AND o.embedding IS NOT NULL
     ORDER BY o.embedding <=> me.embedding
     LIMIT 5`) as FeedItem[];

  const save = saveNotes.bind(null, id);

  return (
    <>
      <header className="topbar">
        <BackButton />
        <BookmarkButton id={p.id} status={p.status} />
      </header>

      <main className="page">
        <article className="reader">
          <SourceLine p={p} />
          <h1 className="reader-title">{p.title}</h1>
          {p.summary && <p className="reader-lead">{p.summary}</p>}
          <div className="byline">
            {p.author && <span>par {p.author}</span>}
            {p.score > 0 && <span>{p.score} {p.score > 1 ? "réactions" : "réaction"}</span>}
            <Level value={p.interest} label="Intérêt" />
            <Level value={p.difficulty} label="Difficulté" />
          </div>

          <a href={p.url} target="_blank" rel="noreferrer" className="cta">
            Lire l&apos;original ↗
          </a>

          {p.body && <div className="reader-body">{p.body.slice(0, 6000)}</div>}

          {p.tags.length > 0 && (
            <div className="tags">
              {p.tags.map((t) => (
                <span key={t} className="tag">
                  {t}
                </span>
              ))}
            </div>
          )}

          <section className="panel">
            <h2 className="panel-title">Où j&apos;en suis</h2>
            <StatusButtons id={p.id} current={p.status} />
            <form action={save} className="notes">
              <label htmlFor="notes">Mes notes (idée de solution, stack…)</label>
              <textarea id="notes" name="notes" defaultValue={p.notes ?? ""} rows={4} />
              <button type="submit" className="cta small">
                Enregistrer
              </button>
            </form>
          </section>
        </article>

        {similar.length > 0 && (
          <section className="related">
            <h2 className="related-title">À lire aussi</h2>
            {similar.map((s) => (
              <ProblemCard key={s.id} p={s} />
            ))}
          </section>
        )}
      </main>

      <BottomNav current={null} />
    </>
  );
}
