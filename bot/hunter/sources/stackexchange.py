import html
import re
from datetime import datetime, timezone

import httpx

from .. import config
from ..models import Problem

TAG_RE = re.compile(r"<[^>]+>")


def _strip_html(text: str) -> str:
    return html.unescape(TAG_RE.sub(" ", text or "")).strip()


def collect_stackexchange(client: httpx.Client) -> list[Problem]:
    problems: list[Problem] = []
    for tag in config.STACKEXCHANGE_TAGS:
        r = client.get(
            "https://api.stackexchange.com/2.3/questions/unanswered",
            params={
                "site": "stackoverflow",
                "tagged": tag,
                "sort": "votes",
                "order": "desc",
                "pagesize": config.PER_QUERY,
                "filter": "withbody",
            },
        )
        r.raise_for_status()
        for item in r.json().get("items", []):
            problems.append(
                Problem(
                    source="stackoverflow",
                    external_id=str(item["question_id"]),
                    url=item["link"],
                    title=html.unescape(item["title"]),
                    body=_strip_html(item.get("body", "")),
                    tags=item.get("tags", []),
                    score=item.get("score", 0),
                    author=(item.get("owner") or {}).get("display_name"),
                    posted_at=datetime.fromtimestamp(item["creation_date"], tz=timezone.utc),
                )
            )
    return problems
