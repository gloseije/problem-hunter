import Link from "next/link";
import type { Problem } from "@/lib/db";

export function Dots({ value, label }: { value: number | null; label: string }) {
  if (!value) return null;
  return (
    <span className="dots" title={`${label} : ${value}/5`}>
      {label} {"●".repeat(value)}
      <span className="faint">{"●".repeat(5 - value)}</span>
    </span>
  );
}

export function ProblemCard({ p }: { p: Problem }) {
  return (
    <article className="card">
      <div className="meta">
        <span className={`src src-${p.source}`}>{p.source}</span>
        {p.category && <span className="tag">{p.category}</span>}
        <Dots value={p.interest} label="intérêt" />
        <Dots value={p.difficulty} label="difficulté" />
      </div>
      <Link href={`/p/${p.id}`} className="title">
        {p.title}
      </Link>
      {p.summary && <p className="summary">{p.summary}</p>}
    </article>
  );
}
