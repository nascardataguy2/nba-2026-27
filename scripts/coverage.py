# usage: python3 scripts/coverage.py
# 12/23: every player on tonight's DraftKings classic slates must be on the site, either in the
# player pool (with a projection) or on the out list. Also checks the out list against today's
# official NBA injury report: an official Out/Doubtful player must not be projected to play, and
# a player the site lists as out must not be absent from a report his team has already filed
# (unless our own notes say he is out). Writes data/coverage.json and exits 1 on any problem, so
# the GitHub run fails and the problem gets fixed.
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from projections import norm  # noqa: E402

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
doc = json.load(open(os.path.join(D, "projections.json")))
day = doc["date"]
pool = {(norm(p["player"]), p["team"]) for p in doc.get("players", [])}
outs = {(norm(o["player"]), o["team"]) for o in doc.get("out", [])}
both = pool | outs


def covered(k, t):
    if (k, t) in both:
        return True
    # Same team, same last name, same first initial: one player under two spellings
    # (Alexandre/Alex Sarr, Ron/Ronald Holland, Cam/Cameron Thomas).
    last, first = k.split(" ")[-1], k[:1]
    return any(t2 == t and n2.split(" ")[-1] == last and n2[:1] == first for n2, t2 in both)


teams = {g[s] for g in doc.get("games", []) for s in ("home", "away")}
missing = []
for key in doc.get("salaries", {}):
    k, _, t = key.rpartition("|")
    if t in teams and not covered(k, t):
        missing.append(key)

problems = []
rep = {}
try:
    rep = json.load(open(os.path.join(D, "injury_report.json")))
except Exception:
    pass
adj = []
try:
    adj = [a for a in json.load(open(os.path.join(D, "proj_adjust.json"))) if a.get("out") and a.get("from", "0") <= day <= a.get("until", "9")]
except Exception:
    pass
noted_out = {norm(a["player"]) for a in adj}
if rep.get("date") == day:
    pending = set(rep.get("pending", []))
    official = {norm(p["player"]): p for p in rep.get("players", [])}
    for p in doc.get("players", []):
        o = official.get(norm(p["player"]))
        if o and o["status"] in ("Out", "Doubtful") and p.get("min", 0) > 0:
            problems.append("%s (%s) is %s on the official report but projected for %s minutes" % (p["player"], p["team"], o["status"].lower(), p["min"]))
    for o in doc.get("out", []):
        k = norm(o["player"])
        if o["team"] in pending or k in official or k in noted_out:
            continue
        if o.get("note", "").startswith("Has not played this season"):
            continue
        problems.append("%s (%s) is listed out, but his team filed today's report without him" % (o["player"], o["team"]))

# A pool player whose name has no games in our box-score logs while a teammate-spelling does
# (same team, last name and first initial) is cut off from his own history.
unlinked = []
try:
    gl = json.load(open(os.path.join(D, "gamelogs.json")))
except Exception:
    gl = {}
glt = {}
for gk, rows in gl.items():
    for r in rows[-20:]:
        glt.setdefault((r[1], gk.split(" ")[-1], gk[:1]), set()).add(gk)
for p in doc.get("players", []):
    k = norm(p["player"])
    if k in gl:
        continue
    other = glt.get((p["team"], k.split(" ")[-1], k[:1]), set()) - {k}
    if other:
        unlinked.append("%s (%s) has no games under that name; box scores have %s" % (p["player"], p["team"], ", ".join(sorted(other))))
problems += unlinked

# Ownership must be on the site once it has been run (12/23: a rerun of projections after the
# ownership step published a file with no Own% at all).
if os.path.exists(os.path.join(D, "own_model.json")):
    sal_players = [p for p in doc.get("players", []) if p.get("salary") and p.get("slate") == "main"]
    if sal_players and all(p.get("own") is None for p in sal_players):
        problems.append("no Own% on the main slate: run scripts/ownership.py after projections.py")

# Players' personal lives never go on the site (12/23: an official "Personal Reasons" tag leaked
# into an out note and the brief).
for fn in ("projections.json", "brief.json", "why.json", "trend_why.json", "night_hand.json"):
    try:
        txt = open(os.path.join(D, fn)).read().lower()
    except Exception:
        continue
    if "personal reason" in txt:
        problems.append("%s mentions a personal reason" % fn)
    # 12/25: site text must be brief and make sense; these leftovers never should show.
    for bad in ("vs. his last 3 games", "no fantasy impact", "locked on", "besbris", "stokastic", "sportsline",
                "langley", "rotowire", "rotogrinders", "occupy fantasy", "dfs army", "old man squad", "the show"):
        if bad in txt:
            problems.append("%s has the text '%s'" % (fn, bad))

# 12/25: every player out or questionable tonight gets either a who-benefits list or a stated
# reason (already out 3+ games, no teammate tied to him, too few games). Never a blank.
_br = json.load(open(os.path.join(D, "brief.json"))) if os.path.exists(os.path.join(D, "brief.json")) else {}
for r in (_br.get("injuries") or {}).get("rows", []) if _br.get("date") == day else []:
    if r.get("status") in ("Out", "Doubtful", "Questionable") and not r.get("benefits") and not r.get("none") and (r.get("streak") or 0) < 3:
        problems.append("%s (%s, %s): who-benefits is blank with no reason" % (r["player"], r["team"], r["status"]))
res = {"date": day, "dk_players": len(doc.get("salaries", {})), "missing": missing, "injury_problems": problems}
with open(os.path.join(D, "coverage.json"), "w") as fh:
    json.dump(res, fh, indent=1)
print("coverage: %d DK players, %d missing, %d injury problems" % (res["dk_players"], len(missing), len(problems)))
for m in missing:
    print("  missing:", m)
for p in problems:
    print("  problem:", p)
sys.exit(1 if missing or problems else 0)
