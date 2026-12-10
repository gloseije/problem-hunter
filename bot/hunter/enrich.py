"""Enrichissement : embeddings (local, gratuit) et classement par LLM (optionnel)."""

import json
import os

from . import config

CATEGORIES = ["ia", "outils-dev", "web", "donnees", "infra", "mobile", "autre"]

# Modèle d'embeddings local (384 dimensions), téléchargé au premier lancement.
EMBED_MODEL = "BAAI/bge-small-en-v1.5"

_embedder = None


def embed(texts: list[str]):
    global _embedder
    if _embedder is None:
        from fastembed import TextEmbedding

        _embedder = TextEmbedding(model_name=EMBED_MODEL, cache_dir=os.environ.get("FASTEMBED_CACHE_PATH"))
    return list(_embedder.embed(texts))


PROMPT = """Tu tries des problèmes techniques et des idées de projets postés en ligne, pour un \
développeur qui veut s'entraîner en construisant de petits logiciels.

Problème :
<<<
{text}
>>>

Réponds UNIQUEMENT avec un objet JSON :
{{
  "kind": "idee" si le texte exprime un besoin, un produit ou un outil qui n'existe pas encore \
(« j'aimerais qu'il existe… », « je paierais pour… »), sinon "probleme",
  "category": une valeur parmi {categories},
  "difficulty": 1 à 5 (1 = un après-midi, 5 = plusieurs semaines),
  "interest": 1 à 5 (5 = problème général, réutilisable, qu'un petit outil autonome pourrait résoudre ; \
1 = bug propre à un seul dépôt ou question de configuration),
  "summary": une phrase en français qui décrit le problème à résoudre ou l'outil à construire
}}"""


def classify(title: str, body: str) -> dict | None:
    if not config.ANTHROPIC_API_KEY:
        return None
    import anthropic

    client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
    msg = client.messages.create(
        model=config.LLM_MODEL,
        max_tokens=300,
        messages=[
            {
                "role": "user",
                "content": PROMPT.format(text=f"{title}\n\n{body}"[:2500], categories=CATEGORIES),
            }
        ],
    )
    raw = msg.content[0].text.strip()
    start, end = raw.find("{"), raw.rfind("}")
    try:
        data = json.loads(raw[start : end + 1])
    except (ValueError, json.JSONDecodeError):
        return None
    if data.get("category") not in CATEGORIES:
        data["category"] = "autre"
    for key in ("difficulty", "interest"):
        try:
            data[key] = max(1, min(5, int(data.get(key))))
        except (TypeError, ValueError):
            data[key] = None
    return data
