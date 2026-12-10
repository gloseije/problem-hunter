"use server";

import { revalidatePath } from "next/cache";
import { sql, STATUSES, type Status } from "@/lib/db";

export async function setStatus(id: number, status: Status) {
  if (!(status in STATUSES)) throw new Error("Statut invalide");
  await sql`UPDATE problems SET status = ${status} WHERE id = ${id}`;
  revalidatePath("/");
  revalidatePath(`/p/${id}`);
}

export async function saveNotes(id: number, formData: FormData) {
  const notes = String(formData.get("notes") ?? "").slice(0, 5000);
  await sql`UPDATE problems SET notes = ${notes} WHERE id = ${id}`;
  revalidatePath(`/p/${id}`);
}
