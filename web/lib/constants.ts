// Constantes partagées (utilisables côté client, sans le driver de base).

export const STATUSES = {
  a_lire: "À lire",
  interessant: "Intéressant",
  en_cours: "En cours",
  resolu: "Résolu",
  ignore: "Ignoré",
} as const;

export type Status = keyof typeof STATUSES;

export const SOURCES = ["github", "stackoverflow", "hackernews", "discourse"] as const;
export const CATEGORIES = ["ia", "outils-dev", "web", "donnees", "infra", "mobile", "autre"] as const;
