from .discourse import collect_discourse
from .github import collect_github
from .hackernews import collect_hackernews
from .ideas import collect_ideas
from .investors import collect_investors
from .stackexchange import collect_stackexchange

ALL_SOURCES = [
    ("github", collect_github),
    ("stackoverflow", collect_stackexchange),
    ("hackernews", collect_hackernews),
    ("discourse", collect_discourse),
    ("idees", collect_ideas),
    ("investisseurs", collect_investors),
]
