# Problem Hunter

Un bot qui collecte chaque jour des problèmes techniques et des idées de projets postés en ligne (GitHub, Stack Overflow, Hacker News, forums Discourse, dépôt open-source-ideas), les trie avec de l'IA, et un site pour les parcourir et choisir lesquels résoudre en construisant un petit logiciel.

Projet d'apprentissage, pas un produit.

## Architecture

```
GitHub Actions (cron 06:17 Kinshasa)
  └─ bot/ (Python)
       1. collecte      → sources/*.py
       2. stockage      → Neon (Postgres), dédoublonné par URL
       3. embeddings    → fastembed, local et gratuit (pgvector, 384 dim.)
       4. classement    → Claude (catégorie, difficulté, intérêt, résumé)
                           ↓
                         Neon
                           ↑
  web/ (Next.js sur Vercel) : liste, filtres, statuts, notes, problèmes similaires
```

## Ce que chaque partie fait apprendre

| Partie | Notions |
|---|---|
| `bot/hunter/sources/` | API REST, pagination, limites de requêtes, normalisation de données hétérogènes |
| `bot/hunter/db.py` | Postgres, `ON CONFLICT`, dédoublonnage |
| `bot/hunter/enrich.py` | embeddings, prompt structuré en JSON, appels LLM |
| `.github/workflows/collect.yml` | CI/CD, cron, secrets, cache |
| `web/app/page.tsx` | Server Components, filtres par URL, SQL paramétré |
| `web/app/p/[id]/page.tsx` | recherche vectorielle (`<=>`), Server Actions |

## Secrets à configurer

**GitHub → Settings → Secrets and variables → Actions**

- `DATABASE_URL` : chaîne de connexion Neon
- `ANTHROPIC_API_KEY` (optionnel) : sans elle, le bot collecte et calcule les embeddings mais ne classe pas

**Vercel → Project → Settings → Environment Variables**

- `DATABASE_URL` : la même chaîne Neon
- `SITE_PASSWORD` (optionnel) : protège le site par mot de passe

## Lancer en local

```bash
# Bot
cd bot
pip install -r requirements.txt
DATABASE_URL=... python -m hunter

# Site
cd web
npm install
DATABASE_URL=... npm run dev
```

## Idées de projets

Le bot repère aussi les idées : commentaires Hacker News contenant « I wish there was », « someone should build », « I would pay for »…, et les issues du dépôt `open-source-ideas/ideas`. Le LLM peut aussi requalifier un problème en idée. Elles ont leur rubrique **Idées** dans l'app.

## Personnaliser

Les sources et mots-clés sont dans `bot/hunter/config.py`. Le schéma de la base est dans `schema.sql`.

## Idées pour aller plus loin

- Regrouper les problèmes similaires (clustering sur les embeddings) pour repérer ceux qui reviennent souvent
- Ajouter une source (Reddit, Lobsters, GitHub Discussions)
- Un digest quotidien envoyé sur Telegram
- Recherche sémantique depuis le site (embedding de la requête côté serveur)
