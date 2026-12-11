-- Schéma de la base Neon (déjà appliqué sur le projet « problem-hunter »).

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE problems (
  id           BIGSERIAL PRIMARY KEY,
  source       TEXT NOT NULL,              -- github, stackoverflow, hackernews, discourse
  external_id  TEXT NOT NULL,
  url          TEXT NOT NULL UNIQUE,       -- dédoublonnage
  title        TEXT NOT NULL,
  body         TEXT,
  tags         TEXT[] NOT NULL DEFAULT '{}',
  score        INT NOT NULL DEFAULT 0,
  author       TEXT,
  posted_at    TIMESTAMPTZ,
  collected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- rempli par le LLM
  category     TEXT,
  difficulty   SMALLINT CHECK (difficulty BETWEEN 1 AND 5),
  summary      TEXT,
  interest     SMALLINT CHECK (interest BETWEEN 1 AND 5),
  -- rempli par fastembed (bge-small, 384 dimensions)
  embedding    vector(384),
  -- géré depuis le site
  status       TEXT NOT NULL DEFAULT 'a_lire'
               CHECK (status IN ('a_lire','interessant','en_cours','resolu','ignore')),
  notes        TEXT,
  -- 'probleme' (à résoudre) ou 'idee' (outil qui n'existe pas encore)
  classified_by TEXT CHECK (classified_by IN ('regles','llm')),  -- qui a choisi la catégorie
  kind         TEXT NOT NULL DEFAULT 'probleme' CHECK (kind IN ('probleme','idee')),
  UNIQUE (source, external_id)
);

CREATE INDEX problems_kind_idx      ON problems (kind);
CREATE INDEX problems_status_idx    ON problems (status);
CREATE INDEX problems_collected_idx ON problems (collected_at DESC);
CREATE INDEX problems_embedding_idx ON problems USING hnsw (embedding vector_cosine_ops);
