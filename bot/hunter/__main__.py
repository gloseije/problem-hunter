"""Point d'entrée : python -m hunter

Étapes : collecte -> insertion (dédoublonnée) -> embeddings -> classement LLM.
"""

import sys

import httpx

from . import config, db, enrich, rules
from .sources import ALL_SOURCES


def main() -> int:
    if not config.DATABASE_URL:
        print("DATABASE_URL manquant.")
        return 1

    conn = db.connect(config.DATABASE_URL)

    # 1. Collecte
    total_new = 0
    with httpx.Client(timeout=30, follow_redirects=True, headers={"User-Agent": config.USER_AGENT}) as client:
        for name, collect in ALL_SOURCES:
            try:
                problems = collect(client)
            except httpx.HTTPError as e:
                print(f"[{name}] erreur : {e}")
                continue
            new_ids = db.insert_new(conn, problems)
            total_new += len(new_ids)
            print(f"[{name}] {len(problems)} trouvés, {len(new_ids)} nouveaux")
    print(f"Total nouveaux : {total_new}")

    # 2. Embeddings
    embedded = 0
    while rows := db.fetch_unenriched(conn):
        vectors = enrich.embed([f"{title}\n\n{body}"[:2000] for _, title, body in rows])
        for (pid, _, _), vec in zip(rows, vectors):
            db.save_embedding(conn, pid, vec)
        embedded += len(rows)
    print(f"Embeddings calculés : {embedded}")

    # 3a. Classement gratuit par mots-clés, pour que les rubriques ne soient jamais vides
    rows = db.fetch_uncategorized(conn)
    for pid, title, body, tags in rows:
        db.save_rule_category(conn, pid, rules.categorize(title, body, tags))
    print(f"Classés par mots-clés : {len(rows)}")

    # 3b. Classement fin par LLM (seulement si une clé est configurée) ; remplace celui par mots-clés
    if config.ANTHROPIC_API_KEY:
        done = 0
        for pid, title, body in db.fetch_unclassified(conn):
            try:
                data = enrich.classify(title, body)
            except Exception as e:  # une erreur d'API ne doit pas arrêter le lot
                print(f"  ! classement {pid} : {e}")
                continue
            if data:
                db.save_classification(conn, pid, data)
                done += 1
        print(f"Problèmes classés : {done}")
    else:
        print("ANTHROPIC_API_KEY absent : classement LLM ignoré.")

    conn.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
