#!/usr/bin/env python3
"""Fit minute-tier correction factors for our DK projections.

Compares our lock-time projections (data/proj_history/DATE.json) with what players
actually scored (data/proj_history/box/DATE.json) over the last 35 days, for players
who played. For each projected-minutes tier it finds the multiplier that makes our
projections miss by the least, and writes data/calib.json. projections.py applies it.

Checked 12/22 against the FantasyCruncher season file: fit on November, tested on
December, it cut our average miss from 7.46 to 7.39 DK points (factors kept between 0.90 and 1.10 so no tier swings hard). We were over-projecting
players we had at 36+ minutes the most.
"""
import datetime as dt
import glob
import json
import os
import re
import unicodedata

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")


def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z ]", "", s).replace(" jr", "").replace(" iii", "").replace(" ii", "").strip()


def tier(m):
    return min(int(m // 4) * 4, 40)


def main():
    today = dt.date.today()
    start = (today - dt.timedelta(days=35)).isoformat()
    pairs = []
    for f in sorted(glob.glob(os.path.join(D, "proj_history", "2*.json"))):
        day = os.path.basename(f)[:-5]
        if not re.match(r"\d{4}-\d\d-\d\d$", day) or day < start:
            continue
        bf = os.path.join(D, "proj_history", "box", day + ".json")
        if not os.path.exists(bf):
            continue
        try:
            hist = json.load(open(f, encoding="utf-8"))
            box = json.load(open(bf, encoding="utf-8"))
        except Exception:  # noqa: BLE001
            continue
        rows = box if isinstance(box, list) else box.get("players", box.get("rows", []))
        actual = {norm(r["player"]): r for r in rows if (r.get("min") or 0) > 0}
        for k, v in hist.items():
            a = actual.get(norm(v.get("player", k)))
            if not a or v.get("dk") is None or not v.get("min"):
                continue
            pairs.append((tier(v["min"]), v["dk"], float(a["dk"])))
    out = {"fit_on": today.isoformat(), "n": len(pairs), "mult": {}}
    for t in sorted({p[0] for p in pairs}):
        L = [p for p in pairs if p[0] == t]
        if len(L) < 60:
            continue
        best = min((sum(abs(c * o - a) for _, o, a in L), c) for c in [x / 100 for x in range(90, 111)])
        out["mult"][str(t)] = best[1]
    json.dump(out, open(os.path.join(D, "calib.json"), "w"), indent=1)
    print("calibrate:", len(pairs), "pairs", out["mult"])


if __name__ == "__main__":
    main()
