# usage: python3 pipeline/night_inputs.py DATE OUT.json
# 12/10: last night's notable players (top 8 DK scores plus everyone 10+ DK off our projection) with the box
# score, our projection, who sat, and the season notes (newest first, including the morning-after recaps).
import json, os, sys
# 12/10: notes are sorted by the day the show said them (its source date), not the game they describe,
# so a show's take from today about a game last week counts as today's news.
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
from projections import norm  # noqa: E402
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
D = os.path.join(R, "data")
SAID = {s["id"]: s.get("date", "") for s in json.load(open(os.path.join(D, "sources.json")))}
J = lambda n: json.load(open(os.path.join(D, n)))
day = sys.argv[1]
night = J("nights.json")["nights"][day]
log, rf = J("player_log.json"), J("role_facts.json")
# 12/14: an "out" from role facts counts only if that night's box score shows he did not play
# (a helper filed Sabonis's foul trouble on 12/13 as out; he played 19 minutes).
_bx = os.path.join(D, "proj_history", "box", day + ".json")
played = {norm(b["player"]) for b in (json.load(open(_bx)) if os.path.exists(_bx) else []) if (b.get("min") or 0) > 0}
top = {p["player"] for p in sorted(night["players"], key=lambda p: -(p.get("dk") or 0))[:8]}
out = []
for p in night["players"]:
    if p["player"] not in top and (p.get("diff") is None or abs(p["diff"]) < 10):
        continue
    k = norm(p["player"])
    out.append({"player": p["player"], "team": p["team"], "opp": p.get("opp"),
                "box": {x: p.get(x) for x in ("start", "min", "pts", "reb", "ast", "stl", "blk", "to", "tpm", "dk")},
                "our_projection": {"dk": p.get("proj"), "min": p.get("pmin")}, "beat_projection_by": p.get("diff"),
                "teammates_out_that_night": sorted({x.strip() for f in rf if f.get("team") == p["team"] and f.get("date") == day and f.get("kind") == "happened"
                                                    for x in str(f["out"]).replace(" and ", ",").split(",") if x.strip() and norm(x.strip()) not in played}),
                "notes_newest_first": sorted([{"said_on": SAID.get(e.get("src"), e["date"]), "about": e["date"], "src": e.get("src", ""), "text": e["text"]} for e in log if norm(e["player"]) == k],
                                             key=lambda e: (e["said_on"], e["about"]), reverse=True)[:10]})
json.dump({"date": day, "games": night.get("games"), "players": out}, open(sys.argv[2], "w"), indent=1, ensure_ascii=False)
print(day, len(out), "players")
