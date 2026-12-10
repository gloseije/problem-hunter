import { neon } from "@neondatabase/serverless";
import type { Status } from "./constants";

export { STATUSES, SOURCES, CATEGORIES, type Status } from "./constants";

export const sql = neon(process.env.DATABASE_URL!);

export type Problem = {
  id: number;
  source: string;
  url: string;
  title: string;
  body: string | null;
  tags: string[];
  score: number;
  author: string | null;
  posted_at: string | null;
  collected_at: string;
  category: string | null;
  difficulty: number | null;
  interest: number | null;
  summary: string | null;
  status: Status;
  notes: string | null;
};

