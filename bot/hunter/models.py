from dataclasses import dataclass, field
from datetime import datetime


@dataclass
class Problem:
    """Un problème collecté, quelle que soit sa source."""

    source: str
    external_id: str
    url: str
    title: str
    body: str = ""
    tags: list[str] = field(default_factory=list)
    score: int = 0
    author: str | None = None
    posted_at: datetime | None = None
    kind: str = "probleme"  # "probleme" ou "idee"

    def text_for_ai(self, max_chars: int = 2000) -> str:
        return f"{self.title}\n\n{self.body}"[:max_chars]
