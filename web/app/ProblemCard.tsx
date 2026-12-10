import Link from "next/link";
import { CATEGORY_LABELS, SOURCE_LABELS, type Category, type FeedItem, type Source } from "@/lib/constants";
import { timeAgo } from "@/lib/format";
import { BookmarkButton } from "./BookmarkButton";

export function Level({ value, label }: { value: number | null; label: string }) {
  if (!value) return null;
  return (
    <span className="level" title={`${label} : ${value}/5`}>
      {label}
      <span className="bars" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <i key={i} className={i <= value ? "on" : ""} />
        ))}
      </span>
    </span>
  );
}

export function SourceLine({
  p,
}: {
  p: Pick<FeedItem, "source" | "category" | "posted_at" | "collected_at"> & { kind?: string };
}) {
  return (
    <div className="kicker">
      {p.kind === "idee" && <span className="idea-badge">Idée</span>}
      <span className={`src src-${p.source}`}>{SOURCE_LABELS[p.source as Source] ?? p.source}</span>
      {p.category && <span className="rubrique">{CATEGORY_LABELS[p.category as Category] ?? p.category}</span>}
      <span className="time" suppressHydrationWarning>
        {timeAgo(p.posted_at ?? p.collected_at)}
      </span>
    </div>
  );
}

export function ProblemCard({ p, variant = "row" }: { p: FeedItem; variant?: "hero" | "row" }) {
  const lead = p.summary ?? p.excerpt;
  return (
    <article className={`story story-${variant}`}>
      <Link href={`/p/${p.id}`} className="story-link">
        {variant === "hero" && <span className="hero-badge">À la une</span>}
        <SourceLine p={p} />
        <h2 className="headline">{p.title}</h2>
        {lead && <p className="lead">{lead}</p>}
      </Link>
      <div className="story-foot">
        <Level value={p.interest} label="Intérêt" />
        <Level value={p.difficulty} label="Difficulté" />
        {p.score > 0 && <span className="score">{p.score} {p.score > 1 ? "réactions" : "réaction"}</span>}
        <BookmarkButton id={p.id} status={p.status} />
      </div>
    </article>
  );
}
