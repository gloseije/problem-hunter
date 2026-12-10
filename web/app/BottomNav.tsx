import Link from "next/link";
import type { Status } from "@/lib/constants";

const ICONS: Record<string, React.ReactNode> = {
  a_lire: <path d="M4 5h16M4 10h16M4 15h10M4 20h7" />,
  interessant: <path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.5L5 21V4.5a1 1 0 0 1 1-1Z" strokeLinejoin="round" />,
  en_cours: (
    <>
      <path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />
    </>
  ),
  resolu: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.5 12.2 2.4 2.4 4.8-5" />
    </>
  ),
};

const TABS: { status: Status; label: string }[] = [
  { status: "a_lire", label: "Fil" },
  { status: "interessant", label: "Sauvegardés" },
  { status: "en_cours", label: "En cours" },
  { status: "resolu", label: "Résolus" },
];

export function BottomNav({ current, counts }: { current: Status | null; counts?: Record<Status, number> }) {
  return (
    <nav className="bottom-nav" aria-label="Navigation principale">
      {TABS.map((t) => (
        <Link
          key={t.status}
          href={t.status === "a_lire" ? "/" : `/?status=${t.status}`}
          className={t.status === current ? "bn-item active" : "bn-item"}
          aria-current={t.status === current ? "page" : undefined}
        >
          <span className="bn-icon">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              {ICONS[t.status]}
            </svg>
            {counts && t.status !== "a_lire" && counts[t.status] > 0 && (
              <span className="bn-badge">{counts[t.status]}</span>
            )}
          </span>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
