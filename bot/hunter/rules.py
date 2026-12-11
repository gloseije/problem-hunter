"""Classement gratuit par mots-clés, utilisé quand aucune clé LLM n'est configurée
(et en attendant que le LLM repasse dessus).

L'ordre compte : la première catégorie dont un motif correspond gagne.
Les mêmes règles servent à générer le SQL de rattrapage (voir `as_sql_case`).
"""

import re

RULES: list[tuple[str, str]] = [
    (
        "ia",
        r"\b(llms?|gpt[-\w.]*|openai|chatgpt|claude|anthropic|gemini|langchain|llama|ollama|mistral|"
        r"embeddings?|transformers?|hugging ?face|rag|prompts?|agents?|agentic|ai|machine learning|"
        r"neural|inference|fine-?tun\w*|quantiz\w*|diffusion|whisper|codex|copilot)\b",
    ),
    ("mobile", r"\b(android|ios|iphone|swift|swiftui|kotlin|flutter|react native|expo|mobile|xcode)\b"),
    (
        "donnees",
        r"\b(sql|postgres\w*|mysql|sqlite|mongodb|database|pandas|dataframe|datasets?|csv|etl|"
        r"analytics|spark|duckdb|data)\b",
    ),
    (
        "infra",
        r"\b(docker|kubernetes|k8s|deploy\w*|aws|gcp|azure|ci/cd|terraform|nginx|linux|server|"
        r"cloud|heroku|vercel|serverless|ssl|certificate|dns)\b",
    ),
    (
        "web",
        r"\b(next\.?js|nextjs|react|vue|svelte|angular|css|html|frontend|browser|javascript|typescript|"
        r"node\.?js|express|fastapi|django|flask|laravel|webpack|vite|web)\b",
    ),
    (
        "outils-dev",
        r"\b(cli|vs ?code|git|github|editor|ide|lint\w*|tests?|testing|debug\w*|plugin|extension|"
        r"terminal|changelog|monorepo|pnpm|npm|pip)\b",
    ),
]

_COMPILED = [(cat, re.compile(pat, re.IGNORECASE)) for cat, pat in RULES]


def categorize(title: str, body: str = "", tags: list[str] | None = None) -> str:
    text = " ".join([title, " ".join(tags or []), (body or "")[:600]])
    for cat, rx in _COMPILED:
        if rx.search(text):
            return cat
    return "autre"


def as_sql_case(text_expr: str) -> str:
    """Les mêmes règles en SQL (expressions régulières Postgres, \\b → \\y)."""
    parts = []
    for cat, pat in RULES:
        pg = pat.replace(r"\b", r"\y").replace("'", "''")
        parts.append(f"WHEN {text_expr} ~* '{pg}' THEN '{cat}'")
    return "CASE " + " ".join(parts) + " ELSE 'autre' END"
