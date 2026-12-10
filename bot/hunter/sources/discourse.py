from datetime import datetime
from urllib.parse import urlparse

import httpx

from .. import config
from ..models import Problem


def collect_discourse(client: httpx.Client) -> list[Problem]:
    """Sujets récents d'un forum Discourse (on ajoute .json à l'URL)."""
    problems: list[Problem] = []
    for base in config.DISCOURSE_FORUMS:
        host = urlparse(base).netloc
        try:
            r = client.get(f"{base}/latest.json")
            r.raise_for_status()
        except httpx.HTTPError as e:
            print(f"  ! {host} : {e}")
            continue
        topics = r.json().get("topic_list", {}).get("topics", [])
        for t in topics[: config.PER_QUERY]:
            if t.get("pinned"):
                continue
            problems.append(
                Problem(
                    source="discourse",
                    external_id=f"{host}:{t['id']}",
                    url=f"{base}/t/{t['slug']}/{t['id']}",
                    title=t["title"],
                    body=t.get("excerpt") or "",
                    tags=[host, *[tag if isinstance(tag, str) else tag.get("name", "") for tag in t.get("tags", [])]],
                    score=(t.get("like_count") or 0) + (t.get("reply_count") or 0),
                    posted_at=datetime.fromisoformat(t["created_at"].replace("Z", "+00:00")),
                )
            )
    return problems
