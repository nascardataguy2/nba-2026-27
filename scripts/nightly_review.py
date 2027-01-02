"""Nightly review of how our projections did (Pearce 1/1: "check how you do every night and
refine your process").

Run every morning after results.py:  python3 scripts/nightly_review.py [--date YYYY-MM-DD]
(default: yesterday, Eastern time).

Compares our lock-time projection for every player (data/proj_history/DATE.json) with what
happened (data/proj_history/box/DATE.json) and writes:
  data/review/DATE.json    - the night: overall misses, misses by group, the 20 biggest misses
                             with a likely reason for each
  data/review/summary.json - one line per night, so the trend shows if changes are helping

Groups:
  - bench / rotation / starter, by our projected minutes (under 18 / 18-30 / 30+)
  - short-handed: his team was missing two or more players who had been playing 15+ minutes
  - next up: a teammate at his position who had been playing 15+ minutes sat
A group that keeps missing the same direction night after night is the next thing to fix.
"""
import argparse
import json
import os
import sys
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from projections import load_json, D, norm  # noqa: E402

HIST = os.path.join(D, "proj_history")
OUT = os.path.join(D, "review")


def pos_group(p):
    p = str(p or "")
    if "C" in p:
        return "big"
    if "G" in p and "F" not in p:
        return "guard"
    return "wing"


def recent_minutes(day, n=5):
    """Each player's average minutes over his team's last n games before `day`."""
    files = sorted(f for f in os.listdir(os.path.join(HIST, "box")) if f.endswith(".json") and f[:10] < day)
    by_team = {}
    for f in files[-20:]:
        for x in load_json(os.path.join(HIST, "box", f), []):
            by_team.setdefault(x["team"], {}).setdefault(f[:10], []).append(x)
    avg = {}
    for team, days in by_team.items():
        last = sorted(days)[-n:]
        tot = {}
        for d in last:
            for x in days[d]:
                k = norm(x["player"])
                t = tot.setdefault(k, [0.0, x.get("pos"), x["player"]])
                t[0] += x.get("min", 0)
        for k, (m, pos, name) in tot.items():
            avg[(k, team)] = (m / max(len(last), 1), pos, name)
    return avg


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date")
    a = ap.parse_args()
    day = a.date or (datetime.now(timezone.utc) - timedelta(hours=5) - timedelta(days=1)).date().isoformat()
    proj = load_json(os.path.join(HIST, day + ".json"), {})
    box = load_json(os.path.join(HIST, "box", day + ".json"), [])
    if not proj or not box:
        print("review: no projections or box scores for %s" % day)
        return
    played = {norm(x["player"]): x for x in box}
    teams = {x["team"] for x in box}
    rec = recent_minutes(day)
    # who sat: played 15+ a game lately, not in tonight's box
    sat = {}
    for (k, team), (m, pos, name) in rec.items():
        if team in teams and m >= 15 and k not in played:
            sat.setdefault(team, []).append((name, pos_group(pos), round(m, 1)))
    rows = []
    for k, p in proj.items():
        b = played.get(norm(p["player"]))
        if not b or p.get("team") not in teams:
            continue
        pm, am = float(p.get("min") or 0), float(b.get("min") or 0)
        pdk, adk = float(p.get("dk") or 0), float(b.get("dk") or 0)
        outs = sat.get(p["team"], [])
        g = pos_group(p.get("pos") or b.get("pos"))
        nextup = [o for o in outs if o[1] == g]
        tags = []
        if len(outs) >= 2:
            tags.append("short-handed")
        if nextup:
            tags.append("next up")
        tier = "starter" if pm >= 30 else ("rotation" if pm >= 18 else "bench")
        reason = ""
        if am - pm >= 8 and nextup:
            reason = "Under: %s sat at his position" % ", ".join(o[0] for o in nextup)
        elif am - pm >= 8 and len(outs) >= 2:
            reason = "Under: team short-handed (%s out)" % ", ".join(o[0] for o in outs[:3])
        elif pm - am >= 8 and am < 10:
            reason = "Over: barely played (injury, benching or blowout)"
        elif pm - am >= 8:
            reason = "Over: minutes went elsewhere"
        elif am - pm >= 8:
            reason = "Under: bigger role than his recent games"
        rows.append({"player": p["player"], "team": p["team"], "tier": tier, "tags": tags,
                     "proj_min": round(pm, 1), "min": am, "min_miss": round(am - pm, 1),
                     "proj_dk": round(pdk, 1), "dk": adk, "dk_miss": round(adk - pdk, 1), "reason": reason})
    if not rows:
        print("review: nothing to compare for %s" % day)
        return

    def stats(rs):
        n = len(rs)
        if not n:
            return None
        return {"n": n,
                "min_miss": round(sum(abs(r["min_miss"]) for r in rs) / n, 2),
                "min_bias": round(sum(r["min_miss"] for r in rs) / n, 2),
                "dk_miss": round(sum(abs(r["dk_miss"]) for r in rs) / n, 2),
                "dk_bias": round(sum(r["dk_miss"] for r in rs) / n, 2)}

    groups = {"all": stats(rows)}
    for t in ("bench", "rotation", "starter"):
        groups[t] = stats([r for r in rows if r["tier"] == t])
    for t in ("short-handed", "next up"):
        groups[t] = stats([r for r in rows if t in r["tags"]])
    big = sorted(rows, key=lambda r: -abs(r["min_miss"]))[:20]
    doc = {"date": day, "groups": groups, "sat": sat, "biggest_min_misses": big,
           "biggest_dk_misses": sorted(rows, key=lambda r: -abs(r["dk_miss"]))[:20]}
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, day + ".json"), "w", encoding="utf-8") as fh:
        json.dump(doc, fh, indent=1)
    summ = load_json(os.path.join(OUT, "summary.json"), [])
    summ = [s for s in summ if s.get("date") != day]
    summ.append({"date": day, **{k: v for k, v in groups.items() if v}})
    summ.sort(key=lambda s: s["date"])
    with open(os.path.join(OUT, "summary.json"), "w", encoding="utf-8") as fh:
        json.dump(summ, fh, indent=1)
    al = groups["all"]
    print("review %s: %d players, minutes off %.2f (bias %+.2f), DK off %.2f (bias %+.2f)"
          % (day, al["n"], al["min_miss"], al["min_bias"], al["dk_miss"], al["dk_bias"]))
    for t in ("bench", "rotation", "starter", "short-handed", "next up"):
        g = groups[t]
        if g:
            print("  %-12s n=%3d  min off %.2f (bias %+.2f)  DK off %.2f (bias %+.2f)" % (t, g["n"], g["min_miss"], g["min_bias"], g["dk_miss"], g["dk_bias"]))
    for r in big[:10]:
        print("  %-24s %s proj %4.1f played %4.1f  %s" % (r["player"], r["team"], r["proj_min"], r["min"], r["reason"]))


if __name__ == "__main__":
    main()
