"use client";

import { useRouter } from "next/navigation";

/** Revient au fil en gardant la position de défilement si possible. */
export function BackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label="Retour"
      onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </button>
  );
}
