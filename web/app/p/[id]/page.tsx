import { notFound } from "next/navigation";
import { sql, type Problem } from "@/lib/db";
import { StatusButtons } from "../../StatusButtons";
import { ProblemCard, Dots } from "../../ProblemCard";
import { saveNotes } from "../../actions";

export const dynamic = "force-dynamic";

export default async function ProblemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id)) notFound();

  const rows = (await sql`SELECT * FROM problems WHERE id = ${id}`) as (Problem & { embedding: unknown })[];
  const p = rows[0];
  if (!p) notFound();

  // Problèmes proches grâce à pgvector (distance cosinus entre embeddings).
  const similar = (await sql`
    SELECT o.id, o.source, o.url, o.title, o.tags, o.score, o.category, o.difficulty, o.interest,
           o.summary, o.status, o.collected_at
      FROM problems o, problems me
     WHERE me.id = ${id} AND o.id <> me.id
       AND me.embedding IS NOT NULL AND o.embedding IS NOT NULL
     ORDER BY o.embedding <=> me.embedding
     LIMIT 5`) as Problem[];

  const save = saveNotes.bind(null, id);

  return (
    <article className="detail">
      <div className="meta">
        <span className={`src src-${p.source}`}>{p.source}</span>
        {p.category && <span className="tag">{p.category}</span>}
        <Dots value={p.interest} label="intérêt" />
        <Dots value={p.difficulty} label="difficulté" />
      </div>
      <h1>{p.title}</h1>
      {p.summary && <p className="summary">{p.summary}</p>}
      <a href={p.url} target="_blank" rel="noreferrer" className="button">
        Voir l&apos;original ↗
      </a>

      <StatusButtons id={p.id} current={p.status} />

      {p.body && <pre className="body">{p.body.slice(0, 4000)}</pre>}

      {p.tags.length > 0 && (
        <div className="meta">
          {p.tags.map((t) => (
            <span key={t} className="tag">{t}</span>
          ))}
        </div>
      )}

      <form action={save} className="notes">
        <label htmlFor="notes">Mes notes (idée de solution, stack…)</label>
        <textarea id="notes" name="notes" defaultValue={p.notes ?? ""} rows={5} />
        <button type="submit" className="button">Enregistrer</button>
      </form>

      {similar.length > 0 && (
        <section>
          <h2>Problèmes similaires</h2>
          {similar.map((s) => (
            <ProblemCard key={s.id} p={s} />
          ))}
        </section>
      )}
    </article>
  );
}
