import psycopg
from pgvector.psycopg import register_vector

from .models import Problem


def connect(url: str) -> psycopg.Connection:
    conn = psycopg.connect(url, autocommit=True)
    register_vector(conn)
    return conn


def insert_new(conn: psycopg.Connection, problems: list[Problem]) -> list[int]:
    """Insère les problèmes ; ignore ceux déjà vus (même URL). Renvoie les ids créés."""
    new_ids: list[int] = []
    with conn.cursor() as cur:
        for p in problems:
            cur.execute(
                """
                INSERT INTO problems (source, external_id, url, title, body, tags, score, author, posted_at, kind)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT DO NOTHING
                RETURNING id
                """,
                (p.source, p.external_id, p.url, p.title, p.body, p.tags, p.score, p.author, p.posted_at, p.kind),
            )
            row = cur.fetchone()
            if row:
                new_ids.append(row[0])
    return new_ids


def fetch_unenriched(conn: psycopg.Connection, limit: int = 200) -> list[tuple[int, str, str]]:
    with conn.cursor() as cur:
        cur.execute(
            "SELECT id, title, coalesce(body, '') FROM problems WHERE embedding IS NULL ORDER BY id LIMIT %s",
            (limit,),
        )
        return cur.fetchall()


def save_embedding(conn: psycopg.Connection, problem_id: int, vector) -> None:
    conn.execute("UPDATE problems SET embedding = %s WHERE id = %s", (vector, problem_id))


def fetch_unclassified(conn: psycopg.Connection, limit: int = 50) -> list[tuple[int, str, str]]:
    with conn.cursor() as cur:
        cur.execute(
            """SELECT id, title, coalesce(body, '') FROM problems
                WHERE classified_by IS DISTINCT FROM 'llm'
                ORDER BY score DESC LIMIT %s""",
            (limit,),
        )
        return cur.fetchall()


def save_classification(conn: psycopg.Connection, problem_id: int, data: dict) -> None:
    conn.execute(
        """UPDATE problems
              SET category = %s, difficulty = %s, interest = %s, summary = %s, kind = CASE WHEN %s = 'idee' THEN 'idee' ELSE kind END,  -- le LLM peut promouvoir en idée, jamais l'inverse
                  classified_by = 'llm'
            WHERE id = %s""",
        (
            data.get("category"),
            data.get("difficulty"),
            data.get("interest"),
            data.get("summary"),
            data.get("kind"),
            problem_id,
        ),
    )


def fetch_uncategorized(conn: psycopg.Connection) -> list[tuple[int, str, str, list[str]]]:
    with conn.cursor() as cur:
        cur.execute("SELECT id, title, coalesce(body, ''), tags FROM problems WHERE category IS NULL")
        return cur.fetchall()


def save_rule_category(conn: psycopg.Connection, problem_id: int, category: str) -> None:
    conn.execute(
        "UPDATE problems SET category = %s, classified_by = 'regles' WHERE id = %s AND category IS NULL",
        (category, problem_id),
    )
