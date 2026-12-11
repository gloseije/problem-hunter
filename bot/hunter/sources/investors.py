"""Idées publiées par des investisseurs : chaque fonds liste les problèmes qu'il aimerait voir résolus.

- Y Combinator, « Requests for Startups » : une page, un titre <h3> par idée, puis « By <auteur> » et le texte.
- a16z, « Big Ideas » : chaque décembre, une série de pages (part-1, part-2…), un titre <h2> par idée,
  le nom de l'auteur en gras juste dessous, puis le texte. Certains <h2> sont des noms d'équipe
  (« Infrastructure », « Growth »…) : on les reconnaît parce qu'un autre <h2> les suit directement.

Ces pages changent rarement : le dédoublonnage par URL fait qu'une idée n'est ajoutée qu'une fois.
Elles n'ont pas d'API : on lit le HTML, ce qui peut casser si le site change de mise en page.
"""

import re
from datetime import datetime, timezone
from urllib.parse import quote

import httpx
from bs4 import BeautifulSoup, Tag

from .. import config
from ..models import Problem


def _slug(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:80]


def _text(el: Tag) -> str:
    return re.sub(r"\s+", " ", el.get_text(" ", strip=True)).strip()


# ---------------------------------------------------------------- Y Combinator


def parse_yc_rfs(html: str, page_url: str) -> list[Problem]:
    soup = BeautifulSoup(html, "html.parser")
    ideas: list[Problem] = []
    for h3 in soup.find_all("h3"):
        title = _text(h3)
        if not title or h3.find_parent("footer"):
            continue
        author = None
        paragraphs: list[str] = []
        for el in h3.find_all_next(["h2", "h3", "p", "div", "a"]):
            if el.name in ("h2", "h3"):
                break
            txt = _text(el)
            if not txt:
                continue
            if author is None and re.match(r"^by\s+", txt, re.I) and len(txt) < 80:
                author = re.sub(r"^by\s+", "", txt, flags=re.I)
                continue
            if el.name == "p" and txt not in paragraphs:
                paragraphs.append(txt)
        if not paragraphs:
            continue  # titre de pied de page ou de navigation, pas une idée
        anchor = h3.get("id") or (h3.find("a", href=re.compile("^#")) or {}).get("href", "").lstrip("#") or _slug(title)
        ideas.append(
            Problem(
                source="vc",
                external_id=f"yc-rfs:{anchor}",
                url=f"{page_url}#{anchor}",
                title=title,
                body="\n\n".join(paragraphs)[:4000],
                tags=["idee", "Y Combinator", "Requests for Startups"],
                author=author,
                kind="idee",
            )
        )
    return ideas


def _yc(client: httpx.Client) -> list[Problem]:
    url = "https://www.ycombinator.com/rfs"
    r = client.get(url)
    r.raise_for_status()
    return parse_yc_rfs(r.text, url)


# ------------------------------------------------------------------------ a16z


def parse_a16z_big_ideas(html: str, page_url: str, year: int) -> list[Problem]:
    soup = BeautifulSoup(html, "html.parser")
    root = soup.find("main") or soup
    ideas: list[Problem] = []
    team = None
    headings = root.find_all("h2")
    for h2 in headings:
        title = _text(h2)
        nxt = h2.find_next(["h2", "p", "strong", "ul", "ol"])
        if nxt is not None and nxt.name == "h2":
            team = title  # nom d'équipe, suivi directement par la première idée
            continue
        author = None
        paragraphs: list[str] = []
        for el in h2.find_all_next(["h2", "h4", "p", "strong", "li", "div"]):
            if el.name == "h2":
                break
            txt = _text(el)
            if el.name == "div" and txt.startswith("About the Contributor"):
                break
            if el.name == "h4" or not txt:
                continue
            if el.name == "strong" and author is None and not paragraphs and len(txt) < 60:
                author = txt
                continue
            if el.name in ("p", "li") and txt not in paragraphs:
                paragraphs.append(txt)
        if not paragraphs:
            continue
        ideas.append(
            Problem(
                source="vc",
                external_id=f"a16z-big-ideas:{year}:{_slug(title)}",
                # Lien vers le titre dans la page (« text fragment ») : chaque idée a sa propre URL,
                # ce qu'exige la base, et le navigateur défile jusqu'au bon passage.
                url=f"{page_url}#:~:text={quote(title, safe='')}",
                title=title,
                body="\n\n".join(paragraphs)[:4000],
                tags=["idee", "a16z", f"Big Ideas {year}", *([team] if team else [])],
                author=author,
                posted_at=datetime(year - 1, 12, 10, tzinfo=timezone.utc),
                kind="idee",
            )
        )
    return ideas


def _a16z(client: httpx.Client) -> list[Problem]:
    # La série « Big Ideas YYYY » sort en décembre de l'année précédente : on essaie l'année
    # en cours et la suivante, parties 1 à 4. Une page absente répond 404 et on passe.
    this_year = datetime.now(timezone.utc).year
    ideas: list[Problem] = []
    for year in (this_year, this_year + 1):
        for part in range(1, 5):
            url = f"https://a16z.com/newsletter/big-ideas-{year}-part-{part}/"
            r = client.get(url)
            if r.status_code == 404:
                break
            r.raise_for_status()
            ideas.extend(parse_a16z_big_ideas(r.text, url, year))
    return ideas


# ------------------------------------------------------------------------------


def collect_investors(client: httpx.Client) -> list[Problem]:
    ideas: list[Problem] = []
    for name, fn in (("Y Combinator", _yc), ("a16z", _a16z)):
        try:
            found = fn(client)
            print(f"  {name} : {len(found)} idées")
            ideas.extend(found)
        except httpx.HTTPError as e:
            print(f"  ! {name} : {e}")
    return ideas
