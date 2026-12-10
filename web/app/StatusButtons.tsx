"use client";

import { useTransition } from "react";
import { setStatus } from "./actions";
import { STATUSES, type Status } from "@/lib/constants";

export function StatusButtons({ id, current }: { id: number; current: Status }) {
  const [pending, start] = useTransition();
  return (
    <div className="status-row" aria-busy={pending}>
      {(Object.keys(STATUSES) as Status[]).map((s) => (
        <button
          key={s}
          className={s === current ? "chip active" : "chip"}
          disabled={pending || s === current}
          onClick={() => start(() => setStatus(id, s))}
        >
          {STATUSES[s]}
        </button>
      ))}
    </div>
  );
}
