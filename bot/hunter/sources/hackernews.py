import html
import re
from datetime import datetime, timezone

import httpx

from .. import config
from ..models import Problem

TAG_RE = re.compile(r"<[^>]+>")


def collect_hackernews(client: httpx.Client) -> list[Problem]:
    problems: list[Problem] = []
    for query in config.HN_QUERIES:
        r = client.get(
            "https://hn.algolia.com/api/v1/search_by_date",
            params={"tags": "ask_hn", "query": query, "hitsPerPage": config.PER_QUERY},
        )
        r.raise_for_status()
        for hit in r.json().get("hits", []):
            object_id = hit["objectID"]
            problems.append(
                Problem(
                    source="hackernews",
                    external_id=object_id,
                    url=f"https://news.ycombinator.com/item?id={object_id}",
                    title=hit.get("title") or "",
                    body=html.unescape(TAG_RE.sub(" ", hit.get("story_text") or "")).strip(),
                    tags=["ask_hn"],
                    score=(hit.get("points") or 0) + (hit.get("num_comments") or 0),
                    author=hit.get("author"),
                    posted_at=datetime.fromtimestamp(hit["created_at_i"], tz=timezone.utc),
                )
            )
    return problems
