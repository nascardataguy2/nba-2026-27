# usage: python3 pipeline/trend_inputs.py OUT.json
# 12/10: the Trending list (hot/cold and minutes up/down) from data/brief.json, with each player's season notes,
# last eight box scores and who sat in those games, so a helper can write WHY he is trending.
import json, os, sys
# 12/10: notes are sorted by the day the show said them (its source date), not the game they describe,
# so a show's take from today about a game last week counts as today's news.
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
from projections import norm  # noqa: E402
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
D = os.path.join(R, "data")
SAID = {s["id"]: s.get("date", "") for s in json.load(open(os.path.join(D, "sources.json")))}
J = lambda n: json.load(open(os.path.join(D, n)))
b, gl, log, rf = J("brief.json"), J("gamelogs.json"), J("player_log.json"), J("role_facts.json")
# 12/12: "who sat" now comes from the box scores themselves. Role facts are kept only when the
# player they call out really did not play that night (a helper on 12/12 found facts listing
# Jarrett Allen and LaMelo Ball as "out" in games they played).
BOX = os.path.join(D, "proj_history", "box")
_box = {}
def box(d):
    if d not in _box:
        try:
            _box[d] = json.load(open(os.path.join(BOX, d + ".json")))
        except Exception:
            _box[d] = None
    return _box[d]
def played(team, d):
    b = box(d)
    return None if b is None else {norm(r["player"]) for r in b if r.get("team") == team and (r.get("min") or 0) > 0}
def regulars(team, before):
    """Teammates averaging 15+ minutes over the team's previous 10 games."""
    dates = sorted(f[:-5] for f in os.listdir(BOX) if f.endswith(".json") and f[:-5] < before)[-40:]
    mins, games = {}, 0
    for d in reversed(dates):
        b = box(d) or []
        rows = [r for r in b if r.get("team") == team]
        if not rows:
            continue
        games += 1
        for r in rows:
            mins.setdefault(r["player"], []).append(r.get("min") or 0)
        if games >= 10:
            break
    return {n for n, m in mins.items() if games and sum(m) / games >= 15}
def sat(team, d):
    on = played(team, d)
    if on is None:
        return []
    return sorted(n for n in regulars(team, d) if norm(n) not in on)
seen, out = set(), []
for h in b.get("hot", []) + b.get("minutes", []):
    k = norm(h["player"])
    rows = sorted(gl.get(k, []))[-8:]
    ds = {r[0] for r in rows}
    out.append({"player": h["player"], "team": h["team"], "trend": "%s: %s a game over his last 3 (%s), %s in his %s games before" % (
        h["kind"], h["last"], "DK points" if h["kind"] in ("hot", "cold") else "minutes", h["before"], h["n"]),
        "last8": [{"date": r[0], "start": r[4], "min": r[5], "pts": r[6], "reb": r[7], "ast": r[8], "dk": r[13]} for r in rows],
        "teammates_out_in_those_games": [{"date": d, "out": sat(h["team"], d)} for d in sorted(ds) if sat(h["team"], d)],
        "role_facts_in_those_games": [{"date": f["date"], "out": f["out"], "gains": f.get("gains"), "what": f.get("what")} for f in rf
                                      if f.get("team") == h["team"] and f.get("date") in ds and f.get("kind") == "happened"
                                      and played(h["team"], f["date"]) is not None
                                      and all(norm(x.strip()) not in played(h["team"], f["date"]) for x in str(f["out"]).replace(" and ", ",").split(",") if x.strip())][-8:],
        "notes_newest_first": sorted([{"said_on": SAID.get(e.get("src"), e["date"]), "about": e["date"], "src": e.get("src", ""), "text": e["text"]} for e in log if norm(e["player"]) == k],
                                     key=lambda e: (e["said_on"], e["about"]), reverse=True)[:10]})
json.dump({"date": b["date"], "players": out}, open(sys.argv[1], "w"), indent=1, ensure_ascii=False)
print(b["date"], len(out), "trending")
