# usage: python3 pipeline/why_inputs.py OUTDIR [BATCH_SIZE]
# Writes OUTDIR/why_in_1.json, why_in_2.json ... : everything a helper needs to write each player's Why
# for today's slate (projection, last games, notes, who is out, role facts). Run from the repo root.
import json, os, sys
# 12/10: notes are sorted by the day the show said them (its source date), not the game they describe,
# so a show's take from today about a game last week counts as today's news.
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
from projections import norm  # noqa: E402

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
D = os.path.join(R, "data")
SAID = {s["id"]: s.get("date", "") for s in json.load(open(os.path.join(D, "sources.json")))}
out_dir = sys.argv[1]
size = int(sys.argv[2]) if len(sys.argv) > 2 else 20
doc = json.load(open(os.path.join(D, "projections.json")))
day = doc["date"]
gl = json.load(open(os.path.join(D, "gamelogs.json")))
log = json.load(open(os.path.join(D, "player_log.json")))
rf = json.load(open(os.path.join(D, "role_facts.json")))
own = json.load(open(os.path.join(D, "show_own.json"))).get(day, {})
games = {}
for g in doc.get("games", []):
    for t in (g["away"], g["home"]):
        games[t] = g
outs = {}
for o in doc.get("out", []):
    outs.setdefault(o["team"], []).append("%s (%s)" % (o["player"], o.get("note", "")))


def recent(name):
    rows = sorted(gl.get(norm(name), []))
    season = [r for r in rows if r[5]]
    last = [{"date": r[0], "team": r[1], "start": r[4], "min": r[5], "pts": r[6], "reb": r[7], "ast": r[8],
             "stl": r[9], "blk": r[10], "dk": r[13]} for r in rows[-5:]]
    avg = {"games": len(season), "min": round(sum(r[5] for r in season) / len(season), 1) if season else None,
           "dk": round(sum(r[13] for r in season) / len(season), 1) if season else None}
    return last, avg


players = []
for p in doc["players"]:
    # 12/23: every DraftKings player gets a Why, bench players included (users want everything).
    if not p.get("salary"):
        continue
    last, avg = recent(p["player"])
    k = norm(p["player"])
    notes = sorted([{"said_on": SAID.get(e.get("src"), e["date"]), "about": e["date"], "src": e.get("src", ""), "text": e["text"]} for e in log if norm(e["player"]) == k],
                   key=lambda x: (x["said_on"], x["about"]), reverse=True)[:6]
    facts = [f for f in rf if f.get("team") == p["team"] and (f.get("gains") == p["player"] or f.get("out") == p["player"])][-6:]
    g = games.get(p["team"], {})
    players.append({
        "player": p["player"], "team": p["team"], "opp": p.get("opp"), "pos": p.get("pos"), "salary": p["salary"],
        "expected_start": p.get("start"), "questionable": p.get("q"),
        "proj_min": p["min"], "proj_dk": p["dk"], "value": p.get("value"), "proj_own_pct": p.get("own"),
        "show_own": own.get(p["player"]), "usg": p.get("usg"), "model_reason": p.get("note"),
        "game_total": g.get("ou"), "spread_for_team": p.get("spread"),
        "teammates_out_tonight": outs.get(p["team"], []), "opp_out_tonight": outs.get(p.get("opp"), []),
        "last5": last, "season": avg, "notes_newest_first": notes, "role_facts": facts})
players.sort(key=lambda x: -x["salary"])
os.makedirs(out_dir, exist_ok=True)
n = 0
for i in range(0, len(players), size):
    n += 1
    json.dump({"date": day, "players": players[i:i + size]}, open(os.path.join(out_dir, "why_in_%d.json" % n), "w"), indent=1)
print(day, len(players), "players in", n, "batches")
