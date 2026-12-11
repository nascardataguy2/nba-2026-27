"""Lineup sim for the optimizer's mass entry (12/11).

Plays tonight's DraftKings Classic slate thousands of times and grades a large set of
candidate lineups against a simulated field, so the site can pick 150 lineups by how often
they finish in the top 1%, not only by projection.

How a player's night is drawn (measured from this season's box scores, 12/11):
- His DK points swing about 31% of his average on a typical night (10th-90th percentile
  of players: 23% to 44%). We draw from his own game-by-game ratios to his season average
  (so duds, foul trouble and big nights keep their real shape), blended with the league's
  ratios when he has few games.
- Teammates and opponents barely move together once minutes are known (correlation about
  0.02), so there is no stacking bonus. The one game effect that shows up is blowouts:
  regulars score about 8% less in games decided by 20 or more, which is about 20% of games.
  Each simulated game is a blowout with that chance, more often when the spread is big.

The field: 3,000 lineups. 450 come from an optimizer user who varies our projections by 18%
(as in the Own% model); the rest are drawn player by player in proportion to our Own% column,
kept only when they are legal and use at least $48,000, the way casual entries look.

Output: data/sim_lineups.json {date, updated, slates: {main|late: {sims, field, lineups:
[{ids: [8 DK ids in PG..UTIL order], dk, sal, top1, win, cash}]}}}. top1 is the share of sims
where the lineup beats 99% of the field; win is the share where it beats every field lineup
(a 3,000-entry contest); cash beats 78% of the field.
"""
import json
import os
import sys
import time

import numpy as np
import highspy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from projections import load_json, D, norm  # noqa: E402

SIMS = 2000          # simulated nights
CANDS = 1100         # candidate lineups built per slate
KEEP = 1200          # best candidates kept for the site
FIELD = 3000         # simulated field lineups
FIELD_OPT = 450      # of them, built by an optimizer user (the rest are picked by Own%)
BLEND = 0.45         # how far each candidate leans toward one simulated night (vs. our projection)
BLOWOUT = -0.08      # regulars' DK points in a blowout
CORE = ["PG", "SG", "SF", "PF", "C", "G", "F"]
SLOTS = ["PG", "SG", "SF", "PF", "C", "G", "F", "UTIL"]


def elig(pos):
    e = set()
    for x in str(pos).split("/"):
        e.add(x)
        if x in ("PG", "SG"):
            e.add("G")
        if x in ("SF", "PF"):
            e.add("F")
    e.add("UTIL")
    return e


def assign(idx, E):
    """Roster slots for 8 players (C first, the hardest), or None."""
    order = ["C", "PG", "SG", "SF", "PF", "G", "F", "UTIL"]
    used, res = set(), {}

    def go(k):
        if k == len(order):
            return True
        for i in idx:
            if i not in used and order[k] in E[i]:
                used.add(i)
                res[order[k]] = i
                if go(k + 1):
                    return True
                used.discard(i)
        return False

    return [res[s] for s in SLOTS] if go(0) else None


def ratios(gl):
    """Each player's DK points per game divided by his season average, recent games first."""
    out, league = {}, []
    for name, rows in gl.items():
        d = [r[13] for r in rows if r[5] and r[5] > 0]
        if len(d) < 3 or np.mean(d) < 8:
            continue
        r = np.array(d[:30]) / np.mean(d)
        out[name] = r
        league.extend(r.tolist())
    return out, np.array(league)


def draw(pool, own_r, league_r, games, rng):
    """SIMS x players matrix of DK points."""
    n = len(pool)
    out = np.empty((SIMS, n))
    for i, p in enumerate(pool):
        r = own_r.get(norm(p["player"]))
        k = 0 if r is None else len(r)
        w = k / (k + 10.0)
        mine = rng.random(SIMS) < w
        x = league_r[rng.integers(0, len(league_r), SIMS)]
        if k:
            x[mine] = r[rng.integers(0, k, mine.sum())]
        out[:, i] = p["dk"] * x
    # Blowouts: chance rises with the spread; regulars (20+ projected minutes) lose ~8%.
    for g, idx in games.items():
        sp = abs(g[1] or 0)
        chance = min(0.45, 0.14 + 0.015 * sp)
        hit = rng.random(SIMS) < chance
        reg = [i for i in idx if pool[i]["min"] >= 20]
        if reg:
            out[np.ix_(hit, reg)] *= (1 + BLOWOUT)
    return np.maximum(out, 0)


def solver(pool, E):
    n = len(pool)
    h = highspy.Highs()
    h.setOptionValue("output_flag", False)
    inf = highspy.kHighsInf
    for _ in range(n):
        h.addVar(0, 1)
    h.changeColsIntegrality(n, np.arange(n, dtype=np.int32), np.array([highspy.HighsVarType.kInteger] * n))

    def row(lo, hi, idx, val):
        h.addRow(lo, hi, len(idx), np.array(idx, dtype=np.int32), np.array(val, dtype=float))

    row(8, 8, list(range(n)), [1] * n)
    row(48000, 50000, list(range(n)), [p["salary"] for p in pool])
    for mask in range(1, 128):
        spots = {CORE[k] for k in range(7) if mask >> k & 1}
        idx = [i for i in range(n) if E[i] & spots]
        row(len(spots), inf, idx, [1] * len(idx))
    gm = {}
    for i, p in enumerate(pool):
        gm.setdefault(tuple(sorted((p["team"], p.get("opp") or ""))), []).append(i)
    for idx in gm.values():
        row(-inf, 7, idx, [1] * len(idx))
    h.changeObjectiveSense(highspy.ObjSense.kMaximize)
    return h


def short_list(pool, E):
    """Players a good lineup could use (keeps each solve fast): the best projections at every
    position, the best values, and the highest Own%."""
    keep = set()
    for pos in ("PG", "SG", "SF", "PF", "C"):
        idx = sorted([i for i in range(len(pool)) if pos in E[i]], key=lambda i: -pool[i]["dk"])
        keep.update(idx[:14])
    keep.update(sorted(range(len(pool)), key=lambda i: -pool[i]["dk"] / pool[i]["salary"])[:26])
    keep.update(sorted(range(len(pool)), key=lambda i: -(pool[i].get("own") or 0))[:20])
    return sorted(keep)


def candidates(pool, E, sims, rng, field_mode=False):
    """Lineups from the solver. Ours lean toward a simulated night; field_mode copies an
    optimizer user who varies our projections by 18% (the same as the Own% model)."""
    sub = short_list(pool, E)
    P, ES = [pool[i] for i in sub], [E[i] for i in sub]
    n = len(P)
    h = solver(P, ES)
    proj = np.array([p["dk"] for p in P])
    sims = sims[:, sub]
    seen, out = set(), []
    for c in range(FIELD_OPT if field_mode else CANDS):
        if field_mode:
            cost = proj * rng.normal(1.0, 0.18, n)
        else:
            s = sims[rng.integers(0, len(sims))]
            cost = (1 - BLEND) * proj + BLEND * s if c else proj
        h.changeColsCost(n, np.arange(n, dtype=np.int32), cost)
        h.run()
        x = np.array(h.getSolution().col_value)
        idx = tuple(sorted(sub[i] for i in np.where(x > 0.5)[0].tolist()))
        if len(idx) != 8 or (idx in seen and not field_mode):
            continue
        slots = assign(idx, E)
        if slots:
            seen.add(idx)
            out.append(slots)
    return out


def field(pool, E, rng):
    n = len(pool)
    own = np.array([max(0.1, p.get("own") or 0.5) for p in pool])
    prob = own / own.sum()
    sal = np.array([p["salary"] for p in pool])
    gkey = [tuple(sorted((p["team"], p.get("opp") or ""))) for p in pool]
    out, tries = [], 0
    while len(out) < FIELD - FIELD_OPT and tries < FIELD * 400:
        tries += 1
        pick = rng.choice(n, 8, replace=False, p=prob)
        s = sal[pick].sum()
        if s > 50000 or s < 48000 or len({gkey[i] for i in pick}) < 2:
            continue
        if assign(sorted(pick.tolist()), E):
            out.append(pick)
    return np.array(out)


def run_slate(pool, gl_r, league_r, seed):
    E = [elig(p["pos"]) for p in pool]
    rng = np.random.default_rng(seed)
    games = {}
    for i, p in enumerate(pool):
        games.setdefault((tuple(sorted((p["team"], p.get("opp") or ""))), p.get("spread")), []).append(i)
    # one blowout draw per game: merge the two teams' spreads into one key
    gg = {}
    for (k, sp), idx in games.items():
        gg.setdefault(k, [sp, []])
        if sp is not None:
            gg[k][0] = sp
        gg[k][1].extend(idx)
    games = {(k, v[0]): v[1] for k, v in gg.items()}
    sims = draw(pool, gl_r, league_r, games, rng)
    cands = candidates(pool, E, sims, rng)
    fl = field(pool, E, rng)
    fo = candidates(pool, E, sims, rng, field_mode=True)
    if len(fo):
        fl = np.vstack([fl, np.array(fo)]) if len(fl) else np.array(fo)
    if len(cands) < 10 or len(fl) < 500:
        return None
    C = np.array(cands)
    cs = sims[:, C].sum(axis=2)            # SIMS x candidates
    fs = np.sort(sims[:, fl].sum(axis=2), axis=1)   # SIMS x field, sorted
    t99 = fs[:, int(0.99 * fs.shape[1])][:, None]
    tcash = fs[:, int(0.78 * fs.shape[1])][:, None]
    top = fs[:, -1][:, None]
    top1 = (cs > t99).mean(axis=0)
    win = (cs > top).mean(axis=0)
    cash = (cs > tcash).mean(axis=0)
    order = np.lexsort((-win, -top1))[:KEEP]
    out = []
    for j in order:
        ids = [pool[i]["dkid"] for i in C[j]]
        out.append({"ids": ids, "dk": round(float(sum(pool[i]["dk"] for i in C[j])), 1),
                    "sal": int(sum(pool[i]["salary"] for i in C[j])),
                    "top1": round(100 * float(top1[j]), 2), "win": round(100 * float(win[j]), 3),
                    "cash": round(100 * float(cash[j]), 1)})
    return {"sims": SIMS, "field": int(len(fl)), "candidates": len(cands), "lineups": out}


def main(path=None, out_path=None):
    t0 = time.time()
    doc = load_json(path or os.path.join(D, "projections.json"), {})
    gl = load_json(os.path.join(D, "gamelogs.json"), {})
    if not doc.get("players") or not gl:
        print("lineup sim: no projections or game logs")
        return
    # Skip the run when nothing it uses has changed since the last one (hourly runs are frequent).
    import hashlib
    key = hashlib.md5(json.dumps([[p.get("dkid"), p.get("dk"), p.get("own"), p.get("min"), p.get("out"), p.get("slate"), p.get("spread")]
                                  for p in doc["players"] if p.get("dkid")], sort_keys=True).encode()).hexdigest()
    outp = out_path or os.path.join(D, "sim_lineups.json")
    old = load_json(outp, {})
    if old.get("key") == key and old.get("date") == doc.get("date"):
        print("lineup sim: projections unchanged, kept the last run")
        return
    gl_r, league_r = ratios(gl)
    res = {"date": doc.get("date"), "updated": doc.get("updated"), "key": key, "slates": {}}
    for k, slate in enumerate(("main", "late")):
        pool = [p for p in doc["players"] if p.get("salary") and p.get("dkid") and p.get("dk") and p.get("min", 0) >= 8
                and (p.get("slate") or "main") == slate and not p.get("out")]
        if len({tuple(sorted((p["team"], p.get("opp") or ""))) for p in pool}) < 2:
            continue
        r = run_slate(pool, gl_r, league_r, seed=11 + k)
        if r:
            res["slates"][slate] = r
    with open(outp, "w", encoding="utf-8") as fh:
        json.dump(res, fh, separators=(",", ":"))
    s = res["slates"].get("main")
    print("lineup sim: %s %s in %.0fs" % (res["date"], ", ".join("%s %d lineups (best top 1%% %.1f%%)" % (k, len(v["lineups"]), v["lineups"][0]["top1"]) for k, v in res["slates"].items()) or "no classic slate tonight", time.time() - t0))


if __name__ == "__main__":
    main(*(sys.argv[1:3]))
