"""Idées de projets : des besoins exprimés pour lesquels aucun outil ne semble exister.

Sources :
- Hacker News : commentaires et posts contenant « I wish there was », « I would pay for »… ;
- GitHub : dépôt open-source-ideas/ideas ;
- forums Discourse : catégories « Feature requests » (Obsidian, n8n, OpenAI) ;
- Software Recommendations (Stack Exchange) : recherches de logiciel restées sans réponse.
"""

import html
import re
from datetime import datetime, timezone

import httpx

from .. import config
from ..models import Problem

TAG_RE = re.compile(r"<[^>]+>")
SENTENCE_RE = re.compile(r"(?<=[.!?])\s+")


def _clean(raw: str | None) -> str:
    text = html.unescape(TAG_RE.sub(" ", raw or ""))
    return re.sub(r"\s+", " ", text).strip()


def _title_from(text: str, phrase: str) -> str:
    """La phrase qui contient l'expression recherchée, raccourcie si besoin."""
    for sentence in SENTENCE_RE.split(text):
        if phrase in sentence.lower():
            return sentence if len(sentence) <= 140 else sentence[:137].rstrip() + "…"
    return text[:137] + "…"


def _hackernews_ideas(client: httpx.Client) -> list[Problem]:
    ideas: list[Problem] = []
    for phrase in config.IDEA_PHRASES:
        r = client.get(
            "https://hn.algolia.com/api/v1/search_by_date",
            params={"query": f'"{phrase}"', "tags": "(comment,story)", "hitsPerPage": config.PER_QUERY},
        )
        r.raise_for_status()
        for hit in r.json().get("hits", []):
            text = _clean(hit.get("comment_text") or hit.get("story_text") or "")
            title_field = hit.get("title") or ""
            # Algolia est souple : on garde seulement ce qui contient vraiment la phrase.
            if phrase not in f"{title_field} {text}".lower():
                continue
            object_id = hit["objectID"]
            is_comment = bool(hit.get("comment_text"))
            title = title_field if (title_field and phrase in title_field.lower()) else _title_from(text, phrase)
            body = text
            if is_comment and hit.get("story_title"):
                body += f"\n\n(Dans la discussion : {hit['story_title']})"
            ideas.append(
                Problem(
                    source="hackernews",
                    external_id=object_id,
                    url=f"https://news.ycombinator.com/item?id={object_id}",
                    title=title,
                    body=body,
                    tags=["idee", "commentaire" if is_comment else "post"],
                    score=(hit.get("points") or 0) + (hit.get("num_comments") or 0),
                    author=hit.get("author"),
                    posted_at=datetime.fromtimestamp(hit["created_at_i"], tz=timezone.utc),
                    kind="idee",
                )
            )
    return ideas


def _github_ideas(client: httpx.Client) -> list[Problem]:
    headers = {"Accept": "application/vnd.github+json"}
    if config.GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {config.GITHUB_TOKEN}"
    ideas: list[Problem] = []
    for query in config.GITHUB_IDEA_QUERIES:
        r = client.get(
            "https://api.github.com/search/issues",
            params={"q": query, "sort": "created", "order": "desc", "per_page": config.PER_QUERY},
            headers=headers,
        )
        r.raise_for_status()
        for item in r.json().get("items", []):
            if "pull_request" in item:
                continue
            ideas.append(
                Problem(
                    source="github",
                    external_id=str(item["id"]),
                    url=item["html_url"],
                    title=item["title"],
                    body=item.get("body") or "",
                    tags=["idee", *[lbl["name"] for lbl in item.get("labels", [])]],
                    score=item.get("reactions", {}).get("total_count", 0) + item.get("comments", 0),
                    author=(item.get("user") or {}).get("login"),
                    posted_at=datetime.fromisoformat(item["created_at"].replace("Z", "+00:00")),
                    kind="idee",
                )
            )
    return ideas


def _forum_ideas(client: httpx.Client) -> list[Problem]:
    ideas: list[Problem] = []
    for base, path, label in config.IDEA_FORUMS:
        host = base.split("//", 1)[1]
        try:
            r = client.get(f"{base}{path}.json")
            r.raise_for_status()
        except httpx.HTTPError as e:
            print(f"  ! idées {label} : {e}")
            continue
        for t in r.json().get("topic_list", {}).get("topics", [])[: config.PER_QUERY]:
            if t.get("pinned") or t.get("closed") or t.get("archived"):
                continue
            ideas.append(
                Problem(
                    source="discourse",
                    external_id=f"{host}:{t['id']}",
                    url=f"{base}/t/{t['slug']}/{t['id']}",
                    title=t["title"],
                    body=_clean(t.get("excerpt")),
                    tags=["idee", "feature-request", label],
                    score=(t.get("like_count") or 0) + (t.get("reply_count") or 0) + (t.get("views") or 0) // 100,
                    posted_at=datetime.fromisoformat(t["created_at"].replace("Z", "+00:00")),
                    kind="idee",
                )
            )
    return ideas


def _softwarerecs_ideas(client: httpx.Client) -> list[Problem]:
    ideas: list[Problem] = []
    for page in range(1, config.SOFTWARERECS_PAGES + 1):
        r = client.get(
            "https://api.stackexchange.com/2.3/questions/unanswered",
            params={
                "site": "softwarerecs",
                "sort": "creation",
                "order": "desc",
                "pagesize": config.PER_QUERY,
                "page": page,
                "filter": "withbody",
            },
        )
        r.raise_for_status()
        for item in r.json().get("items", []):
            ideas.append(
                Problem(
                    source="stackoverflow",
                    external_id=f"softwarerecs:{item['question_id']}",
                    url=item["link"],
                    title=html.unescape(item["title"]),
                    body=_clean(item.get("body")),
                    tags=["idee", "softwarerecs", *item.get("tags", [])],
                    score=item.get("score", 0) + item.get("view_count", 0) // 100,
                    author=(item.get("owner") or {}).get("display_name"),
                    posted_at=datetime.fromtimestamp(item["creation_date"], tz=timezone.utc),
                    kind="idee",
                )
            )
        if not r.json().get("has_more"):
            break
    return ideas


def collect_ideas(client: httpx.Client) -> list[Problem]:
    ideas: list[Problem] = []
    for name, fn in (
        ("hackernews", _hackernews_ideas),
        ("github", _github_ideas),
        ("forums", _forum_ideas),
        ("softwarerecs", _softwarerecs_ideas),
    ):
        try:
            ideas.extend(fn(client))
        except httpx.HTTPError as e:
            print(f"  ! idées {name} : {e}")
    return ideas
