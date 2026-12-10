"use client";

import { useState, useTransition } from "react";
import { setStatus } from "./actions";
import type { Status } from "@/lib/constants";

/** Sauvegarder / retirer, comme le marque-page d'une appli d'actu. */
export function BookmarkButton({ id, status }: { id: number; status: Status }) {
  const [saved, setSaved] = useState(status === "interessant");
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      className={saved ? "icon-btn saved" : "icon-btn"}
      aria-label={saved ? "Retirer des sauvegardés" : "Sauvegarder"}
      aria-pressed={saved}
      disabled={pending}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const next = !saved;
        setSaved(next);
        start(async () => {
          try {
            await setStatus(id, next ? "interessant" : "a_lire");
          } catch {
            setSaved(!next);
          }
        });
      }}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.5L5 21V4.5a1 1 0 0 1 1-1Z"
          fill={saved ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
