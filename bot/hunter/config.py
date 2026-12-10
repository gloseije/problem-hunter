"""Réglages du bot : quelles sources interroger et avec quels mots-clés.

Modifie ces listes pour changer ce que le bot ramasse.
"""

import os

DATABASE_URL = os.environ.get("DATABASE_URL", "")
GITHUB_TOKEN = os.environ.get("GITHUB_TOKEN", "")
ANTHROPIC_API_KEY = os.environ.get("ANTHROPIC_API_KEY", "")
LLM_MODEL = os.environ.get("LLM_MODEL", "claude-haiku-5-5")

# Nombre max d'éléments par requête et par source.
PER_QUERY = 30

# GitHub : recherches d'issues ouvertes (syntaxe de recherche GitHub).
GITHUB_QUERIES = [
    'is:issue is:open label:"help wanted" llm',
    'is:issue is:open label:"help wanted" "ai agent"',
    'is:issue is:open label:"feature request" cli',
    'is:issue is:open label:enhancement "no existing tool"',
]

# Stack Overflow : tags à surveiller (une requête par tag).
STACKEXCHANGE_TAGS = [
    "large-language-model",
    "langchain",
    "openai-api",
    "huggingface-transformers",
    "nextjs",
    "fastapi",
]

# Hacker News : posts « Ask HN » récents contenant ces mots.
HN_QUERIES = ["tool", "how do you", "is there a"]

# Forums Discourse (catégorie « latest » en JSON).
DISCOURSE_FORUMS = [
    "https://discuss.huggingface.co",
    "https://community.openai.com",
]

# Idées : phrases qui trahissent un besoin non couvert (cherchées sur Hacker News).
IDEA_PHRASES = [
    "i wish there was",
    "someone should build",
    "i would pay for",
    "why is there no",
    "is there a tool that",
]

# Idées : dépôts GitHub où chaque issue est une idée de projet.
GITHUB_IDEA_QUERIES = [
    "repo:open-source-ideas/ideas is:issue is:open",
]

USER_AGENT = "problem-hunter/0.1 (projet d'apprentissage personnel)"
