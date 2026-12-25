#!/usr/bin/env python3
"""Slate brief for the front page (data/brief.json): what you need to know about tonight's slate.

Everything is built from the day's data on every run, so nothing goes stale:
  - games: total, spread, implied points, tags (highest total, blowout risk, close game,
    back-to-back), key outs and questionable players, and one line on what matters
  - changed: injury statuses that appeared or changed after the first report of the day
  - sits: tonight's outs that matter, the teammates who pick up minutes, newest first
  - trending: hot and cold players and minutes up or down (box scores, last 3 games vs before)
  - field: our top Own% plays and low-owned leverage plays
  - last: a short recap of the last game night (top DK games, in-game injuries, minutes surprises)
State for "changed" is kept in data/brief_state.json.
"""
import glob
import json
import re
import os
import sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from projections import load_json, D, norm  # noqa: E402


def tight(t):
    """12/25 (Pearce: brief and succinct): short words in site lines."""
    t = re.sub(r"\bminutes\b", "min", t)
    t = re.sub(r"\bDK points\b", "DK", t)
    t = re.sub(r"\babout (\d)", r"~\1", t)
    return t

ET = ZoneInfo("America/New_York")


def r1(x):
    return round(float(x), 1)


def main():
    doc = load_json(os.path.join(D, "projections.json"), {})
    day = doc.get("date")
    if not day:
        return
    games = [g for g in doc.get("games", []) if g.get("slate") in ("main", "late", None)]
    teams = {t for g in games for t in (g["away"], g["home"])}
    players = [p for p in doc.get("players", []) if p["team"] in teams]
    byname = {norm(p["player"]): p for p in players}

    # Box scores: every game this season, by (team, player).
    box, dates = {}, set()
    for f in glob.glob(os.path.join(D, "proj_history", "box", "*.json")):
        for x in load_json(f, []):
            if x.get("date", "") < day:
                box.setdefault((x["team"], norm(x["player"])), []).append(x)
                dates.add(x["date"])
    for v in box.values():
        v.sort(key=lambda x: x["date"])

    def games_of(team, name):
        k = (team, norm(name))
        if k not in box:
            c = [kk for kk in box if kk[0] == team and kk[1].split(" ")[-1] == k[1].split(" ")[-1]]
            k = c[0] if len(c) == 1 else k
        return box.get(k, [])

    def recent_min(team, name, n=3):
        g = [x for x in games_of(team, name) if x["min"] > 0][-n:]
        return sum(x["min"] for x in g) / len(g) if g else 0.0

    def new_starter(team, p):
        """Starting tonight (DFF lineups) after starting under half his games this season."""
        g = [x for x in games_of(team, p["player"]) if x["min"] > 0]
        return bool(p.get("start")) and bool(g) and sum(1 for x in g if x.get("start")) < len(g) / 2

    # Notes from the shows and box-score recaps about who gained when a teammate sat
    # (data/role_facts.json, read from every player-log note). A "happened" note is kept
    # only if the box score agrees: the missing player did not play that day and the
    # player who gained did.
    def fact_ok(f):
        if f.get("kind") != "happened":
            return True
        dd = f.get("date", "")
        o_ = [x for x in games_of(f["team"], f["out"]) if x["date"] == dd and x["min"] > 0]
        g_ = [x for x in games_of(f["team"], f["gains"]) if x["date"] == dd and x["min"] > 0]
        return not o_ and bool(g_)
    facts = [f for f in load_json(os.path.join(D, "role_facts.json"), []) if f.get("date", "") < day or f.get("kind") == "show_says"]
    facts = [f for f in facts if fact_ok(f)]

    def tidy(team, names, ben, top=3, if_sits=None):
        """Who benefits, why and how much, in a few words, from real numbers only.
        why: a verified show or recap note, else what changed in the games without him
        (started, more minutes), else that he is the one who subs in for him.
        how much: DK points gained in the games without him, else how far tonight's
        projection is above his last 3 games. A name with no real "how much" is dropped."""
        pk = {norm(p["player"]): p for p in players if p["team"] == team}
        them = len(names) > 1
        outk = [norm(x) for x in names]

        def he_played(dates):
            # 12/25: a gain measured against games he already missed is no gain from him
            # sitting (Wembanyama listed under Fox, who had missed those games too).
            return any(any(x["min"] > 0 and x["date"] in dates for x in games_of(team, nm)) for nm in names)
        out = []
        for b in ben:
            p = pk.get(norm(b["player"]))
            if not p:
                continue
            g3 = [x for x in games_of(team, p["player"]) if x["min"] > 0][-3:]
            pd = p["dk"] - sum(x["dk"] for x in g3) / len(g3) if g3 else None
            why, much, score = None, None, None
            if b.get("gdk") is not None:
                if b["gdk"] < 3:  # 12/25: 5 hid real gains (Bassey +4.4 without Curry)
                    continue
                n = b["n"]
                much = "+%s DK without %s" % (r1(b["gdk"]), "them" if them else "him")
                score = b["gdk"]
                who = "them" if them else "him"
                # 12/25: both numbers, labeled: without him vs his last 5 games.
                why = "without %s (%d game%s): %s DK in %d min. Last 5 with %s: %s DK in %d min" % (
                    who, n, "" if n == 1 else "s", r1(b["dkw"]), int(round(b["wmin"])), who, r1(b["dk5"]), int(round(b["recent"])))
                if b.get("starts", 0) >= max(1, n / 2) and b.get("starts_with", 0) < b.get("nwith", 1) / 2:
                    why += ". Started %d of %d without %s" % (b["starts"], n, who)
            elif b.get("subs") is not None:
                share = b["subs"] / max(b["of"], 1)
                if share < 0.15:
                    continue
                why = "subs in %d of %d" % (b["subs"], b["of"])
                if if_sits and p["min"] > 0:
                    # Questionable and he has never missed a game: no real "without him" number
                    # exists. Estimate = his minutes x this player's share of the subs for him x
                    # this player's DK per minute tonight, and it says "estimate".
                    est = if_sits * share * p["dk"] / p["min"]
                    if est < 3:
                        continue
                    much = "about +%s DK" % r1(est)
                    score = est
                else:
                    if pd is None or pd < 3 or not he_played({x["date"] for x in g3}):
                        continue
                    much = "+%s DK" % r1(pd)
                    score = pd
            elif b.get("note"):
                if pd is None or pd < 3 or not he_played({x["date"] for x in g3}):
                    continue
                much = "+%s DK" % r1(pd)
                score = pd
            else:
                continue
            # A show or recap note replaces the computed reason only when it says something
            # concrete about his role (a start or minutes, with a number), not sim odds or praise.
            nt = b.get("note") or ""
            if nt and re.search(r"\d", nt.split(" (")[0]) and re.search(r"start|minute|usage|assist|point|rebound", nt, re.I) \
                    and not re.search(r"sims?\b|%", nt) and (why is None or why.startswith("about ") or why.startswith("subs in")):
                why = nt
            if why is None:
                continue
            if much == "+%s DK" % r1(pd if pd is not None else 0):
                why = why[0].upper() + why[1:] + ". Proj %s DK, up from %s (last 3)" % (r1(p["dk"]), r1(p["dk"] - pd))
            why = tight(why)
            out.append({"player": p["player"], "salary": p.get("salary"), "why": why, "much": much, "score": score,
                        "min": r1(p["min"]), "dk": r1(p["dk"])})
        out.sort(key=lambda b: -b["score"])
        return out[:top]

    def bpos(team, name):
        g = [x for x in games_of(team, name) if x.get("pos")]
        return g[-1]["pos"] if g else None

    def proj_gain(team, name, status, m, top=3):
        """Who gains, read from tonight's projections (Pearce 11/14: his minutes always go to
        someone, whether or not he has missed a game before).
        Out or doubtful: our projections already give his minutes to teammates, so list the
        teammates projected for more minutes or DK points than their recent games, players at
        his position (G/F/C) first.
        Questionable: tonight's projections assume he plays, so split his minutes among the
        teammates at his position by their projected minutes; that is labeled an estimate."""
        mypos = bpos(team, name)
        mates = [p for p in players if p["team"] == team and p["min"] > 0 and not p.get("q") and norm(p["player"]) != norm(name)]
        out = []
        if status in ("Out", "Doubtful"):
            for p in mates:
                # Only teammates our projections give his minutes to ("More minutes with X out").
                # A bump from some other out or the matchup is not his doing (12/20: SGA listed
                # as gaining from Cason Wallace).
                nt = str(p.get("note", ""))
                named = nt.startswith("More min") and name.split(" ")[-1] in nt
                told = any(norm(f.get("out", "")) == norm(name) and norm(f.get("gains", "")) == norm(p["player"]) for f in facts)
                subs_in = sum(1 for sd, st_, pin, pout in subs_all if st_ == team and sd < day and norm(pout) == norm(name) and norm(pin) == norm(p["player"]))
                subs_all_n = sum(1 for sd, st_, pin, pout in subs_all if st_ == team and sd < day and norm(pout) == norm(name))
                if not (named or told or (subs_all_n and subs_in / subs_all_n >= 0.15)):
                    continue
                g5 = [x for x in games_of(team, p["player"]) if x["min"] > 0][-5:]
                g3 = g5[-3:]
                if len(g3) < 2:
                    continue
                um = p["min"] - sum(x["min"] for x in g5) / len(g5)
                ud = p["dk"] - sum(x["dk"] for x in g3) / len(g3)
                if ud < 3:  # 12/25: +1 DK (LaMelo under Hyland) is not worth a reader's attention
                    continue
                if not any(x["min"] > 0 and x["date"] in {y["date"] for y in g3} for x in games_of(team, name)):
                    continue  # he missed those games too, so nothing changes with him out (12/25)
                base = p["dk"] - ud
                # 12/25: one plain sentence a first-time reader understands.
                why = "Proj %s DK in %d min, up from %s (last 3)" % (r1(p["dk"]), int(round(p["min"])), r1(base)) if ud >= 1 \
                    else "Proj %d min, up from %d" % (int(round(p["min"])), int(round(p["min"] - um)))
                much = "+%s DK" % r1(ud) if ud >= 1 else "more min"
                out.append({"player": p["player"], "salary": p.get("salary"), "why": why, "much": much,
                            "score": (1 if bpos(team, p["player"]) == mypos else 0, ud), "min": r1(p["min"]), "dk": r1(p["dk"])})
            out.sort(key=lambda b: b["score"], reverse=True)
        else:
            # Questionable with no games missed: no real "without him" number exists, and a
            # position guess (e.g. SGA gaining from a backup forward) looks wrong (12/20).
            return []
            pm = [p for p in mates if bpos(team, p["player"]) == mypos and p["min"] >= 8] or [p for p in mates if p["min"] >= 15]
            tot = sum(p["min"] for p in pm)
            for p in pm:
                share = p["min"] / tot if tot else 0
                est = m * share * p["dk"] / p["min"]
                if est < 2:
                    continue
                out.append({"player": p["player"], "salary": p.get("salary"),
                            "why": "plays his position (%s), %d minutes tonight" % (mypos or "rotation", int(round(p["min"]))),
                            "much": "about +%s DK" % r1(est), "score": est, "min": r1(p["min"]), "dk": r1(p["dk"])})
            out.sort(key=lambda b: -b["score"])
        for b in out:
            b["score"] = b["score"][1] if isinstance(b["score"], tuple) else b["score"]
        return out[:top]

    def add_notes(team, names, ben):
        """Attach the latest show or recap note to each player who gains, and add teammates
        the notes name who are playing tonight but are not on the list yet."""
        keys = {norm(x) for x in names}
        mine = sorted([f for f in facts if f["team"] == team and norm(f["out"]) in keys], key=lambda f: f["date"])
        act = {norm(p["player"]): p for p in players if p["team"] == team and p["min"] > 0 and not p.get("q")}
        have = {norm(b["player"]) for b in ben}
        fresh = (datetime.now(ZoneInfo("America/New_York")) - timedelta(days=10)).strftime("%Y-%m-%d")
        for f in mine:
            if f["date"] < fresh:
                continue
            k = norm(f["gains"])
            if k not in act:
                continue
            txt = ("sources expect " if f["kind"] == "show_says" else "") + f["what"] + " (" + f["date"][5:].replace("-", "/").lstrip("0") + ")"
            if k in have:
                for b in ben:
                    if norm(b["player"]) == k:
                        b["note"] = txt
            elif len(ben) < 8:
                p = act[k]
                ben.append({"player": p["player"], "note": txt, "min": r1(p["min"]), "dk": r1(p["dk"]), "salary": p.get("salary"), "newstart": new_starter(team, p)})
                have.add(k)
        return ben

    def out_streak(team, name):
        """Team games in a row, up to tonight, that he has missed."""
        order_ = sorted({x["date"] for (tt, _), gs in box.items() if tt == team for x in gs})
        pl = {x["date"] for x in games_of(team, name) if x["min"] > 0}
        n = 0
        for d in reversed(order_):
            if d in pl:
                break
            n += 1
        return n

    def split_gain(team, names, top=6):
        """Who actually gained when these players sat: this season's games where all of them
        (else the biggest ones) missed, compared with the games they played. Every position.
        Ranked by DK points gained. Only teammates active tonight."""
        tdates = {x["date"] for (tt, _), gs in box.items() if tt == team for x in gs}
        # only players who have missed a game this season can tell us anything
        names = [nm for nm in names if tdates - {x["date"] for x in games_of(team, nm) if x["min"] > 0}]
        # 12/25: out his team's last 3+ games = already in his teammates' recent numbers, so
        # nothing changes tonight (and long-term outs are never a storyline).
        names = [nm for nm in names if out_streak(team, nm) < 3]
        names = sorted(names, key=lambda nm: -recent_min(team, nm, 5))
        without = set()
        for k in range(len(names), 0, -1):
            played = set()
            for nm in names[:k]:
                played |= {x["date"] for x in games_of(team, nm) if x["min"] > 0}
            without = tdates - played
            if without:
                names = names[:k]
                break
        # Only games after he joined this team (a new arrival's earlier team games are not "without him").
        firsts = [min([x["date"] for x in games_of(team, nm) if x["min"] > 0] or ["9999"]) for nm in names]
        without = {d for d in without if d > min(firsts or ["9999"])}
        if not names or not without:
            return [], 0, names
        # Keep only the games where nobody bigger also sat (12/20: Sarr showed +18.2 "without
        # Tre Johnson" from games where Anthony Davis also sat).
        top_m = max(recent_min(team, nm, 10) for nm in names)
        keys_n = {norm(x) for x in names}
        roster = {p["player"] for p in players if p["team"] == team} | \
                 {o["player"] for o in doc.get("out", []) if o.get("team") == team}
        bigger = [nm for nm in roster if norm(nm) not in keys_n and recent_min(team, nm, 10) >= max(20, top_m)]
        for bg in bigger:
            without -= tdates - {x["date"] for x in games_of(team, bg) if x["min"] > 0}
        if not without:
            return [], 0, names
        # 12/25 rebuild, tested on 219 real cases this season: what a teammate did in games
        # without him is compared with the teammate's LAST 5 GAMES (his role now), not his whole
        # season. Season comparisons were noise (a flagged +3 DK gain came true 48% of the time,
        # +0.0 DK on average: Bassey under Curry); last 5 came true 60%, +3.0 DK on average.
        # Games without him from the team's last 20 games are used when there are 3+ of them
        # (62%, +3.2 DK), else all of them.
        order = sorted(tdates)
        recent20 = set(order[-20:])
        out = []
        for p in players:
            if p["team"] != team or p["min"] <= 0 or p.get("q") or norm(p["player"]) in keys_n:
                continue
            g = [x for x in games_of(team, p["player"]) if x["min"] > 0]
            wo = [x for x in g if x["date"] in without]
            wr = [x for x in wo if x["date"] in recent20]
            wo = wr if len(wr) >= 3 else wo
            l5 = [x for x in g if x["date"] not in without][-5:]  # his last 5 games WITH him
            if len(wo) < 3 or len(l5) < 3:  # 1 or 2 games is noise, not a pattern
                continue
            dkw, dk5 = sum(x["dk"] for x in wo) / len(wo), sum(x["dk"] for x in l5) / len(l5)
            mw, m5 = sum(x["min"] for x in wo) / len(wo), sum(x["min"] for x in l5) / len(l5)
            out.append({"player": p["player"], "gdk": r1(dkw - dk5), "wmin": r1(mw), "recent": r1(m5), "n": len(wo),
                        "dkw": r1(dkw), "dk5": r1(dk5),
                        "starts": sum(1 for x in wo if x.get("start")), "starts_with": sum(1 for x in l5 if x.get("start")), "nwith": len(l5),
                        "min": r1(p["min"]), "dk": r1(p["dk"]), "salary": p.get("salary"), "newstart": new_starter(team, p)})
        out.sort(key=lambda b: -b["gdk"])
        return ([b for b in out if b["gdk"] >= 3] if top < 99 else out)[:top], len(without), names

    subs_all = load_json(os.path.join(D, "subs.json"), {}).get("subs", [])

    def sub_gain(team, names, top=6):
        """No games without him yet: the teammates who actually sub in for him (ESPN
        play-by-play), at any position, most often first, with tonight's projection."""
        cnt = {}
        keys = {norm(x) for x in names}
        for sd, st_, pin, pout in subs_all:
            if st_ == team and sd < day and norm(pout) in keys:
                cnt[norm(pin)] = cnt.get(norm(pin), 0) + 1
        tot = sum(cnt.values())
        out = []
        for p in players:
            k = norm(p["player"])
            if p["team"] == team and p["min"] > 0 and not p.get("q") and k in cnt and k not in keys:
                out.append({"player": p["player"], "subs": cnt[k], "of": tot, "min": r1(p["min"]), "dk": r1(p["dk"]), "salary": p.get("salary"), "newstart": new_starter(team, p)})
        out.sort(key=lambda b: -b["subs"])
        return out[:top]

    # ---------------------------------------------------------------------------------------
    # WHO GAINS (12/25 rebuild, Pearce: "look at all players - what they did without that
    # player - a fair comp - who will get a boost - who might be undervalued - for every player
    # that is out, every day"). One rule used everywhere on the site. Tested on every fresh out
    # this season (4,202 teammate-nights, 457 team-nights, data before each night only):
    #  * OUT tonight (our projection already gives away his minutes and shots): list teammates
    #    projected 3+ DK above their last 5 games, and only when the gain is tied to him:
    #    they did better in real games without him (3+ games), or, with no such games, they
    #    score more DK a minute with him off the court (play-by-play, garbage time removed).
    #    Picks beat their normal game 65% of the time, +4.3 DK on average (Oct-Nov 65%/+4.5,
    #    Dec 66%/+4.0). Season-long "with vs without" comparisons were noise (48%, +0.0 DK).
    #  * QUESTIONABLE (projection assumes he plays): "if he sits" from real games without him
    #    (3+ games, +3 DK vs last 5: 65%, +3.5 DK); with no such games, only for a star (35+ DK
    #    a game) from on/off-court rates (58%, +3.3 DK). For anyone else nothing is listed:
    #    the numbers could not name a gainer better than chance (54%), so no guessing.
    #  * Out his team's last 3+ games: already in teammates' recent numbers, nothing listed.
    #  * Tested and rejected: adding these boosts on top of our projections (no gain in
    #    accuracy: the projections already carry them), and who-subs-in counts (no gain).
    # ---------------------------------------------------------------------------------------
    tl_by_team = {}
    for fn in sorted(glob.glob(os.path.join(D, "games", "20*.json"))):
        if fn.endswith(".enc") or os.path.basename(fn)[:10] >= day:
            continue
        for gm in load_json(fn, []):
            for side in (gm["away"], gm["home"]):
                ps = {norm(p["player"]): (p["stints"], p.get("ev", [])) for p in gm["players"] if p["team"] == side}
                if ps:
                    tl_by_team.setdefault(side, []).append((ps, [tuple(x) for x in gm.get("garbage", [])]))

    def _cut(iv, gb):
        out_ = []
        for a, b, *_ in iv:
            cur_ = [(a, b)]
            for g0, g1 in gb:
                nx = []
                for x0, x1 in cur_:
                    if x1 <= g0 or x0 >= g1:
                        nx.append((x0, x1))
                    else:
                        if x0 < g0:
                            nx.append((x0, g0))
                        if x1 > g1:
                            nx.append((g1, x1))
                cur_ = nx
            out_ += cur_
        return out_

    def onoff(team, names, who):
        """This player's DK a minute with these players on the court and off it (they missed the
        game = off), this season before tonight, garbage time removed. None under 10 min each."""
        keys = [norm(x) for x in names]
        k = norm(who)
        on_s = on_dk = off_s = off_dk = 0.0
        for ps, gb in tl_by_team.get(team, []):
            if k not in ps:
                continue
            st_, ev_ = ps[k]
            mine = _cut(st_, gb)
            iv = sorted(s for kk in keys if kk in ps for s in _cut(ps[kk][0], []))
            them = []
            for a, b in iv:
                if them and a <= them[-1][1]:
                    them[-1] = (them[-1][0], max(them[-1][1], b))
                else:
                    them.append((a, b))
            tot = sum(b - a for a, b in mine)
            on = sum(max(0, min(a1, b1) - max(a0, b0)) for a0, a1 in mine for b0, b1 in them)
            evs = [(tm, v) for tm, v in ev_ if not any(g0 <= tm < g1 for g0, g1 in gb)]
            don = sum(v for tm, v in evs if any(a <= tm < b for a, b in them))
            on_s += on; on_dk += don; off_s += tot - on; off_dk += sum(v for tm, v in evs) - don
        if on_s < 600 or off_s < 600:
            return None
        return {"on": on_dk / (on_s / 60), "off": off_dk / (off_s / 60), "off_min": off_s / 60}

    proj_vals = sorted(p["dk"] / p["salary"] * 1000 for p in players if p.get("salary") and p["min"] >= 10)
    val_cut = proj_vals[int(len(proj_vals) * 0.85)] if proj_vals else 99

    def gains(team, names, status, top=3):
        """Who gains tonight with these players out (status Out/Doubtful) or if they sit
        (Questionable). Returns (list, reason when the list is empty)."""
        names = [nm for nm in names if out_streak(team, nm) < 3]
        if not names:
            return [], "already out"
        keys = {norm(x) for x in names}
        them = len(names) > 1
        who = "them" if them else "him"
        star = max(sum(x["dk"] for x in [y for y in games_of(team, nm) if y["min"] > 0][-5:]) /
                   max(1, len([y for y in games_of(team, nm) if y["min"] > 0][-5:])) for nm in names) >= 35
        hist = {b["player"]: b for b in split_gain(team, names, top=99)[0]}
        n_missed = max(len({x["date"] for (tt, _), gs in box.items() if tt == team for x in gs} -
                           {x["date"] for x in games_of(team, nm) if x["min"] > 0}) for nm in names)
        out_ = []
        for p in players:
            if p["team"] != team or p["min"] <= 0 or p.get("q") or norm(p["player"]) in keys:
                continue
            g5 = [x for x in games_of(team, p["player"]) if x["min"] > 0][-5:]
            if len(g5) < 3:
                continue
            dk5, m5 = sum(x["dk"] for x in g5) / len(g5), sum(x["min"] for x in g5) / len(g5)
            h = hist.get(p["player"])
            wo_gain = h["dkw"] - dk5 if h else None
            oo = onoff(team, names, p["player"]) if not h else None
            oo_gain = (oo["off"] - oo["on"]) * oo["off_min"] / (oo["off_min"] + 150) * p["min"] if oo else None
            if h:
                tie = "Without %s (%d game%s): %s DK in %d min." % (who, h["n"], "" if h["n"] == 1 else "s", r1(h["dkw"]), int(round(h["wmin"])))
            elif oo:
                tie = "With %s off the court: %s DK a min, %s with %s on." % (who, "%.2f" % oo["off"], "%.2f" % oo["on"], who)
            else:
                tie = ""
            if status in ("Out", "Doubtful"):
                up = p["dk"] - dk5
                tied = (wo_gain is not None and wo_gain > 0) or (wo_gain is None and oo is not None and oo["off"] - oo["on"] >= 0.05)  # 0.05: tested, drops noise ties
                if up < 3 or not tied:
                    continue
                score, est = up, p["dk"]
                much = "+%s DK vs last 5" % r1(up)
                why = "Proj %s DK in %d min. Last 5: %s DK in %d min. %s" % (r1(p["dk"]), int(round(p["min"])), r1(dk5), int(round(m5)), tie)
            else:
                if wo_gain is not None and wo_gain >= 3:
                    score = wo_gain
                    why = "%s Last 5: %s DK in %d min." % (tie, r1(dk5), int(round(m5)))
                elif wo_gain is None and star and oo_gain is not None and oo_gain >= 2:
                    score = oo_gain
                    why = "%s Proj %d min." % (tie, int(round(p["min"])))
                else:
                    continue
                much = "+%s DK if %s sit%s" % (r1(score), "they" if them else "he", "" if them else "s")
                est = p["dk"] + score
            val = est / p["salary"] * 1000 if p.get("salary") else 0
            under = bool(p.get("salary")) and val >= val_cut
            if under:
                why += " Undervalued: %sx value." % ("%.1f" % val)
            out_.append({"player": p["player"], "salary": p.get("salary"), "much": much, "why": why.strip(),
                         "score": r1(score), "under": under, "min": r1(p["min"]), "dk": r1(p["dk"])})
        out_.sort(key=lambda b: -b["score"])
        if out_:
            return out_[:top], ""
        if status in ("Out", "Doubtful"):
            return [], "No teammate projected 3+ DK above his last 5 because of %s" % who
        if n_missed >= 3 and any(norm(b) for b in hist):
            return [], "No teammate gained 3+ DK in games without %s" % who
        if n_missed >= 3:
            return [], "No teammate gained 3+ DK in the %d games %s missed" % (n_missed, "they" if them else "he")
        return [], ("Missed only %d game%s, too few to name anyone" % (n_missed, "" if n_missed == 1 else "s")) if n_missed else "Has not missed a game, so no one is named"

    yday = str(datetime.strptime(day, "%Y-%m-%d").date() - timedelta(days=1))
    played_yday = {x["team"] for v in box.values() for x in v if x["date"] == yday}
    base = load_json(os.path.join(D, "proj_history", day + ".json"), {})
    plog = load_json(os.path.join(D, "player_log.json"), [])
    official = load_json(os.path.join(D, "injury_report.json"), {})
    offp = official.get("players", []) if official.get("date") == day else []
    pending = [t for t in official.get("pending", []) if t in teams] if official.get("date") == day else sorted(teams)

    def last_injury(name):
        e = [x for x in plog if norm(x["player"]) == norm(name) and x["kind"] == "injury"]
        return max(e, key=lambda x: x["date"])["text"] if e else ""

    # --- injury report history per team (data/inj_hist.json): a status is new when it differs
    #     from that team's previous report (a player missing from it counts as new) ---
    hpath = os.path.join(D, "inj_hist.json")
    hist = load_json(hpath, {})
    if official.get("date") == day:
        snap = {}
        for o in offp:
            snap.setdefault(o["team"], {})[o["player"]] = o["status"]
        for t in snap:
            if t not in official.get("pending", []):
                hist.setdefault(t, {})[day] = snap[t]
        for t in hist:  # keep three weeks
            for d0 in [d0 for d0 in hist[t] if d0 < str(datetime.strptime(day, "%Y-%m-%d").date() - timedelta(days=21))]:
                del hist[t][d0]
        json.dump(hist, open(hpath, "w"), indent=1, ensure_ascii=False)

    def prev_status(team, name):
        ds = [d0 for d0 in hist.get(team, {}) if d0 < day]
        if not ds:
            return None, False  # no earlier report saved for this team
        prev = hist[team][max(ds)]
        if name in prev:
            return prev[name], True
        k = norm(name)  # names differ between sources (Jimmy Butler / Jimmy Butler III)
        for n0, v in prev.items():
            if norm(n0) == k or norm(n0).startswith(k + " ") or k.startswith(norm(n0) + " "):
                return v, True
        return None, True

    # --- what changed: statuses first seen after the first run of the day ---
    now = datetime.now(ET)
    spath = os.path.join(D, "brief_state.json")
    st = load_json(spath, {})
    if st.get("date") != day:
        st = {"date": day, "first": now.strftime("%-I:%M %p"), "seen": {}, "log": [], "teams": []}
        first_run = True
    else:
        first_run = False
    st.setdefault("teams", [])
    cur = {}
    for o in offp:
        if o["team"] in teams and not o.get("reason", "").startswith("G League"):
            # 12/23: personal reasons never shown (players' personal lives stay off the site).
            cur[o["player"]] = (o["team"], o["status"], "" if "personal" in o.get("reason", "").lower() else o.get("reason", ""))
    # One entry per player: the official report and the projection source spell some names
    # differently (11/21: "Trey Murphy III" and "Trey Murphy" both showed up as changes).
    sfx = lambda n: re.sub(r" (iii|ii|iv|jr|sr)$", "", norm(n))
    have = {sfx(n) for n in cur}
    for o in doc.get("out", []):
        if o["team"] in teams and sfx(o["player"]) not in have:
            cur[o["player"]] = (o["team"], "Out", "")
            have.add(sfx(o["player"]))
    # Drop duplicate spellings already in today's log and seen list.
    keep, seenk = [], set()
    for c in st["log"]:
        k = (sfx(c["player"]), c["status"], c["time"])
        if k not in seenk:
            seenk.add(k); keep.append(c)
    st["log"] = [c for c in keep if c["player"] in cur or sfx(c["player"]) not in {sfx(n) for n in cur} or
                 not any(sfx(n) == sfx(c["player"]) and n != c["player"] for n in cur)]
    for n in list(st["seen"]):
        if n not in cur and any(sfx(m) == sfx(n) for m in cur):
            del st["seen"][n]
    # A player first seen after the first run (for example when his team files its first report of
    # the day later on) is compared with his team's previous report, so players who were already out
    # (or already questionable) are not listed as "changes".
    filed = {t for t in {v[0] for v in cur.values()} if t not in official.get("pending", [])}
    for name, (team, status, why) in cur.items():
        old = st["seen"].get(name)
        if old is None and not first_run:
            prev_st, known = prev_status(team, name)
            if not known:
                st["seen"][name] = status
                continue
            old = prev_st
        if old != status:
            if not first_run:
                st["log"].append({"player": name, "team": team, "status": status, "was": old or "", "why": why,
                                  "time": now.strftime("%-I:%M %p")})
            st["seen"][name] = status
    st["teams"] = sorted(set(st["teams"]) | filed)
    json.dump(st, open(spath, "w"), indent=1, ensure_ascii=False)
    changed = list(reversed(st["log"]))[:10]
    new_today = {c["player"] for c in st["log"]}

    intraday = {}
    for c in st["log"]:
        intraday[c["player"]] = c
    newd = {}
    for o in offp:
        ps, known = prev_status(o["team"], o["player"])
        newd[o["player"]] = (known and ps != o["status"]) or o["player"] in intraday
    new_today = {norm(k) for k in new_today} | {norm(k) for k, v in newd.items() if v and k in cur}

    # --- outs that matter tonight (played 12+ minutes a game recently) ---
    outs = []
    for o in doc.get("out", []):
        if o["team"] not in teams:
            continue
        m = recent_min(o["team"], o["player"])
        if m >= 12:
            outs.append({"player": o["player"], "team": o["team"], "min": r1(m), "note": last_injury(o["player"]) or o.get("note", "")})
    outs.sort(key=lambda o: -o["min"])

    # --- If he sits: per team, tonight's outs and the teammates projected above their recent minutes ---
    sits = []
    for t in sorted({o["team"] for o in outs if o["min"] >= 15}):
        tout = [o for o in outs if o["team"] == t and o["min"] >= 15]
        tout = [o for o in tout if out_streak(t, o["player"]) < 3]  # long-term outs are old news
        if not tout:
            continue
        sb, _ = gains(t, [o["player"] for o in tout], "Out")
        snames = []
        if not sb:
            continue
        sits.append({"team": t, "outs": [{"player": o["player"], "min": o["min"], "note": o["note"], "new": norm(o["player"]) in new_today} for o in tout],
                     "new": any(norm(o["player"]) in new_today for o in tout), "lost": r1(sum(o["min"] for o in tout)),
                     "benefits": sb, "split_of": snames})
    sits.sort(key=lambda s: (not s["new"], -s["lost"]))

    # --- injury table: tonight's official report, new first, with who benefits ---
    gtime = {}
    for g in games:
        for t in (g["away"], g["home"]):
            gtime[t] = (g.get("time") or "", g["away"] + " at " + g["home"])
    sits_by = {s["team"]: s for s in sits}
    order = {"Out": 0, "Doubtful": 1, "Questionable": 2, "Probable": 3, "Available": 4}
    pbyk = {(p["team"], norm(p["player"])): p for p in players}
    inj = []

    # Each injured player's last game (11/17, for the injury table): date, opponent, final score,
    # his DK points and minutes, from our box scores and the Games tab files.
    _box = {}
    for f in sorted(glob.glob(os.path.join(D, "proj_history", "box", "2*.json"))):
        day_ = os.path.basename(f)[:10]
        if day_ >= str(datetime.now(ZoneInfo("America/New_York")).date()):
            continue
        for x in load_json(f, []):
            if (x.get("min") or 0) > 0:
                _box[norm(x["player"])] = (day_, x)
    _games = {}

    def last_game(name):
        hit = _box.get(norm(name))
        if not hit:
            return None
        day_, x = hit
        if day_ not in _games:
            _games[day_] = load_json(os.path.join(D, "games", day_ + ".json"), [])
        g = next((g for g in _games[day_] if x["team"] in (g.get("away"), g.get("home"))), None)
        out = {"date": day_, "dk": round(x.get("dk") or 0, 1), "min": round(x.get("min") or 0)}
        if g and g.get("final"):
            home = g["home"] == x["team"]
            opp = g["away"] if home else g["home"]
            a, h = g["final"]
            me, them = (h, a) if home else (a, h)
            out.update({"opp": opp, "ha": "vs" if home else "@", "res": "W" if me > them else "L", "score": "%d-%d" % (max(me, them), min(me, them))})
        return out

    for o in offp:
        if o["team"] not in teams or o.get("reason", "").startswith("G League"):
            continue
        name, t, status = o["player"], o["team"], o["status"]
        ps, known = prev_status(t, name)
        isnew = newd.get(name, False)
        if status in ("Available", "Probable") and not isnew:
            continue
        m = recent_min(t, name)
        ben, est = [], False
        # 12/25: same floor as the test (15+ min a game over his last 5): a 12-minute player's
        # absence could not be tied to anyone (DeRozan's 12 min "going" to Jokic read as noise).
        g5_ = [x for x in games_of(t, name) if x["min"] > 0][-5:]
        m5_ = sum(x["min"] for x in g5_) / len(g5_) if g5_ else 0
        none_why = "" if m5_ >= 15 else "Plays %d min a game, too few to name who gains" % int(round(m5_))
        if out_streak(t, name) >= 3:
            pass  # already out 3+ games: his absence is in his teammates' recent numbers
        elif status in ("Out", "Doubtful", "Questionable") and m5_ >= 15:
            ben, none_why = gains(t, [name], status)
            est = status == "Questionable" and bool(ben)
        c = intraday.get(name)
        lg = last_game(name)
        sal = (byname.get(norm(name)) or {}).get("salary") or doc.get("salaries", {}).get("%s|%s" % (norm(name), t))
        inj.append({"last": lg, "game": gtime.get(t, ("", ""))[1], "time": gtime.get(t, ("", ""))[0], "team": t, "player": name,
                    "status": status, "reason": o.get("reason", "") if o.get("reason") not in ("-", None) and "personal" not in o.get("reason", "").lower() else "",
                    "streak": out_streak(t, name), "none": none_why, "missed": len({x["date"] for (tt, _), gs in box.items() if tt == t for x in gs} - {x["date"] for x in games_of(t, name) if x["min"] > 0}),
                    "new": isnew, "was": (c["was"] if c else (ps or "")) if isnew else "", "known": known,
                    "changed_at": c["time"] if c else "", "salary": sal, "min": r1(m), "benefits": ben, "estimate": est})
    inj.sort(key=lambda r: (not r["new"], r["time"], order.get(r["status"], 9), -r["min"]))

    def keep_row(r):  # players who matter: real minutes, or a new status for someone in the rotation
        return r["min"] >= 10 or (r["new"] and r["min"] > 0 and r["status"] in ("Out", "Doubtful", "Questionable"))
    injuries = {"report": official.get("report", ""), "url": official.get("url", ""), "pending": pending,
                "rows": [r for r in inj if keep_row(r)],
                "minor": [{"player": r["player"], "team": r["team"], "status": r["status"]} for r in inj if not keep_row(r)]}

    # --- What changed, short: the biggest changes first, one "play" or "less value" line each.
    # Size = the changed players' own DK points a game this season (half for questionable),
    # so a star's news outranks a bench player's. Nothing with no real teammate numbers is dropped
    # unless the player himself scores 20+ DK a game.
    def avgdk(team, name):
        g = [x for x in games_of(team, name) if x["min"] > 0]
        return sum(x["dk"] for x in g) / len(g) if g else 0.0
    injk = {norm(r["player"]): r for r in inj}
    items, cleared = [], {}
    for c in st["log"]:
        if c["status"] in ("Probable", "Available") and c["was"] in ("Out", "Doubtful", "Questionable"):
            cleared.setdefault(c["team"], {})[c["player"]] = c
    for c in reversed(st["log"]):
        if c["status"] not in ("Out", "Doubtful", "Questionable") or norm(c["player"]) not in injk:
            continue
        if any(i["key"] == c["player"] for i in items):
            continue
        r = injk[norm(c["player"])]
        if r["status"] != c["status"]:
            continue
        size = avgdk(c["team"], c["player"]) * (0.5 if c["status"] == "Questionable" else 1)
        names = [{"player": b["player"], "salary": b.get("salary"), "much": b["much"]} for b in r["benefits"][:2]]
        if not names and size < 20:
            continue
        items.append({"key": c["player"], "team": c["team"], "head": c["player"] + " " + c["status"].upper(),
                      "st": c["status"], "act": ("Play" if c["status"] != "Questionable" else "If he sits, play") if names else "", "names": names,
                      "none": "" if names else (r.get("none") or ""), "time": c["time"], "size": r1(size)})
    for t, cl in cleared.items():
        nm = sorted([n for n in cl if recent_min(t, n) >= 15], key=lambda n: -avgdk(t, n))
        if not nm:
            continue
        size = sum(avgdk(t, n) for n in nm)
        lose = {}
        for n in nm:  # who scored more in the games each one missed: they lose that edge now
            for b in tidy(t, [n], split_gain(t, [n])[0]):
                if b["player"] not in nm and (b["player"] not in lose or b["score"] > lose[b["player"]]["score"]):
                    lose[b["player"]] = dict(b, without=n)
        names = [{"player": b["player"], "salary": b.get("salary"), "much": "+%s DK without %s" % (r1(b["score"]), b["without"])}
                 for b in sorted(lose.values(), key=lambda b: -b["score"])[:2]]
        head = (", ".join(nm[:3]) + (" +%d more" % (len(nm) - 3) if len(nm) > 3 else "")) + " CLEARED"
        items.append({"key": t, "team": t, "head": head, "st": "Probable", "act": "Less value" if names else "",
                      "names": names, "time": max(c["time"] for c in cl.values()), "size": r1(size)})
    items.sort(key=lambda i: -i["size"])

    # --- game cards ---
    maxou = max((g.get("ou") or 0) for g in games) if games else 0
    minou = min((g.get("ou") or 999) for g in games) if games else 0
    cards = []
    for g in sorted(games, key=lambda g: (g.get("time") or "", -(g.get("ou") or 0))):
        tags = []
        if g.get("ou") == maxou and len(games) > 1:
            tags.append("Highest total")
        if g.get("ou") == minou and len(games) > 2:
            tags.append("Lowest total")
        if (g.get("line") or 0) >= 9:
            tags.append("Blowout risk")
        elif (g.get("line") or 99) <= 2.5:
            tags.append("Close game")
        b2b = [t for t in (g["away"], g["home"]) if t in played_yday]
        if b2b:
            tags.append(("Both teams" if len(b2b) == 2 else b2b[0]) + " on a back-to-back")
        side = {}
        for t in (g["away"], g["home"]):
            side[t] = {
                "out": [{"player": o["player"], "min": o["min"]} for o in outs if o["team"] == t][:4],
                "q": [{"player": p["player"], "min": r1(p["min"])} for p in players if p["team"] == t and p.get("q")][:4],
            }
        gp = [p for p in players if p["team"] in (g["away"], g["home"]) and p.get("dk")]
        line = ""
        gs = sorted([s for s in sits if s["team"] in (g["away"], g["home"])], key=lambda s: -s["lost"])
        if gs:
            s = gs[0]
            names = [b["player"] for b in s["benefits"][:6]]
            who = " and ".join(o["player"] for o in s["outs"][:2])
            lst = names[0] if len(names) == 1 else ", ".join(names[:-1]) + " and " + names[-1]
            line = "%s %s out, so %s should play more than usual." % (who, "are" if len(s["outs"]) > 1 else "is", lst)
        elif gp:
            top = max(gp, key=lambda p: p["dk"])
            line = "%s has the top projection in this game at %.1f DK points." % (top["player"], top["dk"])
        cards.append({"away": g["away"], "home": g["home"], "time": g.get("time"), "slate": g.get("slate"),
                      "ou": g.get("ou"), "fav": g.get("fav"), "line": g.get("line"),
                      "away_pts": g.get("away_pts"), "home_pts": g.get("home_pts"),
                      "tags": tags, "teams": side, "key": line})

    # --- trending: last 3 games vs before (needs 2+ earlier games) ---
    hot, mins = [], []
    for p in players:
        if p["min"] < 10:
            continue
        g = [x for x in games_of(p["team"], p["player"]) if x["min"] > 0]
        if len(g) < 5:
            continue
        a, b = g[-3:], g[:-3]
        ad, bd = sum(x["dk"] for x in a) / 3, sum(x["dk"] for x in b) / len(b)
        am, bm = sum(x["min"] for x in a) / 3, sum(x["min"] for x in b) / len(b)
        if abs(ad - bd) >= 8 and bd > 0 and abs(ad - bd) / bd >= 0.25:
            hot.append({"player": p["player"], "team": p["team"], "kind": "hot" if ad > bd else "cold",
                        "last": r1(ad), "before": r1(bd), "n": len(b)})
        if abs(am - bm) >= 5:
            mins.append({"player": p["player"], "team": p["team"], "kind": "up" if am > bm else "down",
                         "last": r1(am), "before": r1(bm), "n": len(b)})
    hot.sort(key=lambda x: -abs(x["last"] - x["before"]))
    mins.sort(key=lambda x: -abs(x["last"] - x["before"]))

    # Why he is trending, in 1-2 short sentences: what the shows and helpers said this week first,
    # then research (who was out in his last 3 games, a change in his starts). No line if no reason.
    facts = load_json(os.path.join(D, "role_facts.json"), [])
    SHOWS = ("LO-", "OMS-", "FA-", "SE-", "DB-", "SP-", "STK-", "RW-", "TL-", "N2S-", "YN-", "KOC-")
    RESEARCH = ("ESPN-", "WEB-", "NBA-INJ", "BLOW", "WOWY")
    week = str(datetime.strptime(day, "%Y-%m-%d").date() - timedelta(days=7))

    def first_sentence(t, cap=230):
        m = re.match(r"(.+?(?<!Jan)(?<!Feb)(?<!Mar)(?<!Apr)(?<!Jun)(?<!Jul)(?<!Aug)(?<!Sep)(?<!Oct)(?<!Nov)(?<!Dec)(?<!Jr)(?<!Sr)(?<!St)(?<!Mr)(?<!vs)(?<!No)[.!?])(\s|$)", t.strip())
        out = m.group(1) if m else t.strip()
        return out if len(out) <= cap else out[:cap].rsplit(" ", 1)[0].rstrip(",;") + "."

    def trend_why(t):
        k = norm(t["player"])
        notes = [e for e in plog if norm(e["player"]) == k and e["date"] >= week
                 and e.get("src", "").startswith(SHOWS + RESEARCH) and e.get("kind") != "injury"]
        notes.sort(key=lambda e: (0 if e["src"].startswith(SHOWS) else 1, -int(e["date"].replace("-", ""))))
        if notes:
            return first_sentence(notes[0]["text"])
        g = [x for x in games_of(t["team"], t["player"]) if x["min"] > 0]
        last3, before = g[-3:], g[:-3]
        up = t["kind"] in ("hot", "up")
        if up:
            ds = {x["date"] for x in last3}
            outs = []
            for f in facts:
                if f.get("kind") == "happened" and f.get("date") in ds and norm(f.get("gains", "")) == k and f["out"] not in outs:
                    outs.append(f["out"])
            if outs:
                who = outs[0] if len(outs) == 1 else ", ".join(outs[:-1]) + " and " + outs[-1]
                return "His last 3 games came with %s out." % who
        s3, sb = sum(1 for x in last3 if x.get("start")), sum(1 for x in before if x.get("start"))
        if s3 == 3 and sb <= len(before) / 3:
            return "He has started his last 3 games after starting %d of his %d before that." % (sb, len(before))
        if s3 == 0 and sb >= len(before) * 2 / 3:
            return "He has come off the bench in his last 3 games after starting %d of his %d before that." % (sb, len(before))
        return ""

    # 12/10: hand-written trend reasons (pipeline/trend_tpl.txt) come first; the automatic line is only a fallback.
    tw = load_json(os.path.join(D, "trend_why.json"), {})
    tw = {norm(k): v for k, v in (tw.get("players") or {}).items()} if tw.get("date") == day else {}
    for t in hot + mins:
        w = tw.get(norm(t["player"])) or trend_why(t)
        if w:
            t["why"] = w

    # --- where the field is going (our Own% estimate) ---
    owned = [p for p in players if p.get("own") is not None and p.get("salary")]
    chalk = sorted(owned, key=lambda p: -p["own"])[:4]
    lev = sorted([p for p in owned if p["own"] < 10 and p["min"] >= 22], key=lambda p: -(p["dk"] / p["salary"]))[:3]
    fp = lambda p: {"player": p["player"], "team": p["team"], "own": p["own"], "dk": r1(p["dk"]), "salary": p["salary"]}

    # --- last night ---
    last = {}
    prev = max([d for d in dates if d < day] or [""])
    if prev:
        rows = [x for v in box.values() for x in v if x["date"] == prev]
        top = sorted(rows, key=lambda x: -x["dk"])[:5]
        pb = load_json(os.path.join(D, "proj_history", prev + ".json"), {})
        surprise = []
        for x in rows:
            b = pb.get(norm(x["player"]))
            if b and b.get("min", 0) > 0 and abs(x["min"] - b["min"]) >= 12:
                surprise.append({"player": x["player"], "team": x["team"], "min": x["min"], "proj": r1(b["min"])})
        surprise.sort(key=lambda s: -abs(s["min"] - s["proj"]))
        hurt = re.compile(r"\b(left (the game|the floor|early|in the|after|with|on [A-Z]|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|leaving|exited|did not return|hurt his|got hurt|was hurt|went down|helped off|tweaked|rolled his)", re.I)
        inj = [{"player": e["player"], "team": e["team"], "text": e["text"]} for e in plog
               if e["date"] in (prev, day) and e["kind"] == "injury" and hurt.search(e["text"])]
        # Why lines from the Last Night tab (shows first, then research); night_why.py writes them.
        nw = load_json(os.path.join(D, "nights.json"), {}).get("nights", {}).get(prev, {})
        why = {norm(r["player"]): r["why"] for r in nw.get("players", []) if r.get("why")}
        for x in surprise:
            if why.get(norm(x["player"])):
                x["why"] = why[norm(x["player"])]
        last = {"date": prev, "top": [dict({"player": x["player"], "team": x["team"], "dk": x["dk"], "min": x["min"],
                                       "pts": x["pts"], "reb": x["reb"], "ast": x["ast"]},
                                      **({"why": why[norm(x["player"])]} if why.get(norm(x["player"])) else {})) for x in top],
                "surprise": surprise[:4], "injuries": inj[:4]}

    # Season DK average per game played, shown next to each "who benefits" boost.
    glog = load_json(os.path.join(D, "gamelogs.json"), {})
    def savg(name):
        g = [x for x in glog.get(norm(name), []) if x[5] and x[5] > 0]
        return round(sum(x[13] for x in g) / len(g), 1) if g else None
    for r in (injuries.get("rows") or []) + sits:
        for b in r.get("benefits") or []:
            b["avg"] = savg(b["player"])

    out = {"date": day, "updated": doc.get("updated"), "games": len(games), "pending": pending,
           # 12/25: never later than the earliest change it lists ("since the first report at
           # 3:47 AM" sat above changes timed 2:23 AM).
           "first_report": min([st.get("first")] + [c["time"] for c in st["log"]], key=lambda t: datetime.strptime(t, "%I:%M %p")) if st.get("first") else st.get("first"), "cards": cards, "changed": changed, "chg": items, "sits": sits[:6],
           "hot": hot[:5], "minutes": [m for m in mins if m["player"] not in {h["player"] for h in hot[:5]}][:5],  # 12/25: no player twice "chalk": [fp(p) for p in chalk], "leverage": [fp(p) for p in lev],
           "last": last, "injuries": injuries}
    json.dump(out, open(os.path.join(D, "brief.json"), "w"), indent=1, ensure_ascii=False)
    print("brief:", day, len(cards), "games,", len(sits), "if-he-sits,", len(changed), "changes,", len(hot), "hot/cold,", len(mins), "minutes")


if __name__ == "__main__":
    main()
