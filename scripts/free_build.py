"""Free (public) slice of nbadfs.com for visitors who are not subscribers (12/14 paywall).

Writes data/free/db.json and data/free/projections.json from the full files. These two
stay plain in the public repo; everything else in data/ is locked by scripts/vault.py.

Free: tonight's game tiles (time, total, line), the first 2 Storylines in full and a short
headline for the rest, Last Night, and the slate times for the header and the Live tab.
Run after brief.py / projections.py and before vault.py seal.
"""
import json
import os
import re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
D = os.path.join(ROOT, "data")
FULL_STORIES = 2


def load(name):
    with open(os.path.join(D, name)) as fh:
        return json.load(fh)


def headline(text, limit=90):
    """First sentence, cut at a word under the limit."""
    t = str(text or "").strip()
    m = re.match(r"(.+?[.!?])(\s|$)", t)
    s = m.group(1) if m else t
    if len(s) <= limit:
        return s
    cut = s[:limit].rsplit(" ", 1)[0].rstrip(",;:")
    return cut + "…"


def main():
    db = load("db.json")
    pj = load("projections.json")
    b = db.get("brief") or {}
    st = (db.get("quickhits") or {}).get("storylines") or {}
    items = []
    for i, it in enumerate(st.get("items") or []):
        if i < FULL_STORIES:
            items.append({"player": it.get("player"), "team": it.get("team"), "text": it.get("text")})
        else:
            items.append({"player": it.get("player"), "team": it.get("team"), "head": headline(it.get("text"))})
    keep_card = ("away", "home", "time", "slate", "ou", "fav", "line")
    free_db = {
        "free": True,
        "updated": db.get("updated"),
        "counts": {"players": len(db.get("players") or []), "teams": len(db.get("teams") or [])},
        "brief": {
            "date": b.get("date"),
            "updated": b.get("updated"),
            "cards": [{k: c.get(k) for k in keep_card} for c in (b.get("cards") or [])],
            "last": b.get("last") or {},
        },
        "quickhits": {"storylines": {"date": st.get("date"), "total": len(st.get("items") or []), "items": items}},
    }
    players = pj.get("players") or []
    free_pj = {
        "free": True,
        "date": pj.get("date"),
        "updated": pj.get("updated"),
        "games": pj.get("games") or [],
        "b2b": pj.get("b2b") or {},
        "players": [],
        # lock_timer.py reads this to know whether Own% has posted (players are locked now).
        # None when there are no players yet (nothing to wait for).
        "own_ready": (any(p.get("own") is not None for p in players) if players else None),
    }
    os.makedirs(os.path.join(D, "free"), exist_ok=True)
    for name, obj in (("db.json", free_db), ("projections.json", free_pj)):
        with open(os.path.join(D, "free", name), "w") as fh:
            json.dump(obj, fh, separators=(",", ":"))
    print(f"free: {len(items)} storylines ({FULL_STORIES} full), {len(free_db['brief']['cards'])} games, own_ready={free_pj['own_ready']}")


if __name__ == "__main__":
    main()
