// Constantes et types partagés (utilisables côté client, sans le driver de base).

export const STATUSES = {
  a_lire: "À lire",
  interessant: "Sauvegardé",
  en_cours: "En cours",
  resolu: "Résolu",
  ignore: "Ignoré",
} as const;

export type Status = keyof typeof STATUSES;

export const SOURCES = ["github", "stackoverflow", "hackernews", "discourse", "vc"] as const;
export type Source = (typeof SOURCES)[number];

export const SOURCE_LABELS: Record<Source, string> = {
  github: "GitHub",
  stackoverflow: "Stack Overflow",
  hackernews: "Hacker News",
  discourse: "Forums",
  vc: "Investisseurs",
};

export const CATEGORIES = ["ia", "outils-dev", "web", "donnees", "infra", "mobile", "autre"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  ia: "IA",
  "outils-dev": "Outils dev",
  web: "Web",
  donnees: "Données",
  infra: "Infra",
  mobile: "Mobile",
  autre: "Autre",
};

export const SORTS = {
  interet: "À la une",
  recent: "Récents",
  score: "Populaires",
  facile: "Plus faciles",
} as const;
export type Sort = keyof typeof SORTS;

export const KINDS = ["probleme", "idee"] as const;
export type Kind = (typeof KINDS)[number];

export const PAGE_SIZE = 20;

export type Filters = {
  status: Status;
  source: Source | null;
  category: Category | null;
  kind: Kind | null;
  sort: Sort;
};

/** Ce qu'une carte du fil a besoin d'afficher. */
export type FeedItem = {
  id: number;
  source: string;
  title: string;
  excerpt: string | null;
  summary: string | null;
  category: string | null;
  kind: Kind;
  difficulty: number | null;
  interest: number | null;
  score: number;
  status: Status;
  posted_at: string | null;
  collected_at: string;
};

export type Problem = FeedItem & {
  url: string;
  body: string | null;
  tags: string[];
  author: string | null;
  notes: string | null;
};
