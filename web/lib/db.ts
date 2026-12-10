import { neon } from "@neondatabase/serverless";

export * from "./constants";

export const sql = neon(process.env.DATABASE_URL!);
