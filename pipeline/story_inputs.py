# usage: python3 pipeline/story_inputs.py OUT.json
# 12/10: everything a helper needs to write tonight's Storylines by hand: tonight's news (new outs, returns,
# questionable tags, roles that changed, hot and cold players) with each player's notes from the season, so the
# story is real news told by someone who knows the player, not a box-score read. Long-term outs are marked
# "old news" with how many games they have missed, so they are never written up as tonight's story.
import json, os, sys
# 12/10: notes are sorted by the day the show said them (its source date), not the game they describe,
# so a show's take from today about a game last week counts as today's news.
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
from projections import norm  # noqa: E402

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
D = os.path.join(R, "data")
SAID = {s["id"]: s.get("date", "") for s in json.load(open(os.path.join(D, "sources.json")))}
J = lambda n: json.load(open(os.path.join(D, n)))
doc, gl, log, rf, brief = J("projections.json"), J("gamelogs.json"), J("player_log.json"), J("role_facts.json"), J("brief.json")
day = doc["date"]
team_dates = {}
for rows in gl.values():
    for r in rows:
        team_dates.setdefault(r[1], set()).add(r[0])


def missed(name, team):
    rows = [r for r in gl.get(norm(name), []) if r[5]]
    last = max((r[0] for r in rows), default=None)
    n = sum(1 for d in team_dates.get(team, ()) if last is None or d > last)
    return last, n


def notes(name, k=10):
    ks = norm(name)
    ns = sorted([e for e in log if norm(e["player"]) == ks], key=lambda e: (SAID.get(e.get("src"), e["date"]), e["date"]), reverse=True)
    return [{"said_on": SAID.get(e.get("src"), e["date"]), "about": e["date"], "src": e.get("src", ""), "text": e["text"]} for e in ns[:k]]


def box(name):
    return [{"date": r[0], "start": r[4], "min": r[5], "pts": r[6], "reb": r[7], "ast": r[8], "dk": r[13]}
            for r in sorted(gl.get(norm(name), []))[-5:]]


proj = {p["player"]: p for p in doc["players"]}
items = {}


def add(name, team, why):
    it = items.setdefault(name, {"player": name, "team": team, "why_listed": [], "proj": None})
    it["why_listed"].append(why)


for o in doc.get("out", []):
    last, n = missed(o["player"], o["team"])
    tag = "old news: has missed %d straight team games (last played %s)" % (n, last) if n >= 3 else ("new out: first game missed (last played %s)" % last if n == 0 else "recent out: missed %d straight (last played %s)" % (n, last))
    add(o["player"], o["team"], "OUT tonight - " + tag + " - " + o.get("note", ""))
for p in doc["players"]:
    if p.get("q"):
        add(p["player"], p["team"], "QUESTIONABLE tonight")
    last, n = missed(p["player"], p["team"])
    if last and n == 0 and (p.get("salary") or 0) >= 5000:
        rows = sorted(r[0] for r in gl.get(norm(p["player"]), []) if r[5])
        # back after a long absence: a gap of 4+ team games before his most recent game
        if len(rows) >= 2:
            gap = sum(1 for d in team_dates.get(p["team"], ()) if rows[-2] < d < rows[-1])
            if gap >= 4:
                add(p["player"], p["team"], "RETURNED recently after missing %d games (back on %s)" % (gap, rows[-1]))
for h in brief.get("hot", []) + brief.get("minutes", []):
    add(h["player"], h["team"], "TREND %s: %s a game over his last 3, %s before" % (h["kind"], h.get("last"), h.get("before")))
for c in brief.get("changed", []):
    add(c["player"], c["team"], "STATUS CHANGED today: now %s" % c["status"])
for f in rf:
    # 12/27: skip a fact whose team is not the player's team tonight (a Cleveland fact tagged WAS).
    _ptm = {p_["player"]: p_["team"] for p_ in doc["players"]}
    if f.get("gains") in _ptm and _ptm[f["gains"]] != f.get("team"):
        continue
    if f.get("date", "") >= day[:8] + "%02d" % max(1, int(day[8:]) - 4) and f.get("team") in {g["away"] for g in doc["games"]} | {g["home"] for g in doc["games"]}:
        add(f["gains"], f["team"], "ROLE: gains with %s out - %s (%s, %s)" % (f["out"], f.get("what", ""), f.get("kind"), f.get("date")))
out = []
for name, it in items.items():
    p = proj.get(name)
    if p:
        it["proj"] = {"salary": p.get("salary"), "min": p.get("min"), "dk": p.get("dk"), "opp": p.get("opp"), "why": p.get("why")}
    it["notes"] = notes(name)
    it["last5"] = box(name)
    out.append(it)
json.dump({"date": day, "games": [g["away"] + " at " + g["home"] for g in doc["games"]], "candidates": out},
          open(sys.argv[1], "w"), indent=1, ensure_ascii=False)
print(day, len(out), "candidates")
