from datetime import datetime

import httpx

from .. import config
from ..models import Problem


def collect_github(client: httpx.Client) -> list[Problem]:
    headers = {"Accept": "application/vnd.github+json"}
    if config.GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {config.GITHUB_TOKEN}"

    problems: list[Problem] = []
    for query in config.GITHUB_QUERIES:
        r = client.get(
            "https://api.github.com/search/issues",
            params={"q": query, "sort": "created", "order": "desc", "per_page": config.PER_QUERY},
            headers=headers,
        )
        r.raise_for_status()
        for item in r.json().get("items", []):
            if "pull_request" in item:
                continue
            problems.append(
                Problem(
                    source="github",
                    external_id=str(item["id"]),
                    url=item["html_url"],
                    title=item["title"],
                    body=item.get("body") or "",
                    tags=[lbl["name"] for lbl in item.get("labels", [])],
                    score=item.get("reactions", {}).get("total_count", 0) + item.get("comments", 0),
                    author=(item.get("user") or {}).get("login"),
                    posted_at=datetime.fromisoformat(item["created_at"].replace("Z", "+00:00")),
                )
            )
    return problems
