"""Build tonight's nbadfs projections.

Baseline: public SportsLine player projections (minutes and stat line) and
DailyFantasyFuel (DK salary, position, injury flag, starter flag, Vegas).
Our layer: live outs with minutes handed to teammates, manual notes from our
database (data/proj_adjust.json), recent actual minutes from box scores, and
each team scaled to 240 minutes. Stats and DK points scale with minutes.

Writes data/projections.json (public) and data/proj_history/DATE.json
(minutes only, used later to grade accuracy).

Usage: python3 scripts/projections.py [--date YYYY-MM-DD] [--sl file.html] [--dff file.html]
"""
import argparse
import html
import json
import os
import re
import sys
import unicodedata
import urllib.request
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

ET = ZoneInfo("America/New_York")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data")
HIST = os.path.join(D, "proj_history")
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"}
SL_URL = "https://www.sportsline.com/nba/expert-projections/simulation/"
DFF_URL = "https://www.dailyfantasyfuel.com/nba/projections/"
ESPN_SB = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates="

TEAM = {"NY": "NYK", "SA": "SAS", "GS": "GSW", "NO": "NOP", "PHO": "PHX", "UTAH": "UTA", "WSH": "WAS",
        "BRK": "BKN", "BK": "BKN", "CHO": "CHA", "NOR": "NOP", "SAN": "SAS", "GSW": "GSW", "NYK": "NYK"}
STATS = ("pts", "reb", "ast", "stl", "blk", "to")
MAX_MIN = 42.0


BENCH_SHARE = 0.5  # 12/23 test: DK players missing from both outside lists play about half their recent average



def tight_note(t):
    """12/25 (Pearce: brief, succinct, makes sense): the site's projection notes in short words."""
    R = [(r"Projected from our box scores: his rate over his last (\d+ games?) played and his recent bench minutes\.",
          r"From our box scores: his last \1 and recent bench min."),
         (r"Projected from our box scores: his recent bench minutes\.", "From our box scores: his recent bench min."),
         (r"Kept near his last 5 games: ([\d.]+) min a game\.", r"Kept near his last 5 games (\1 min)."),
         (r"Projected from our box scores until today's outside numbers post: his last (\d+ games?) and his team's last 5 games\.",
          r"From our box scores until today's outside numbers post: his last \1."),
         (r"No minutes in his team's last (\d+) games, so we project none tonight\.", r"No min in his team's last \1 games, so 0 projected."),
         (r"More minutes with (.+?) out: he played ([\d.]+) minutes a game in the (\d+ games?) without (him|them) this season\.",
          r"More min with \1 out: \2 min a game in \3 without \4."),
         (r"More center minutes with (.+?) out: the team has played ([\d.]+) center minutes a game lately\.",
          r"More center min with \1 out (team plays \2 center min a game)."),
         (r"Moved toward his recent minutes \(([\d.]+) a game\)\.", r"Set near his recent min (\1 a game)."),
         (r"Cut back toward his minutes over his team's last (\d+) games\.", r"Cut toward his min over his team's last \1 games."),
         (r"Takes minutes from (.+?) \(subbed in for him (\d+) of (\d+) times this season\)\.", r"Takes min from \1 (subbed in \2 of \3 times)."),
         (r"Projected from his last (\d+) games\.", r"From his last \1 games."),
         (r"Listed out\. (Questionable|Probable|Doubtful): ", r"\1: "),
         (r" \(NBA injury report, [^)]*\)", "")]
    for a, b in R:
        t = re.sub(a, b, t)
    return t

def fix_team(t):
    t = (t or "").strip().upper()
    return TEAM.get(t, t)


ALIAS = {"ronald holland": "ron holland", "nicolas claxton": "nic claxton", "moe wagner": "mo wagner", "nahshon hyland": "bones hyland", "benedict mathurin": "bennedict mathurin", "carlton carrington": "bub carrington", "dom barlow": "dominick barlow"}


def norm(s):
    s = unicodedata.normalize("NFKD", s or "")
    s = "".join(c for c in s if not unicodedata.combining(c)).lower()
    s = re.sub(r"[^a-z ]", "", s.replace("-", " "))
    s = re.sub(r"\s+", " ", s).strip()
    for suf in (" iii", " ii", " iv", " jr", " sr"):
        if s.endswith(suf):
            s = s[: -len(suf)].strip()
    return ALIAS.get(s, s)


def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=40) as r:
        return r.read().decode("utf-8", "replace")


def f(x, d=0.0):
    try:
        return float(str(x).replace(",", ""))
    except (TypeError, ValueError):
        return d


def parse_sl(page):
    """SportsLine table rows -> list of dicts."""
    body = re.search(r'<tbody class="sl-dt-tbody">(.*?)</tbody>', page, re.S)
    if not body:
        raise SystemExit("SportsLine table not found")
    rows = []
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", body.group(1), re.S):
        c = [html.unescape(re.sub(r"<[^>]+>", "", x)).strip() for x in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)]
        if len(c) < 22:
            continue
        name = c[0].replace("`", "'")
        rows.append({"player": name, "pos": c[1], "team": fix_team(c[2]), "game": c[3],
                     "dk": f(c[5]), "pts": f(c[8]), "min": f(c[9]), "ast": f(c[12]), "reb": f(c[13]),
                     "blk": f(c[16]), "stl": f(c[17]), "to": f(c[18]), "fga": f(c[11]),
                     "fta": (f(c[19]) / f(c[20])) if f(c[20]) > 0 else 0.0})
    return rows


DFF_DATA = "https://www.dailyfantasyfuel.com/data/"


def dff_all(day):
    """Every player on DailyFantasyFuel's DraftKings classic slates for the day, from the same
    public data its free lineup optimizer loads (no login). The projections page itself only
    shows the top 25 without a login. Same row format as parse_dff, plus "ppg" (DFF's DK
    projection). Returns [] if DFF has nothing for the day."""
    import calendar
    want = "%s %d," % (calendar.month_abbr[int(day[5:7])], int(day[8:10]))
    slates = json.loads(get(DFF_DATA + "slates/next/nba/dk?x=1"))
    slates = [x for x in slates if not x.get("showdown_flag") and str(x.get("start_string", "")).startswith(want)]
    slates.sort(key=lambda x: -int(x.get("game_count") or 0))
    out, seen = [], set()
    for sl in slates:
        rows = json.loads(get(DFF_DATA + "playerdetails/nba/dk/%s?x=1" % sl["url"]))
        score = {fix_team(r.get("team")): f(r.get("projected_team_score"), None) for r in rows}
        for r in rows:
            name = ("%s %s" % (r.get("first_name") or "", r.get("last_name") or "")).strip()
            team = fix_team(r.get("team"))
            if not name or (norm(name), team) in seen:
                continue
            seen.add((norm(name), team))
            opp = fix_team(r.get("opp"))
            pos = r.get("position_code") or ""
            if r.get("position_code_alt") and r["position_code_alt"] not in pos:
                pos = pos + "/" + r["position_code_alt"]
            ts, os_ = score.get(team), score.get(opp)
            out.append({"player": name, "team": team, "opp": opp, "home": r.get("location") == "vs", "date": day,
                        "pos": pos, "salary": int(f(r.get("salary"))), "inj": r.get("injury_status") or "",
                        "start": str(r.get("depth_rank")) == "1" or str(r.get("starter_flag")) == "1",
                        "spread": f(r.get("team_spread"), None), "ou": (ts + os_) if ts is not None and os_ is not None else None,
                        "tm_pts": ts, "ppg": f(r.get("ppg"), None)})
    return out


def parse_dff(page):
    out = []
    for attrs, body in re.findall(r'<tr class="[^"]*projections-listing[^"]*"([^>]*)>(.*?)</tr>', page, re.S):
        a = {k: html.unescape(v) for k, v in re.findall(r'data-([a-z_0-9]+)=\s*"([^"]*)"', attrs)}
        m = re.search(r'<td>\s*([^<]*?)\s*</td>\s*<td class="border-left-1', body)
        stxt = (m.group(1) if m else "").strip().upper()
        if not a.get("name"):
            continue
        pos = a.get("pos", "")
        if a.get("pos_alt") and a["pos_alt"] not in pos:
            pos = pos + "/" + a["pos_alt"]
        out.append({"player": a["name"], "team": fix_team(a.get("team")), "opp": fix_team(a.get("opp")),
                    "home": a.get("loc") == "vs", "date": a.get("start_date", ""), "pos": pos,
                    "salary": int(f(a.get("salary"))), "inj": a.get("inj", ""), "start": a.get("depth_rank") == "1" or stxt in ("EXP.", "EXP", "YES", "Y", "CONF.", "CONF", "CONFIRMED", "STARTER"),
                    "spread": f(a.get("spread"), None), "ou": f(a.get("ou"), None), "tm_pts": f(a.get("proj_score"), None)})
    return out


def dk_salaries(day):
    """Official DraftKings classic salaries, positions and player IDs:
    {(norm name, team): (salary, pos, id, slate)}. The main slate is the
    featured classic contest with the most games; when DraftKings splits the
    night, the biggest classic contest (featured or not) with no main-slate teams
    is the late slate. Main-slate prices win if a player shows up in both."""
    out = {}
    try:
        lob = json.loads(get("https://www.draftkings.com/lobby/getcontests?sport=NBA"))
        # Every classic draft group today. DraftKings does not always tag the late ("Night")
        # classic slate as Featured, so the tag only decides the main slate, not the late one.
        groups = [g for g in lob.get("DraftGroups", []) if g.get("ContestTypeId") == 70 and
                  str(g.get("StartDateEst", "")).startswith(day)]
    except Exception:
        return out
    if not groups:
        return out
    import csv as _csv
    import io as _io

    def read(g):
        rows = {}
        try:
            txt = get("https://www.draftkings.com/lineup/getavailableplayerscsv?contestTypeId=70&draftGroupId=%s" % g["DraftGroupId"])
        except Exception:
            return rows
        for row in _csv.DictReader(_io.StringIO(txt.lstrip("\ufeff"))):
            try:
                rows[(norm(row["Name"]), fix_team(row["TeamAbbrev"]))] = (int(row["Salary"]), row["Position"], row.get("ID", ""))
            except (KeyError, ValueError):
                continue
        return rows

    groups.sort(key=lambda x: (x.get("DraftGroupTag") != "Featured", -x.get("GameCount", 0), x.get("StartDateEst", "")))
    main = read(groups[0])
    groups = [groups[0]] + sorted(groups[1:], key=lambda x: (-x.get("GameCount", 0), x.get("StartDateEst", "")))
    for k, v in main.items():
        out[k] = v + ("main",)
    main_teams = {t for _, t in main}
    for g in groups[1:]:
        late = read(g)
        if late and not ({t for _, t in late} & main_teams):
            for k, v in late.items():
                out.setdefault(k, v + ("late",))
            break
    return out


def back_to_backs(day, teams):
    """{team: 2} for teams that also played yesterday (second night of a back-to-back),
    {team: 1} for teams that also play tomorrow (first night). Second night wins."""
    d0 = date.fromisoformat(day)
    yday = set(espn_games((d0 - timedelta(days=1)).isoformat()))
    tmrw = set(espn_games((d0 + timedelta(days=1)).isoformat()))
    out = {}
    for t in sorted(teams):
        if t in yday:
            out[t] = 2
        elif t in tmrw:
            out[t] = 1
    return out


def espn_games(day):
    """Tonight's games from ESPN: {team: {opp, home, time}}."""
    games = {}
    try:
        d = json.loads(get(ESPN_SB + day.replace("-", "")))
    except Exception:
        return games
    for e in d.get("events", []):
        comp = e["competitions"][0]
        teams = {c["homeAway"]: fix_team(c["team"]["abbreviation"]) for c in comp["competitors"]}
        t = e.get("date", "")
        odds = (comp.get("odds") or [{}])[0]
        ou = odds.get("overUnder")
        fav, line = "", None
        det = str(odds.get("details") or "")
        if det and det.upper() != "EVEN" and " " in det:
            fav = fix_team(det.split(" ")[0])
            try:
                line = abs(float(det.split(" ")[1]))
            except ValueError:
                line = None
        for side, other in (("home", "away"), ("away", "home")):
            games[teams[side]] = {"opp": teams[other], "home": side == "home", "time": t, "ou": ou, "fav": fav, "line": line}
    return games


def load_json(path, default):
    try:
        with open(path, encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, ValueError):
        return default


def spread_minutes(team_rows, amount, skip, cap=None):
    """Give `amount` minutes to teammates in proportion to their minutes, capped at MAX_MIN."""
    cap = cap or MAX_MIN
    left = amount
    for _ in range(8):
        pool = [r for r in team_rows if r["min"] > 0 and r["player"] not in skip and r["min"] < cap]
        tot = sum(r["min"] for r in pool)
        if left <= 0.05 or tot <= 0:
            break
        given = 0.0
        for r in pool:
            add = min(left * r["min"] / tot, cap - r["min"])
            r["min"] += add
            given += add
        left -= given
    return amount - left


def spread_out_minutes(team_rows, amount, skip, opos, posof, cap=38.0):
    """1/2: a sitting player's minutes go to teammates by room left under 38 minutes, and 1.5x
    to his own position (G/F/C). Starters near 34 have little room, so the bench and his backup
    take most of them. Tested on 437 box-score games with a fresh out (Oct 20 - Jan 1): team
    minutes miss 5.46 -> 5.03 (Oct-Nov 5.57 -> 5.15, Dec-Jan 5.36 -> 4.94) vs. giving them out
    by minutes played."""
    left = amount
    for _ in range(8):
        pool = [r for r in team_rows if r["min"] > 0 and r["player"] not in skip and r["min"] < cap]
        w = [max(0.5, cap - r["min"]) * (1.5 if opos and posof(r) == opos else 1.0) for r in pool]
        tw = sum(w)
        if left <= 0.05 or tw <= 0:
            break
        given = 0.0
        for r, x in zip(pool, w):
            add = min(left * x / tw, cap - r["min"])
            r["min"] += add
            given += add
        left -= given
    return amount - left


def auto_storylines(day, doc):
    """If nobody has written today's storylines yet, build them from tonight's injury news."""
    qpath = os.path.join(D, "quickhits.json")
    qh = load_json(qpath, None)
    if qh is None:
        return
    st = qh.get("storylines") or {}
    if st.get("date") == day:
        return
    rank = {}
    rk = load_json(os.path.join(D, "rankings", "nba-top250-points-2026-27.json"), {})
    for r in rk.get("rows", []):
        rank[norm(r["player"])] = r["rank"]
    ours = {norm(p["player"]): p for p in load_json(os.path.join(D, "players.json"), [])}
    sits = {}
    for it in qh.get("if_sits", []):
        for nm in str(it.get("out", "")).split(" or "):
            sits.setdefault(norm(nm), it)
    opp = {}
    for g in doc.get("games", []):
        opp[g["away"]], opp[g["home"]] = (g["home"], "at"), (g["away"], "vs")
    # 12/10: a player who has missed 3+ straight team games is old news, not a storyline ("how is Edwards out
    # a storyline, he's been out forever"). This automatic list is only a fallback; the real Storylines are
    # written by hand from the notes (pipeline/story_tpl.txt).
    gl = load_json(os.path.join(D, "gamelogs.json"), {})
    tdates = {}
    for rows in gl.values():
        for r in rows:
            tdates.setdefault(r[1], set()).add(r[0])

    def missed(name, team):
        last = max((r[0] for r in gl.get(norm(name), []) if r[5]), default="")
        return sum(1 for d_ in tdates.get(team, ()) if d_ > last)
    cands = []
    for o in doc.get("out", []):
        k = norm(o["player"])
        if missed(o["player"], o["team"]) >= 3:
            continue
        role = (ours.get(k) or {}).get("role", "").lower()
        if k not in rank and not role.startswith("starter") and "6th" not in role:
            continue
        txt = "He is r" + o["note"][1:] if o["note"].startswith("R") else o["note"]
        if ";" in txt:
            txt = txt.split(";")[0].rstrip(".") + "."
        it = sits.get(k)
        if it and it.get("team") == o["team"]:
            txt += " " + it["text"]
        cands.append((rank.get(k, 400), {"player": o["player"], "team": o["team"], "text": txt, "source": "AUTO-" + day[5:7] + day[8:10]}))
    for p in doc.get("players", []):
        k = norm(p["player"])
        if p.get("q") and (k in rank or p.get("start")):
            o, w = opp.get(p["team"], ("", ""))
            cands.append((rank.get(k, 300) + 5, {"player": p["player"], "team": p["team"],
                          "text": "He is questionable tonight" + ((" " + w + " " + o) if o else "") + ".", "source": "AUTO-" + day[5:7] + day[8:10]}))
    cands.sort(key=lambda x: x[0])
    items = [c[1] for c in cands[:8]]
    if not items:
        return
    qh["storylines"] = {"date": day, "auto": True, "items": items}
    with open(qpath, "w", encoding="utf-8") as fh:
        json.dump(qh, fh, indent=1, ensure_ascii=False)
    spath = os.path.join(D, "sources.json")
    srcs = load_json(spath, [])
    sid = "AUTO-" + day[5:7] + day[8:10]
    if not any(x.get("id") == sid for x in srcs):
        srcs.append({"id": sid, "date": day, "show": "Automatic injury-report summary", "title": "Tonight's ruled-out and questionable players", "url": ""})
        with open(spath, "w", encoding="utf-8") as fh:
            json.dump(srcs, fh, indent=1, ensure_ascii=False)


def last_season_usage():
    """{norm name: 2025-26 USG%} from data/stats/bbref-2025-26-advanced.csv (first row per
    player is his full season, traded players included)."""
    import csv
    out = {}
    try:
        with open(os.path.join(D, "stats", "bbref-2025-26-advanced.csv"), encoding="utf-8") as fh:
            for row in csv.DictReader(fh):
                k = norm(row.get("Player") or "")
                if k and k not in out and row.get("USG%"):
                    try:
                        out[k] = float(row["USG%"])
                    except ValueError:
                        pass
    except OSError:
        pass
    return out


def season_usage(day):
    """{norm name: season Usg%} from data/proj_history/box/*.json before DAY."""
    bd = os.path.join(D, "proj_history", "box")
    acc = {}
    try:
        files = sorted(x for x in os.listdir(bd) if x.endswith(".json") and x[:10] < day)
    except OSError:
        return {}
    for fn in files:
        tm = {}
        rows = load_json(os.path.join(bd, fn), [])
        for b in rows:
            if (b.get("min") or 0) > 0:
                t = tm.setdefault((b.get("date"), b.get("team")), [0.0, 0.0])
                t[0] += (b.get("fga") or 0) + 0.44 * (b.get("fta") or 0) + (b.get("to") or 0)
                t[1] += b["min"]
        for b in rows:
            t = tm.get((b.get("date"), b.get("team")))
            if not t or not (b.get("min") or 0) > 0 or t[0] <= 0:
                continue
            a = acc.setdefault(norm(b["player"]), [0.0, 0.0, 0.0])
            a[0] += ((b.get("fga") or 0) + 0.44 * (b.get("fta") or 0) + (b.get("to") or 0)) * (t[1] / 5.0)
            a[1] += b["min"] * t[0]
    return {k: round(100.0 * a[0] / a[1], 1) for k, a in acc.items() if a[1] > 0}


def inout_adjust(rows, out_list, day):
    """IN/OUT SYSTEM (12/25 rebuild). Last step on minutes, after every other adjustment.
    Each player's minutes move 25% toward a fair number: his own last 5 games WITH tonight's
    fresh outs (a rotation player, 15+ min, out 2 games or fewer), plus what he really gained
    without them: his own games without them (shrunk by his game count) or, with fewer than 3
    such games, his share of court time with them off the floor (play-by-play, garbage time
    removed). Long-term outs are already in everyone's last 5. The fair number uses only recent
    games where tonight's top 5 all played. Final = 60% ours + 30% fair + 10% baseline. Team
    minutes stay the same; DK points follow the minutes at the same rate. Tested on every
    lock-time projection this season (fit on Oct-Nov, checked on Dec): Dec DK miss 7.66 -> 7.57,
    minutes 5.17 -> 5.03. Rate changes from on/off did not help."""
    bdir = os.path.join(HIST, "box")
    box = {}
    for fn in sorted(os.listdir(bdir)) if os.path.isdir(bdir) else []:
        if fn[:10] < day:
            for x in load_json(os.path.join(bdir, fn), []):
                if x["min"] > 0:
                    box.setdefault(x["team"], {}).setdefault(x["date"], {})[norm(x["player"])] = x
    gdir = os.path.join(D, "games")
    tl = {}
    for fn in sorted(os.listdir(gdir)) if os.path.isdir(gdir) else []:
        if not (fn.startswith("20") and fn.endswith(".json")) or fn[:10] >= day:
            continue
        for g in load_json(os.path.join(gdir, fn), []):
            gb = [tuple(x) for x in g.get("garbage", [])]
            for side in (g["away"], g["home"]):
                ps = {norm(p["player"]): [(s[0], s[1]) for s in p["stints"]] for p in g["players"] if p["team"] == side}
                if ps:
                    tl[(side, fn[:10])] = (ps, gb)

    def cut(iv, gb):
        out = []
        for a, b in iv:
            cur = [(a, b)]
            for g0, g1 in gb:
                nx = []
                for x0, x1 in cur:
                    if x1 <= g0 or x0 >= g1:
                        nx.append((x0, x1))
                    else:
                        if x0 < g0:
                            nx.append((x0, g0))
                        if x1 > g1:
                            nx.append((g1, x1))
                cur = nx
            out += cur
        return out

    def ovl(A, B):
        return sum(max(0, min(a1, b1) - max(a0, b0)) for a0, a1 in A for b0, b1 in B)

    by_team = {}
    for r in rows:
        if r["min"] > 0 and not r.get("fixed"):
            by_team.setdefault(r["team"], []).append(r)
    for team, tr in by_team.items():
        dd = box.get(team, {})
        order = sorted(dd)
        if len(order) < 6:
            continue
        outs = []
        for o in out_list:
            if o["team"] != team:
                continue
            k = norm(o["player"])
            g = [dd[d][k] for d in order if k in dd[d]][-5:]
            if len(g) < 3 or sum(x["min"] for x in g) / len(g) < 15:
                continue
            streak = 0
            for d in reversed(order):
                if k in dd[d]:
                    break
                streak += 1
            if streak <= 2:
                outs.append(k)
        firsts = [min([d for d in order if o in dd[d]] or ["9999"]) for o in outs]
        wo_d = [d for d in order if outs and all(o not in dd[d] for o in outs) and d > max(firsts)]
        wo_set = set(wo_d)
        share_tot = None
        if outs:
            on_t = off_t = 0.0
            for d in order[-25:]:
                z = tl.get((team, d))
                if not z:
                    continue
                ps, gb = z
                Ost = sorted(s for o in outs if o in ps for s in cut(ps[o], gb))
                u = []
                for a, b in Ost:
                    if u and a <= u[-1][1]:
                        u[-1] = (u[-1][0], max(u[-1][1], b))
                    else:
                        u.append((a, b))
                game = cut([(0, 2880)], gb)
                on = ovl(game, u)
                on_t += on
                off_t += sum(b - a for a, b in game) - on
            share_tot = (on_t, off_t)
        # Tonight's core: the 5 players we have for the most minutes. A player's fair minutes come
        # from recent games where all of them played (and tonight's fresh outs too), so minutes he
        # picked up while a returning starter sat do not count (12/25: Boston's bench carried
        # minutes from games Tatum, White and Pritchard missed, and the 240 cut took them out of
        # the starters).
        core = [norm(r["player"]) for r in sorted(tr, key=lambda r: -r["min"])[:5]]
        new = []
        for r in tr:
            k = norm(r["player"])
            g = [d for d in order if k in dd[d]]
            if not g:
                new.append(r["min"])
                continue
            full = [d for d in g if all(c in dd[d] for c in core if c != k)]
            if outs:
                w5 = [d for d in full if all(o in dd[d] for o in outs)][-5:] or \
                     [d for d in g if all(o in dd[d] for o in outs)][-5:] or g[-5:]
                base = sum(dd[d][k]["min"] for d in w5) / len(w5)
                wo = [d for d in g if d in wo_set]
                delta = 0.0
                if len(wo) >= 3:
                    delta = (sum(dd[d][k]["min"] for d in wo) / len(wo) - base) * len(wo) / (len(wo) + 6.0)
                elif share_tot and share_tot[0] > 0 and share_tot[1] > 0:
                    on_s = off_s = 0.0
                    for d in order[-25:]:
                        z = tl.get((team, d))
                        if not z or k not in z[0]:
                            continue
                        ps, gb = z
                        u = []
                        for a, b in sorted(s for o in outs if o in ps for s in cut(ps[o], gb)):
                            if u and a <= u[-1][1]:
                                u[-1] = (u[-1][0], max(u[-1][1], b))
                            else:
                                u.append((a, b))
                        mine = cut(ps[k], gb)
                        on = ovl(mine, u)
                        on_s += on
                        off_s += sum(b - a for a, b in mine) - on
                    off_min = off_s / 60.0
                    delta = (off_s / share_tot[1] - on_s / share_tot[0]) * 48 * off_min / (off_min + 300.0)
            else:
                g5 = full[-5:] or g[-5:]
                base = sum(dd[d][k]["min"] for d in g5) / len(g5)
                delta = 0.0
            # 60% our number, 30% the fair number, 10% the baseline (our cuts ran past the
            # baseline: top-5 players cut 2+ min played 28.9 a game, ours 27.2, baseline 31.0).
            new.append(max(0.0, min(48.0, 0.6 * r["min"] + 0.3 * (base + delta) + 0.1 * (r.get("base") or r["min"]))))
        tot_old = sum(r["min"] for r in tr)
        tot_new = sum(new)
        if tot_new <= 0:
            continue
        for r, x in zip(tr, new):
            x = x * tot_old / tot_new
            f = x / r["min"]
            for st in STATS + ("dk", "fga", "fta"):
                if st in r:
                    r[st] = r[st] * f
            r["min"] = x


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date")
    ap.add_argument("--sl")
    ap.add_argument("--dff")
    args = ap.parse_args()
    et = datetime.now(ET)
    day = args.date or et.strftime("%Y-%m-%d")

    try:
        sl = parse_sl(open(args.sl).read() if args.sl else get(SL_URL))
    except SystemExit:
        if datetime.now(ET).hour >= 19:
            print("No baseline table after 7 PM ET (games under way); keeping the current file.")
            return
        raise
    dff = []
    if not args.dff:
        try:
            dff = dff_all(day)
        except Exception as e:
            print("DFF slate data unavailable (%s); using the projections page" % e)
    if not dff:
        dff = parse_dff(open(args.dff).read() if args.dff else get(DFF_URL))
    dff = [r for r in dff if r["date"] in ("", day)]
    if not dff:
        print("Salary/Vegas page not posted for", day, "yet; keeping the current file.")
        return
    # 12/23: the outside lists sometimes spell a player differently from our database and the box
    # scores ("Cameron Thomas" for Cam Thomas, "EJ Harkless" for Elijah Harkless), which cut him off
    # from his own games, notes and Why. Rename such a player to our database name when exactly one
    # teammate in the database has the same last name and first initial and that name is not
    # already used on the same list.
    _db = load_json(os.path.join(D, "players.json"), [])
    _dbk = {norm(p["player"]) for p in _db}
    _byt = {}
    for p in _db:
        if p.get("team"):
            k_ = norm(p["player"])
            _byt.setdefault((fix_team(p["team"]), k_.split(" ")[-1], k_[:1]), []).append(p["player"])
    renamed = []
    for lst in (sl, dff):
        used = {norm(x["player"]) for x in lst}
        for x in lst:
            k_ = norm(x["player"])
            if k_ in _dbk or not x.get("team"):
                continue
            c = _byt.get((fix_team(x["team"]), k_.split(" ")[-1], k_[:1]), [])
            if len(c) == 1 and norm(c[0]) not in used:
                renamed.append("%s -> %s" % (x["player"], c[0]))
                x["player"] = c[0]
    if renamed:
        print("renamed to our database names:", ", ".join(sorted(set(renamed))))
    games = espn_games(day)
    dks = dk_salaries(day)
    # 12/4: the baseline table often posts after 6 AM ET while salaries, Vegas lines and the
    # DK slate are already up. Instead of leaving yesterday's slate on the site, build an early
    # projection for every player from his last 3 box scores; the next hourly run replaces it
    # once the baseline posts.
    early = False
    if not sl:
        print("Baseline projections are not posted for", day, "yet; building early projections from box scores.")
        early = True
    if not dff:
        raise SystemExit("missing data: dff %d rows" % len(dff))

    dmap = {(norm(r["player"]), r["team"]): r for r in dff}
    dname = {}
    for r in dff:
        dname.setdefault(norm(r["player"]), r)
    slate = set(games) or {r["team"] for r in dff}
    today_pairs = {(g["opp"], t) for t, g in games.items() if g["home"]}
    if today_pairs:
        fresh = [x for x in sl if x["game"] and (fix_team(x["game"].partition("@")[0]), fix_team(x["game"].partition("@")[2])) in today_pairs]
        if not fresh:
            print("Baseline projections are not posted for", day, "yet; building early projections from box scores.")
            early = True
    if early:
        sl = []
    if dff and not any(r["date"] == day for r in dff):
        print("Salary/Vegas page not posted for", day, "yet; keeping the current file.")
        return

    adjust = [a for a in load_json(os.path.join(D, "proj_adjust.json"), []) if a.get("until", "9999") >= day and a.get("from", "0000") <= day]
    amap = {norm(a["player"]): a for a in adjust}
    recent = load_json(os.path.join(HIST, "results.json"), {})
    # ESPN box-score position (G/F/C) and each player's minutes high over his last 10 games.
    bpos, pmax = {}, {}
    try:
        bfiles = sorted(x for x in os.listdir(os.path.join(HIST, "box")) if x[:10] < day)
    except Exception:
        bfiles = []
    lastplay = {}
    for fn in bfiles:
        for x in load_json(os.path.join(HIST, "box", fn), []):
            if x.get("pos"):
                bpos[norm(x["player"])] = x["pos"]
            if x.get("min", 0) > 0:
                lastplay[norm(x["player"])] = fn[:10]
    # 12/29: a hand-set "out" stops counting once the player has played since it was set
    # (Embiid's 12/24 "out until 12/29" kept him out after he played 12/27).
    for k, a in list(amap.items()):
        if a.get("out") and lastplay.get(k, "") >= a.get("from", "9999"):
            del amap[k]
    for k, gs in recent.items():
        g = sorted([x for x in gs if x.get("date", "") < day and x.get("min", 0) > 0], key=lambda x: x["date"])[-10:]
        if len(g) >= 5:
            pmax[k] = max(x["min"] for x in g)
    ours = {norm(p["player"]): p for p in load_json(os.path.join(D, "players.json"), [])}
    # The NBA's official injury report (scripts/official_injuries.py) beats every other source.
    offr = load_json(os.path.join(D, "injury_report.json"), {})
    official = {norm(p["player"]): p for p in offr.get("players", [])} if offr.get("date") == day else {}
    # 12/7: the official report sometimes misspells a name ("Bennedict Mathurin"). A report name that
    # matches nobody maps to the one player on the same team with the same last name.
    known, aliased = {}, set()
    for x in list(dff) + list(sl):
        known.setdefault(norm(x["player"]), fix_team(x.get("team") or ""))
    for k, op in list(official.items()):
        if k in known or k in ours:
            continue  # 12/12: a real player of ours (Spencer Jones) must not be mapped onto a teammate (Tyus Jones)
        t = fix_team(op.get("team") or "")
        c = [n2 for n2, t2 in known.items() if t2 == t and n2.split()[-1:] == k.split()[-1:]]
        if len(c) == 1:
            official[c[0]] = op
            aliased.add(k)

    def status_note(name):
        o = official.get(norm(name))
        if o and o["status"] in ("Out", "Doubtful"):
            why = o.get("reason", "")
            # 12/23: never print a personal reason (players' personal lives stay off the site).
            if "personal" in why.lower():
                why = ""
            return ("Ruled out tonight" if o["status"] == "Out" else "Doubtful tonight") + (" (" + why.lower() + ")." if why and why != "Not With Team" else ".")
        p = ours.get(norm(name))
        st = (p or {}).get("status", "")
        if st.lower().startswith("out"):
            r_ = st[3:].strip(" ();.")
            if "personal" in r_.lower():
                r_ = ""
            return "Ruled out tonight (" + r_ + ")." if r_ else "Ruled out tonight."
        if st.lower().startswith("not on today"):
            return "Listed out. His team has not filed today's injury report yet."
        if st and st.lower() != "healthy":
            return "Listed out. " + st.rstrip(".") + "."
        return "Ruled out tonight."

    # The SportsLine baseline leaves out some rotation players (11/9: Steinbach, Hezonja, Salaun,
    # Carrington and others with DK salaries and real minutes). Any player on tonight's DK/DFF list
    # who is missing from it and played 10+ minutes in one of his last 3 games (last game within
    # 10 days, or older when today's official report lists him as returning) is added with his own
    # averages from those 3 box scores. The usual minutes steps
    # (injuries, splits, 240-minute total) then apply to him like everyone else.
    have = {(norm(x["player"]), x["team"]) for x in sl if x["min"] > 0}
    have_last = {(norm(x["player"]).split(" ")[-1], x["team"]) for x in sl if x["min"] > 0}
    gfor = {}
    for t, gi in games.items():
        gfor[t] = (gi["opp"] + "@" + t) if gi["home"] else (t + "@" + gi["opp"])
    bdir = os.path.join(HIST, "box")
    cut10 = str(datetime.strptime(day, "%Y-%m-%d").date() - timedelta(days=10))
    bx = {}
    for fn in sorted(os.listdir(bdir)) if os.path.isdir(bdir) else []:
        if fn[:10] >= str(datetime.strptime(day, "%Y-%m-%d").date() - timedelta(days=60)) and fn[:10] < day:
            for x in load_json(os.path.join(bdir, fn), []):
                bx.setdefault((norm(x["player"]), x["team"]), []).append(x)
    # 12/24: how many of his team's most recent games in a row a player missed. A DFF "out" tag
    # while his team has not filed today's report is left over from his last game; on its own it
    # rules him out only when he missed 2+ straight (LeBron James sat 12/23 to rest for Christmas
    # and was shown out for 12/25 on that one stale tag).
    _tdates = {}
    for (nk_, tm_), gl_ in bx.items():
        for x in gl_:
            _tdates.setdefault(tm_, set()).add(x["date"])

    def miss_streak(k_, team):
        n_ = 0
        for dt in sorted(_tdates.get(team, ()), reverse=True):
            if any(x["date"] == dt and x["min"] > 0 for x in bx.get((k_, team), [])):
                break
            n_ += 1
        return n_
    _pend = set(offr.get("pending", [])) if offr.get("date") == day else set(slate)
    added = []
    for d in dff:
        k = norm(d["player"])
        if d["team"] not in slate or (k, d["team"]) in have or d["team"] not in gfor:
            continue
        if (k.split(" ")[-1], d["team"]) in have_last:
            continue  # same last name on the same team: the name matcher below pairs them
        oo = official.get(k)
        # 12/24: "in": true in proj_adjust.json clears a leftover out tag for a player reported
        # available before his team files (Alex Caruso, off the Thunder report for Christmas).
        _back = bool((amap.get(k) or {}).get("in"))
        if (oo and oo["status"] in ("Out", "Doubtful")) or (d["inj"] == "O" and not _back and not oo and not (official and not oo)
                and not (not oo and d["team"] in _pend and miss_streak(k, d["team"]) < 2)):
            continue  # ruled out: the baseline already left his minutes to his teammates
        g = sorted([x for x in bx.get((k, d["team"]), []) if x["min"] > 0], key=lambda x: x["date"])[-3:]
        if not g or max(x["min"] for x in g) < 10:
            continue
        back = g[-1]["date"] < cut10
        # A player whose last game is older than 10 days is added only when today's official
        # report lists him as returning (questionable, probable or available). 11/20: Trey Murphy III
        # was available after missing 11/8-11/19 and had a salary but no projection.
        if back and not (oo and oo["status"] in ("Questionable", "Probable", "Available")):
            continue
        n = float(len(g))
        sl.append({"player": d["player"], "pos": d["pos"], "team": d["team"], "game": gfor[d["team"]],
                   "dk": sum(x["dk"] for x in g) / n, "pts": sum(x.get("pts", 0) for x in g) / n,
                   "min": sum(x["min"] for x in g) / n, "ast": sum(x.get("ast", 0) for x in g) / n,
                   "reb": sum(x.get("reb", 0) for x in g) / n, "blk": sum(x.get("blk", 0) for x in g) / n,
                   "stl": sum(x.get("stl", 0) for x in g) / n, "to": sum(x.get("to", 0) for x in g) / n,
                   # 12/12: shot attempts too, so early (box-score) projections get a Usg% like the rest.
                   "fga": sum(x.get("fga") or 0 for x in g) / n, "fta": sum(x.get("fta") or 0 for x in g) / n, "added": len(g), "early": len(g) if early else 0,
                   "back": g[-1]["date"] if back else ""})
        have.add((k, d["team"]))
        added.append(d["player"])
    # 12/23: every player on tonight's DraftKings classic slates goes on the site. The pass above
    # only saw players on the DFF list, so rotation players missing from both outside lists
    # (Castleton, Cam Thomas, Grant Nelson, Ayton) never showed. Here every DK player not yet in
    # the pool is either ruled out (official report, our notes, or his listed status while his team
    # has not filed) or projected from our own box scores: per-minute rates from his last 10 games
    # played, minutes from his team's last 5 games with DNPs counted as 0. A player with no minutes
    # in those games is still published, at 0, so every DK player can be found.
    pend_t = set(offr.get("pending", [])) if offr.get("date") == day else set(slate)
    tdates_all = {}
    for (nk_, tm_), gl_ in bx.items():
        for x in gl_:
            tdates_all.setdefault(tm_, set()).add(x["date"])
    dk_outs = []
    sat_n = {}
    # 12/27: a team with no outside baseline rows at all (before the morning lists post) has no
    # "bench" to fill in: every player came from our box scores, starters too. The half share
    # below is for real bench players missing from the lists; with no lists, each player gets his
    # full minutes over his team's last 5 games (DNPs as 0) and the 240 step evens the team out
    # (12/27 3 AM: Giannis 14.1, Towns 16.2, Brunson 15.7 min).
    base_teams = {s_["team"] for s_ in sl if not s_.get("dkonly")}
    for (k, team), v in dks.items():
        if team not in slate or team not in gfor or (k, team) in have:
            continue
        # Same team, same last name and same first initial is the same player under another
        # spelling (Alex/Alexandre Sarr); a different first initial is a different player
        # (12/23: Cam Thomas was skipped because of a Utah teammate named Thomas).
        if any(t2 == team and n2.split(" ")[-1] == k.split(" ")[-1] and n2[:1] == k[:1] for n2, t2 in have):
            continue
        g_all = sorted(bx.get((k, team), []), key=lambda x: x["date"])
        d = dmap.get((k, team))
        p0 = ours.get(k) or {}
        name = p0.get("player") or (g_all[-1]["player"] if g_all else None) or (d or {}).get("player") or " ".join(w.capitalize() for w in k.split())
        oo = official.get(k)
        a = amap.get(k)
        st = (p0.get("status") or "").lower()
        if oo and oo["status"] in ("Out", "Doubtful"):
            dk_outs.append((name, team))
            continue
        if a and a.get("out") and (not a.get("team") or a["team"] == team):
            dk_outs.append((name, team))
            continue
        if not oo and team in pend_t and ((d and d["inj"] == "O") or st.startswith("out")) and miss_streak(k, team) >= 2 and not (a and (a.get("rates") or a.get("in"))):
            dk_outs.append((name, team))
            continue
        played = [x for x in g_all if x["min"] > 0][-10:]
        td = sorted(tdates_all.get(team, ()))[-5:]
        # 1/2: a player just traded (Anthony Davis to Golden State) has no games with his new team,
        # which read as 0 minutes. Use his own recent games with his old team instead.
        traded = False
        if not played:
            _oth = sorted([x for (kk, tt), gs in bx.items() if kk == k and tt != team for x in gs], key=lambda x: x["date"])
            _opl = [x for x in _oth if x["min"] > 0][-10:]
            if _opl and _opl[-1]["date"] >= (sorted(tdates_all.get(team, ()) or [""])[-5:] or [""])[0]:
                played = _opl
                traded = True
        # 12/24: a player making his season debut (no games this season) can be projected from
        # data/proj_adjust.json: "min" for tonight and "rates", his last full season per game
        # ("mpg" plus pts/reb/ast/stl/blk/to/tpm), with the source in "rates_src".
        if not played and a and a.get("rates") and a.get("min") and (not a.get("team") or a["team"] == team):
            R = a["rates"]
            pm = 1.0 / float(R["mpg"])
            dk1 = (R["pts"] + 0.5 * R["tpm"] + 1.25 * R["reb"] + 1.5 * R["ast"] + 2 * R["stl"] + 2 * R["blk"] - 0.5 * R["to"]) * pm
            mins = float(a["min"])
            sl.append({"player": name, "pos": v[1], "team": team, "game": gfor[team],
                       "dk": dk1 * mins, "pts": R["pts"] * pm * mins, "min": mins, "ast": R["ast"] * pm * mins,
                       "reb": R["reb"] * pm * mins, "blk": R["blk"] * pm * mins, "stl": R["stl"] * pm * mins,
                       "to": R["to"] * pm * mins, "fga": R.get("fga", 0) * pm * mins, "fta": R.get("fta", 0) * pm * mins,
                       "added": 0, "early": 0, "back": "", "dkonly": True, "dkmin": mins, "debut": a.get("note", "")})
            have.add((k, team))
            added.append(name)
            continue
        if not played and not any(x.get("min", 0) > 0 for x in recent.get(k, [])):
            dk_outs.append((name, team))
            sat_n[(name, team)] = 0
            continue
        # A rotation player (15+ minutes a game when he plays) who missed his team's last 2+ games
        # while his team has not filed today's report is out (12/23: Kyrie Irving, P.J. Washington).
        missed = [dt for dt in td if not any(x["date"] == dt and x["min"] > 0 for x in g_all)]
        streak = 0
        for dt in reversed(td):
            if dt in missed:
                streak += 1
            else:
                break
        if not oo and team in pend_t and played and sum(x["min"] for x in played) / len(played) >= 15 and streak >= 2:
            dk_outs.append((name, team))
            sat_n[(name, team)] = streak
            continue
        # Half his minutes over his team's last 5 games (DNPs as 0): tested on 526 real games of
        # DK players missing from both outside lists (12/10-12/22), half cut the average minutes
        # miss from 2.8 to 2.45 (from 8.5 to 6.0 for those averaging 8+); the full average ran high.
        share = BENCH_SHARE if team in base_teams else 1.0
        mins = share * sum(x["min"] for x in g_all if x["date"] in td and x["min"] > 0) / 5.0 if td else 0.0
        if traded:
            mins = sum(x["min"] for x in played[-5:]) / len(played[-5:])
        if not played:
            mins = 0.0
        tm = sum(x["min"] for x in played) or 1.0
        rate = lambda s_: sum(x.get(s_) or 0 for x in played) / tm
        sl.append({"player": name, "pos": v[1], "team": team, "game": gfor[team],
                   "dk": rate("dk") * mins, "pts": rate("pts") * mins, "min": mins, "ast": rate("ast") * mins,
                   "reb": rate("reb") * mins, "blk": rate("blk") * mins, "stl": rate("stl") * mins,
                   "to": rate("to") * mins, "fga": rate("fga") * mins, "fta": rate("fta") * mins,
                   "added": len(played), "early": 0, "back": "", "dkonly": True, "dkmin": mins})
        have.add((k, team))
        added.append(name)
    if added:
        print("added from box scores (missing from baseline):", ", ".join(added))

    rows = []
    for s in sl:
        if s["team"] not in slate or (s["min"] <= 0 and not s.get("dkonly")):
            continue
        if today_pairs and s["game"]:
            ga, _, gh = s["game"].partition("@")
            if (fix_team(ga), fix_team(gh)) not in today_pairs:
                continue  # baseline row from another day
        k = norm(s["player"])
        d = dmap.get((k, s["team"])) or dname.get(k)
        if not d:
            # Same team and same last name (Alex/Alexandre Sarr, Benedict/Bennedict Mathurin).
            last = k.split(" ")[-1]
            c = [x for x in dff if x["team"] == s["team"] and norm(x["player"]).split(" ")[-1] == last]
            if len(c) != 1:
                first = k.split(" ")[0][:3]
                c = [x for x in dff if x["team"] == s["team"] and norm(x["player"]).startswith(first) and
                     norm(x["player"]).split(" ")[-1][:4] == last[:4]]
            d = c[0] if len(c) == 1 else None
        r = dict(s)
        r["base"] = s["min"]
        if s.get("dkonly"):
            # Kept out of every team-minutes step (outs, splits, centers, 240 total) so the
            # regulars' minutes are exactly what they would be without him; his own box-score
            # minutes are put back right before the stat line is scaled.
            r["min"] = 0.0
        # 12/7: no status line for early projections (it read the same on every player).
        r["why"] = ["Projected from his last %d games." % s["added"]] if s.get("added") and not s.get("early") else []
        if s.get("debut"):
            r["why"] = [s["debut"]]
        elif s.get("dkonly"):
            r["why"] = (["Projected from our box scores: his rate over his last %s played and his recent bench minutes." % ("game" if s["added"] == 1 else "%d games" % s["added"])]
                        if s["team"] in base_teams else
                        ["Projected from our box scores until today's outside numbers post: his last %s and his team's last 5 games." % ("game" if s["added"] == 1 else "%d games" % s["added"])]) if s["min"] > 0 else []
        if s.get("back"):
            r["why"].append("Returning from injury; he last played on %d/%d, so his minutes may be limited." % (int(s["back"][5:7]), int(s["back"][8:10])))
        dk = dks.get((k, s["team"]))
        if not dk:
            last = k.split(" ")[-1]
            c = [v for (nm, tm_), v in dks.items() if tm_ == s["team"] and nm.split(" ")[-1] == last]
            dk = c[0] if len(c) == 1 else None
        r["salary"] = dk[0] if dk else (d["salary"] if d else None)
        r["dkpos"] = dk[1] if dk else (d["pos"] if d else s["pos"])
        r["dkid"] = dk[2] if dk else ""
        r["slate"] = dk[3] if dk else ""
        r["start"] = bool(d and d["start"])
        r["inj"] = d["inj"] if d else ""
        o = official.get(k)
        if o:
            if o["status"] in ("Out", "Doubtful"):
                r["inj"] = "O"
            elif o["status"] == "Questionable":
                r["inj"] = "Q"
            elif r["inj"] in ("O", "Q") and o["status"] in ("Probable", "Available"):
                r["inj"] = ""
        elif offr.get("date") == day and s["team"] in slate and s["team"] not in offr.get("pending", []) and r["inj"] in ("O", "Q"):
            # The team has filed its official report and he is not on it, so he is available.
            r["inj"] = ""
        r["spread"] = d["spread"] if d else None
        r["ou"] = d["ou"] if d else None
        eg = games.get(s["team"]) or {}
        if r["ou"] is None and eg.get("ou") is not None:
            r["ou"] = eg["ou"]
        if r["spread"] is None and eg.get("line") is not None:
            r["spread"] = -eg["line"] if eg.get("fav") == s["team"] else eg["line"]
        rows.append(r)

    by_team = {}
    for r in rows:
        by_team.setdefault(r["team"], []).append(r)

    out_list = []
    # DFF keeps a player's "out" tag from his last game until news comes in. When his team
    # has not filed today's official injury report yet, that tag is not today's news: treat
    # him as questionable until the report says otherwise.
    # When his team HAS filed today's report and he is not on it, he is available: the DFF
    # tag is left over from his last game (Doncic on 11/9 sat Sunday, was not on Monday's report).
    today_rep = offr.get("date") == day
    # 12/24: before any of today's report is filed, every team counts as not filed yet (the
    # tags are all left over from last night).
    pending = set(offr.get("pending", [])) if today_rep else set(slate)

    def stale_out(team, name):
        return norm(name) not in official and not (amap.get(norm(name)) or {}).get("out")
    # Each team's most recent game date in the box scores, to tell whether an "out" player
    # also sat his team's last game. 12/2: LaMelo Ball had missed three straight, Minnesota
    # had not filed yet, and he was projected for 27 minutes while his team listed him out.
    last_team_game = {}
    for (nk_, tm_), gl_ in bx.items():
        for x in gl_:
            if x["date"] > last_team_game.get(tm_, ""):
                last_team_game[tm_] = x["date"]

    def sat_last(team, name):
        lg = last_team_game.get(team)
        if not lg:
            return False
        return not any(x["date"] == lg and x["min"] > 0 for x in bx.get((norm(name), team), []))
    for r in rows:
        # 12/25: the official report wins over a leftover DFF "out" tag (Jordan Clarkson was listed
        # questionable but kept out on the old tag).
        _op = official.get(norm(r["player"]))
        if r["inj"] == "O" and _op and _op.get("status") in ("Questionable", "Probable", "Available"):
            r["inj"] = "Q" if _op["status"] == "Questionable" else ""
            continue
        if (r.get("debut") is not None or (amap.get(norm(r["player"])) or {}).get("in")) and r["inj"] == "O" and stale_out(r["team"], r["player"]):
            r["inj"] = "Q"  # season debut set in proj_adjust.json; the old tag is from his injury
            continue
        if r["inj"] == "O" and stale_out(r["team"], r["player"]):
            if r["team"] in pending and miss_streak(norm(r["player"]), r["team"]) >= 2:
                r["why"].append("Has missed his team's last %d games, and his team has not filed today's injury report yet, so he stays out until it does." % miss_streak(norm(r["player"]), r["team"]))
            elif r["team"] in pending:
                r["inj"] = "Q"
                r["why"].append("Sat his team's last game, and his team has not filed today's injury report yet, so treat him as questionable.")
            else:
                r["inj"] = ""
                r["why"].append("Listed out for his last game, but he is not on today's official injury report.")
    def gfc(r):
        # G/F/C from the box scores, else from the DK position
        b = bpos.get(norm(r["player"]))
        if b in ("G", "F", "C"):
            return b
        dp = (r.get("dkpos") or r.get("pos") or "").split("/")[0]
        return {"PG": "G", "SG": "G", "G": "G", "SF": "F", "PF": "F", "F": "F", "C": "C"}.get(dp, "")

    # 1) Live outs and our notes.
    for r in rows:
        r["m0"] = r["min"]
    for team, tr in by_team.items():
        for r in tr:
            a = amap.get(norm(r["player"]))
            if a and a.get("team") and a["team"] != team:
                a = None  # 12/17: an adjustment with a team applies only to that team (traded players)
            if r["inj"] == "O" or (a and a.get("out")):
                freed = r["min"]
                r["min"] = 0.0
                out_list.append({"player": r["player"], "team": team, "note": (a or {}).get("note") or status_note(r["player"]), "freed": freed > 0})
                if freed > 0:
                    spread_out_minutes(tr, freed, {r["player"]}, gfc(r), gfc)
        for r in tr:
            a = amap.get(norm(r["player"]))
            if r["min"] > 0 and a and a.get("min"):
                target = float(a["min"])
                diff = r["min"] - target
                r["min"] = target
                r["fixed"] = True
                r["why"].append(a.get("note", "Adjusted from our notes."))
                if diff > 0:
                    spread_minutes(tr, diff, {r["player"]})
    # Players DFF lists as out who were not in the baseline at all.
    seen = {norm(o["player"]) for o in out_list}
    for d in dff:
        if d["inj"] == "O" and d["team"] in slate and norm(d["player"]) not in seen and not stale_out(d["team"], d["player"]) \
                and (official.get(norm(d["player"])) or {}).get("status") not in ("Questionable", "Probable", "Available"):
            out_list.append({"player": d["player"], "team": d["team"], "note": (amap.get(norm(d["player"])) or {}).get("note") or status_note(d["player"])})
            seen.add(norm(d["player"]))
    # Official-report outs who were not in the baseline at all (skip G League assignments).
    for k2, o in official.items():
        if k2 in aliased:
            continue
        if o["status"] in ("Out", "Doubtful") and o["team"] in slate and k2 not in seen and not o.get("reason", "").startswith("G League"):
            out_list.append({"player": o["player"], "team": o["team"], "note": status_note(o["player"])})
            seen.add(k2)

    for r in rows:
        r["m1"] = r["min"]
    # 2) Recent actual minutes (once games have been played).
    # Teams missing tonight a player who played 10+ minutes in one of their last 3 games: his
    # teammates' recent minutes were earned WITH him, so the blend may raise them but never
    # pull them below the projection that already counts his absence (11/13: Isaiah Stewart was
    # pulled back to 18.8 minutes with both Memphis centers out).
    def team_dates(team, n=3):
        return sorted({x["date"] for gs in recent.values() for x in gs if x.get("team") == team and x.get("date", "") < day})[-n:]
    newly_out = set()
    for o in out_list:
        td = team_dates(o["team"])
        if any(x.get("team") == o["team"] and x.get("date") in td and x["min"] >= 10 for x in recent.get(norm(o["player"]), [])):
            newly_out.add(o["team"])
    for r in rows:
        if r["min"] <= 0 or r.get("fixed"):
            continue
        g = [x for x in recent.get(norm(r["player"]), []) if x.get("team") == r["team"] and x.get("date", "") < day]
        g = sorted(g, key=lambda x: x["date"])[-3:]
        if not g:
            continue
        avg = sum(x["min"] for x in g) / len(g)
        # Weight on his recent minutes, tested on 922 player-games from Oct. 20-28
        # (average miss fell from about 5.0 to about 4.4 minutes). The blend is on the
        # baseline minutes; minutes he picked up from teammates ruled out tonight are kept.
        w = {1: 0.5, 2: 0.7}.get(len(g), 0.65)
        blend = max(0.0, r["m0"] * (1 - w) + avg * w + (r["min"] - r["m0"]))
        r["min"] = max(r["min"], blend) if r["team"] in newly_out else blend
        r["recent"] = round(avg, 1)

    # 2b) What actually happened this season when tonight's outs sat. For each team, find
    # its games where every rotation player ruled out tonight (15+ minutes a game) also
    # missed, and move each teammate toward the minutes he played in those games. One
    # game counts for 25%, two for 40%, three for 50%, more up to 60%.
    split_done = set()
    for team, tr in by_team.items():
        outs = [o for o in out_list if o["team"] == team]
        if not outs:
            continue
        played = {}
        for pk, gs in recent.items():
            for x in gs:
                if x.get("team") == team and x.get("date", "") < day:
                    played.setdefault(x["date"], {})[pk] = x["min"]

        def avgmin(k):
            g = sorted([x for x in recent.get(k, []) if x.get("team") == team and x.get("date", "") < day], key=lambda x: x["date"])[-5:]
            return sum(x["min"] for x in g) / len(g) if g else 0.0
        big = [o for o in outs if avgmin(norm(o["player"])) >= 15]
        if not big:
            continue
        big.sort(key=lambda o: -avgmin(norm(o["player"])))
        without = []
        for k in range(len(big), 0, -1):  # all of them out together, else the biggest ones
            bk = [norm(o["player"]) for o in big[:k]]
            # 12/25: only dates after each of them was on this team (Gobert was pulled toward
            # games from before Hyland and Beringer were Timberwolves).
            firsts = [min([d for d, m in played.items() if m.get(b, 0) > 0] or ["9999"]) for b in bk]
            without = [d for d, m in played.items() if all(m.get(b, 0) <= 0 for b in bk) and d > max(firsts)]
            if without:
                big = big[:k]
                break
        if not without or len(played) - len(without) < 2:
            continue
        w = min(0.6, len(without) / (len(without) + 3.0))
        for r in tr:
            if r["min"] <= 0 or r.get("fixed"):
                continue
            wo = [played[d][norm(r["player"])] for d in without if norm(r["player"]) in played[d]]
            if not wo:
                continue
            target = sum(wo) / len(wo)
            # 12/25: weight by HIS games without them, not the team's (Gobert: 1 game of 18 min
            # got 60% weight because the team had 7 such games; he went 37.9 -> 26.0). Tested on
            # 1,059 past player-games: minutes miss 5.67 -> 5.64.
            w = min(0.6, len(wo) / (len(wo) + 3.0))
            r["min"] = max(0.0, r["min"] * (1 - w) + target * w)
            r["split"] = (round(target, 1), len(wo), [o["player"] for o in big])
        split_done.update(norm(o["player"]) for o in big)

    # 2c) No games without him yet: his minutes go to the teammates who actually sub in for
    # him (ESPN play-by-play, data/subs.json), at any position, in proportion to how often
    # each one does. Tested on 46 real games where a 20-minute player sat (437 teammate
    # games): half his minutes this way cut the average DK miss from 8.54 to 8.36, while
    # spreading them evenly over the rotation made it worse (8.79).
    subs = load_json(os.path.join(D, "subs.json"), {}).get("subs", [])
    for o in out_list:
        team, ok = o["team"], norm(o["player"])
        if ok in split_done:
            continue
        tdates = sorted({x["date"] for gs in recent.values() for x in gs if x.get("team") == team and x.get("date", "") < day})[-3:]
        mine = [x for x in recent.get(ok, []) if x.get("team") == team and x.get("date", "") in tdates and x["min"] > 0]
        if not mine:
            continue  # already out before tonight: his absence is in everyone's recent minutes
        fr = sum(x["min"] for x in mine) / len(mine)
        live = {norm(r["player"]): r for r in by_team.get(team, []) if r["min"] > 0 and not r.get("fixed")}
        cnt = {}
        for sd, st_, pin, pout in subs:
            if st_ == team and sd < day and norm(pout) == ok and norm(pin) in live:
                cnt[norm(pin)] = cnt.get(norm(pin), 0) + 1
        tot = sum(cnt.values())
        if not tot:
            continue
        for k, c in cnt.items():
            r = live[k]
            r["min"] = min(MAX_MIN, r["min"] + 0.5 * fr * c / tot)
            r.setdefault("subin", []).append((o["player"], c, tot))

    # 2d) Center minutes. When centers who played in the team's last 3 games sit tonight,
    # the centers left get the center minutes the team has been playing (average of its last 3
    # games), each up to his own 10-game minutes high. Centers are replaced by centers; the
    # generic steps above spread a big man's minutes over guards and wings.
    for team, tr in by_team.items():
        td = team_dates(team)
        if not td:
            continue
        outk = {norm(o["player"]) for o in out_list if o["team"] == team}
        c_out = [k for k in outk if bpos.get(k) == "C" and any(x.get("team") == team and x.get("date") in td and x["min"] > 0 for x in recent.get(k, []))]
        if not c_out:
            continue
        per = {}
        for k, gs in recent.items():
            if bpos.get(k) != "C":
                continue
            for x in gs:
                if x.get("team") == team and x.get("date") in td:
                    per[x["date"]] = per.get(x["date"], 0.0) + x["min"]
        want = sum(per.values()) / len(td)
        live_c = [r for r in tr if r["min"] > 0 and not r.get("fixed") and (bpos.get(norm(r["player"])) == "C" or (bpos.get(norm(r["player"])) is None and "C" in (r.get("dkpos") or "")))]
        have = sum(r["min"] for r in live_c)
        need = want - have
        if need <= 0.5 or not live_c:
            continue
        before = {r["player"]: r["min"] for r in live_c}
        for _ in range(8):
            pool = [r for r in live_c if r["min"] < pmax.get(norm(r["player"]), 34.0)]
            tot = sum(r["min"] for r in pool)
            if need <= 0.05 or tot <= 0:
                break
            given = 0.0
            for r in pool:
                add = min(need * r["min"] / tot, pmax.get(norm(r["player"]), 34.0) - r["min"])
                r["min"] += add
                given += add
            need -= given
        for r in live_c:
            if r["min"] - before[r["player"]] >= 1:
                r["cmin"] = True
                r["why"].append("More center minutes with %s out: the team has played %.0f center minutes a game lately." % (
                    " and ".join(o["player"] for o in out_list if norm(o["player"]) in c_out), want))

    # 3) Each team plays 240 minutes.
    for team, tr in by_team.items():
        live = [r for r in tr if r["min"] > 0]
        tot = sum(r["min"] for r in live)
        if len(live) < 5:
            continue
        fixed = sum(r["min"] for r in live if r.get("fixed"))
        free = [r for r in live if not r.get("fixed")]
        ftot = sum(r["min"] for r in free)
        if tot < 240:
            # Short of 240: first count the real minutes of rotation players the baseline left
            # out (recent games for this team, not ruled out), so their minutes are not handed
            # to the players we do list. Then hand any gap left without pushing anyone past 36.
            listed = {norm(r["player"]) for r in tr}
            outk = {norm(o["player"]) for o in out_list if o["team"] == team}
            cut = str(datetime.strptime(day, "%Y-%m-%d").date() - timedelta(days=10))
            unlisted = 0.0
            for pk, gs in recent.items():
                if pk in listed or pk in outk or pk in amap:
                    continue
                g = sorted([x for x in gs if x.get("team") == team and x.get("date", "") < day], key=lambda x: x["date"])[-3:]
                if g and g[-1]["date"] >= cut:
                    unlisted += sum(x["min"] for x in g) / len(g)
            gap = 240.0 - tot - unlisted
            if gap > 0:
                spread_minutes(tr, gap, {r["player"] for r in live if r.get("fixed")}, cap=36.0)
            continue
        # Over 240: players the baseline left out (added from box scores) give up minutes first,
        # so a deep-bench player's garbage-time average never cuts the regulars' minutes.
        extra = tot - 240.0
        # A projected starter is never one of them (Mo Bamba, 11/17: started and played 36 with
        # Utah's centers out, but was cut to 8 minutes as an "added" player).
        # 12/24: only when the team also has baseline rows. In early (box-score) mode every player
        # is "added", so this cut zeroed real rotation players (Sam Hauser 0.7 after 13 and 16 minutes,
        # Dadiet, Vanderbilt, Gillespie); then the whole team is scaled down evenly instead.
        cut_first = [r for r in free if r.get("added") and not r.get("start")] if any(not r.get("added") for r in free) else []
        if not cut_first and extra > 0:
            # Early mode: first take back minutes a bench player only got while teammates sat.
            # His 3-game average is cut toward his average over his team's last 5 games (DNPs as
            # 0), in proportion to that gap (Mike Conley's 28 on 12/16 with three starters out).
            gap = {}
            for r in free:
                if r.get("start"):
                    continue
                td_ = sorted(_tdates.get(r["team"], ()))[-5:]
                if not td_:
                    continue
                gl_ = bx.get((norm(r["player"]), r["team"]), [])
                ms_ = [sum(x["min"] for x in gl_ if x["date"] == dt) for dt in td_]
                # A missed game followed by 2+ straight games played was an absence (injury),
                # not a coach's choice, so it is left out (Payton Pritchard missed 12/14-12/16).
                def _absence(i):
                    j = next((jj for jj in range(i + 1, len(ms_)) if ms_[jj] > 0), None)
                    return j is not None and len(ms_) - j >= 2 and all(v > 0 for v in ms_[j:])
                keep = [m for i, m in enumerate(ms_) if m > 0 or not _absence(i)]
                l5 = sum(keep) / float(len(keep)) if keep else 0.0
                if r["min"] > l5:
                    gap[id(r)] = (r, r["min"] - l5)
            gsum = sum(g_ for _, g_ in gap.values())
            if gsum > 0:
                take = min(extra, gsum)
                for r, g_ in gap.values():
                    r["min"] -= take * g_ / gsum
                    if take * g_ / gsum >= 5:
                        r["why"].append("Cut back toward his minutes over his team's last 5 games.")
                extra -= take
        for r in sorted(cut_first, key=lambda r: r["min"]):
            if extra <= 0:
                break
            cut_ = min(r["min"], extra)
            r["min"] -= cut_
            extra -= cut_
        free = [r for r in free if r["min"] > 0]
        ftot = sum(r["min"] for r in free)
        if ftot > 0:
            k = (240.0 - fixed) / ftot
            for r in free:
                r["min"] = min(MAX_MIN, pmax.get(norm(r["player"]), MAX_MIN), r["min"] * k)
                if k < 0.95:
                    r["cut240"] = True  # for a truthful note
    # Nobody is projected past his own minutes high from his last 10 games (Zion at 39.7 on
    # 11/13 when his high was 38). Minutes cut this way go to teammates still under theirs.
    # The cap only takes minutes that a teammate under his own high can absorb. When nobody can
    # (12/2: Quickley and Murray-Boyles out, Shead's bench high of 26 capped him and Toronto
    # added up to 220), the rest stays with the capped players, still under the 36 ceiling.
    for team, tr in by_team.items():
        capped = []
        for r in tr:
            cap_ = pmax.get(norm(r["player"]))
            if cap_ and r["min"] > cap_ and not r.get("fixed"):
                capped.append((r, r["min"] - cap_))
        over = sum(x for _, x in capped)
        if over <= 0.05:
            continue
        pool = [r for r in tr if r["min"] > 0 and not r.get("fixed") and r not in [c for c, _ in capped]
                and r["min"] < pmax.get(norm(r["player"]), MAX_MIN)]
        room = sum(pmax.get(norm(r["player"]), MAX_MIN) - r["min"] for r in pool)
        move = min(over, room)
        if move <= 0.05:
            continue
        for r, x in capped:
            r["min"] -= move * x / over
        tot = sum(r["min"] for r in pool)
        left = move
        for _ in range(8):
            if left <= 0.05 or tot <= 0:
                break
            given = 0.0
            for r in pool:
                add = min(left * r["min"] / tot, pmax.get(norm(r["player"]), MAX_MIN) - r["min"])
                r["min"] += add
                given += add
            left -= given
            pool = [r for r in pool if r["min"] < pmax.get(norm(r["player"]), MAX_MIN) - 0.01]
            tot = sum(r["min"] for r in pool)

    # 12/23: DraftKings players ruled out who were on neither outside list. Added only now, after
    # every minutes step, so a long-term out (Ajay Mitchell) does not move anyone's minutes: his
    # absence is already in his teammates' recent games.
    for nm_, tm_ in dk_outs:
        if norm(nm_) not in seen:
            nt_ = (amap.get(norm(nm_)) or {}).get("note")
            if not nt_ and sat_n.get((nm_, tm_)) == 0:
                nt_ = "Has not played this season."
            elif not nt_ and (nm_, tm_) in sat_n:
                nt_ = "Has missed his team's last %d games, and his team has not filed today's injury report yet." % sat_n[(nm_, tm_)]
            out_list.append({"player": nm_, "team": tm_, "note": nt_ or status_note(nm_)})
            seen.add(norm(nm_))
    # 12/23: put back the box-score minutes of players added from the full DraftKings list, and
    # give the same box-score minutes (team's last 5 games, DNPs as 0) to any added player the
    # 240-minute step cut to 0, so he is still published with a real projection.
    _outk = {(norm(o["player"]), o["team"]) for o in out_list}
    for r in rows:
        if (norm(r["player"]), r["team"]) in _outk:
            continue
        if r.get("dkonly"):
            r["min"] = r["dkmin"]
        elif r.get("added") and r["min"] <= 0 and r.get("dkid"):
            k_ = norm(r["player"])
            g_ = bx.get((k_, r["team"]), [])
            td_ = sorted(tdates_all.get(r["team"], ()))[-5:]
            r["min"] = BENCH_SHARE * sum(x["min"] for x in g_ if x["date"] in td_ and x["min"] > 0) / 5.0 if td_ else 0.0
            r["dkonly"] = True
            r["why"] = ["Projected from our box scores: his recent bench minutes."] if r["min"] > 0 else []
    # 4) Scale the stat line and DK points to the new minutes.
    for r in rows:
        ratio = r["min"] / r["base"] if r["base"] else 0
        for st in STATS + ("dk", "fga", "fta"):
            r[st] = r[st] * ratio
        delta = r["min"] - r["base"]
        if r["min"] > 0 and not r.get("fixed") and abs(delta) >= 2.0:
            outs = [o["player"] for o in out_list if o["team"] == r["team"] and o.get("freed")]
            sp = r.get("split")
            si = r.get("subin")
            if delta > 0 and si and not sp:
                r["why"].append("Takes minutes from " + " and ".join("%s (subbed in for him %d of %d times this season)" % x for x in si[:2]) + ".")
            elif delta > 0 and sp:
                r["why"].append("More minutes with %s out: he played %s minutes a game in the %d game%s without %s this season." % (
                    " and ".join(sp[2][:2]), sp[0], sp[1], "" if sp[1] == 1 else "s", "him" if len(sp[2]) == 1 else "them"))
            elif delta > 0 and outs and r.get("m1", 0) - r.get("m0", 0) >= 2.0:
                r["why"].append("More minutes with " + " and ".join(outs[:2]) + " out.")
            elif r.get("recent") is not None:
                r["why"].append("Moved toward his recent minutes (%s a game)." % r["recent"])

    # 5) Points per minute: blend SportsLine's rate with his own season rate (3+ games before
    # today). SportsLine already bumps the rate when a teammate sits, and those bumps ran hot
    # (11/9: Barrett 1.76 DK a minute vs. 1.12 for his season). The weight w is re-tested on real
    # box scores every run by scripts/rate_fit.py and only changes when it beats the old one.
    w = load_json(os.path.join(D, "rate_model.json"), {}).get("w", 0.0)
    glog = load_json(os.path.join(D, "gamelogs.json"), {})
    for r in rows:
        if r["min"] <= 0:
            continue
        r["slr"] = r["dk"] / r["min"]
        if not w or r.get("added"):
            continue
        prior = [g for g in glog.get(norm(r["player"]), []) if g[0] < day and g[5] > 0]
        if len(prior) < 3:
            continue
        season = sum(g[13] for g in prior) / sum(g[5] for g in prior)
        f = ((1 - w) * r["slr"] + w * season) / r["slr"] if r["slr"] > 0 else 1.0
        for st in STATS + ("dk",):
            r[st] = r[st] * f

    # Minute-tier correction from scripts/calibrate.py (data/calib.json): fit on our own
    # lock-time misses over the last 35 days. Mostly trims players we have at 36+ minutes.
    _cal = load_json(os.path.join(D, "calib.json"), {}).get("mult", {})
    if _cal:
        for r in rows:
            if r["min"] <= 0:
                continue
            c = _cal.get(str(min(int(r["min"] // 4) * 4, 40)), 1.0)
            for st in STATS + ("dk",):
                r[st] = r[st] * c
            r["slr"] = r["dk"] / r["min"]

    # 6) The in/out system (see inout_adjust): last word on minutes, then everything else
    # (Own%, Stars, the optimizer, lineups, who benefits, write-ups) reads these numbers.
    inout_adjust(rows, out_list, day)
    # 12/27: nobody projected for 30+ minutes goes past his last-5-game average plus 2 (LaMelo Ball
    # 41.5 and Ayo Dosunmu 41.0 after averaging 34-35: subbing in for an out backup read as extra
    # minutes). Tested on 2,033 lock-time projections of 30+ min: minutes miss 4.04 -> 3.89.
    for r in rows:
        if r["min"] < 30 or r.get("fixed"):
            continue
        g5 = [x["min"] for x in sorted(bx.get((norm(r["player"]), r["team"]), []), key=lambda x: x["date"]) if x["min"] > 0][-5:]
        if len(g5) < 5:
            continue
        cap = sum(g5) / 5.0 + 2.0
        if r["min"] > cap:
            f = cap / r["min"]
            for st in STATS + ("dk", "fga", "fta"):
                if st in r:
                    r[st] = r[st] * f
            r["min"] = cap
            r["why"] = [w for w in r.get("why", []) if not w.startswith("More minutes with") and not w.startswith("Moved toward")] + \
                ["Kept near his last 5 games: %.1f min a game." % (sum(g5) / 5.0)]
    # 1/1: every team plays 240 minutes, after every other minutes step. The caps above (own
    # 10-game high, last-5 average + 2, the in/out step) can leave a short-handed team well short
    # (Dallas at 162 with Flagg, Gafford, Martin, Irving, Washington and Lively out), so those
    # minutes vanished. The missing minutes go to the players still available, weighted by their
    # room under 36, so most go to the bench: starters can barely play more.
    _outk2 = {(norm(o["player"]), o["team"]) for o in out_list}
    _teams = {}
    for r in rows:
        if r["min"] > 0 and not r.get("fixed") and (norm(r["player"]), r["team"]) not in _outk2:
            _teams.setdefault(r["team"], []).append(r)
    for team, pool in _teams.items():
        # 1/2: over 240 (Golden State at 271 when Anthony Davis arrived): the bench gives the
        # extra minutes back first, in proportion to its minutes, then the starters if needed.
        over = sum(r["min"] for r in pool) - 240.0
        if over > 2.0:
            for grp in ([r for r in pool if not r.get("start")], pool):
                tot_ = sum(r["min"] for r in grp)
                if over <= 0.05 or tot_ <= 0:
                    continue
                cut = min(over, tot_ * 0.6)
                for r in grp:
                    f = 1.0 - cut * (r["min"] / tot_) / r["min"] if r["min"] > 0 else 1.0
                    for st in STATS + ("dk", "fga", "fta", "min"):
                        if st in r:
                            r[st] = r[st] * f
                over -= cut
            continue
        short = 240.0 - sum(r["min"] for r in pool)
        if short <= 2.0 or len(pool) < 5:
            continue
        old = {id(r): r["min"] for r in pool}
        for _ in range(8):
            room = {id(r): max(0.0, 36.0 - r["min"]) for r in pool}
            rs = sum(room.values())
            if short <= 0.05 or rs <= 0:
                break
            given = 0.0
            for r in pool:
                add = min(short * room[id(r)] / rs, room[id(r)])
                r["min"] += add
                given += add
            short -= given
        for r in pool:
            f = r["min"] / old[id(r)]
            if f > 1.001:
                for st in STATS + ("dk", "fga", "fta"):
                    if st in r:
                        r[st] = r[st] * f
                if r["min"] - old[id(r)] >= 2.0:
                    r.setdefault("why", []).append("More minutes because %s is short-handed tonight: its available players have to cover 240 minutes." % team)
    for r in rows:
        if r["min"] > 0:
            r["slr"] = r["dk"] / r["min"]
        # A note may only say "near his recent minutes" when the final number is (12/25: Gobert
        # at 26.0 said "Set near his recent min (38.7 a game)").
        for i_, t_ in enumerate(r.get("why", [])):
            m_ = re.match(r"Moved toward his recent minutes \(([\d.]+) a game\)\.", t_)
            if m_ and abs(r["min"] - float(m_.group(1))) > 2.5:
                rm_ = m_.group(1)
                if r.get("dkonly") or r.get("added"):
                    td5 = sorted(tdates_all.get(r["team"], ()))[-5:]
                    n5 = len({x["date"] for x in bx.get((norm(r["player"]), r["team"]), []) if x["date"] in td5 and x["min"] > 0})
                    r["why"][i_] = ("Played %d of his team's last 5 games, so projected low." % n5) if n5 < 5 \
                        else "His recent games: %s min a game." % rm_
                elif r["min"] < float(rm_) and r.get("cut240"):
                    r["why"][i_] = "Below his recent %s min a game: his team's minutes were cut to fit 240." % rm_
                elif r["min"] < float(rm_) and r.get("split"):
                    r["why"][i_] = "Below his recent %s min a game: he played less in his team's games without %s." % (
                        rm_, " and ".join(r["split"][2][:2]))
                else:
                    r["why"][i_] = "%s his recent %s min a game: our baseline has him at %d." % (
                        "Below" if r["min"] < float(rm_) else "Above", rm_, int(round(r.get("base") or r["min"])))

    # Games block.
    gm = {}
    for d in dff:
        if d["team"] not in slate:
            continue
        home = d["home"]
        h, a = (d["team"], d["opp"]) if home else (d["opp"], d["team"])
        g = gm.setdefault((a, h), {"away": a, "home": h, "ou": d["ou"], "away_pts": None, "home_pts": None, "time": ""})
        if home:
            g["home_pts"] = d["tm_pts"]
        else:
            g["away_pts"] = d["tm_pts"]
    for g in gm.values():
        info = games.get(g["home"])
        if info:
            g["time"] = info["time"]
        if g["home_pts"] is not None and g["away_pts"] is not None:
            diff = round(g["home_pts"] - g["away_pts"], 1)
            g["fav"] = g["home"] if diff > 0 else g["away"] if diff < 0 else ""
            g["line"] = abs(diff)

    for t, info in games.items():
        if not info["home"] or (info["opp"], t) in gm:
            continue
        if not any(r["team"] in (t, info["opp"]) for r in rows):
            continue
        a, h = info["opp"], t
        g = {"away": a, "home": h, "ou": info.get("ou"), "away_pts": None, "home_pts": None, "time": info["time"]}
        if info.get("ou") is not None:
            ln = info.get("line") or 0.0
            hp = info["ou"] / 2.0 + (ln / 2.0 if info.get("fav") == h else -ln / 2.0)
            g["home_pts"], g["away_pts"] = round(hp, 1), round(info["ou"] - hp, 1)
            g["fav"], g["line"] = info.get("fav", ""), ln
        gm[(a, h)] = g
    # Which DraftKings slate each game is on.
    tslate = {}
    for r in rows:
        if r.get("slate"):
            tslate.setdefault(r["team"], r["slate"])
    split = "late" in tslate.values()
    # After a slate locks, DraftKings stops listing its games, so keep the slate each game
    # had earlier today (a main-slate game that has not tipped yet stays on the main slate).
    p0 = load_json(os.path.join(D, "projections.json"), {})
    if p0.get("date") == day:
        for g0 in p0.get("games", []):
            if g0.get("slate") in ("main", "late"):
                for t0 in (g0["home"], g0["away"]):
                    tslate.setdefault(t0, g0["slate"])
    for (a, h), g in gm.items():
        # A game on neither DraftKings classic slate (an afternoon game, say) is "off".
        g["slate"] = (tslate.get(h) or tslate.get(a) or "off") if tslate else "main"
    for r in rows:
        if not r.get("slate"):
            g = next((g for (a, h), g in gm.items() if r["team"] in (a, h)), None)
            r["slate"] = g["slate"] if g else "main"

    opp = {}
    for (a, h) in gm:
        opp[a], opp[h] = h, a

    # Usage rate (Basketball-Reference formula) from the projected box score.
    tpl = {}
    for r in rows:
        if r["min"] > 0:
            t = tpl.setdefault(r["team"], [0.0, 0.0])
            t[0] += r["fga"] + 0.44 * r["fta"] + r["to"]
            t[1] += r["min"]
    for r in rows:
        t = tpl.get(r["team"])
        poss = r["fga"] + 0.44 * r["fta"] + r["to"]
        r["usg"] = round(100.0 * poss * (t[1] / 5.0) / (r["min"] * t[0]), 1) if (t and r["min"] > 0 and t[0] > 0 and not (r.get("added") and not r["fga"])) else None
    # 12/12: a blank Usg% is never OK. When tonight's projected box can't give one, show his
    # season usage from this season's box scores (same formula, season totals). It updates
    # through the day as the projected box fills in.
    if any(r["usg"] is None for r in rows):
        su = season_usage(day)
        last = last_season_usage()
        for r in rows:
            if r["usg"] is None:
                # Next steps back: last season's Usg% (Basketball-Reference), then tonight's
                # projected box even for an early added player, if it has any shots.
                t = tpl.get(r["team"])
                poss = r["fga"] + 0.44 * r["fta"] + r["to"]
                box = round(100.0 * poss * (t[1] / 5.0) / (r["min"] * t[0]), 1) if (t and r["min"] > 0 and t[0] > 0 and poss > 0) else None
                r["usg"] = su.get(norm(r["player"])) or last.get(norm(r["player"])) or box

    # 12/16: some feeds spell names DraftKings' way ("Trey Murphy", "Kel'El Ware", "Nah'Shon Hyland").
    # Publish every player under the name our database uses, so notes, Whys, Own% and the Players tab match.
    _canon = {norm(p["player"]): p["player"] for p in load_json(os.path.join(D, "players.json"), [])}
    for r in rows:
        r["player"] = _canon.get(norm(r["player"]), r["player"])
    for o in out_list:
        o["player"] = _canon.get(norm(o["player"]), o["player"])
    pub = []
    # Hand-written "Why" for each player (pipeline/why: written from notes, news and stats; 12/7).
    _hw = load_json(os.path.join(D, "why.json"), {})
    hand_why = {norm(k): v for k, v in (_hw.get("players", {}) if _hw.get("date") == day else {}).items()}
    _outset = {(norm(o["player"]), o["team"]) for o in out_list}
    for r in rows:
        if r["min"] <= 0 and not (r.get("dkonly") and (norm(r["player"]), r["team"]) not in _outset):
            continue
        if r.get("dkonly") and r["min"] <= 0:
            r["why"] = ["No minutes in his team's last 5 games, so we project none tonight."]
        sal = r["salary"]
        pub.append({"player": r["player"], "team": r["team"], "opp": opp.get(r["team"], ""), "pos": r["dkpos"],
                    "salary": sal, "dkid": r["dkid"], "slate": r["slate"], "start": r["start"], "q": r["inj"] == "Q", "min": round(r["min"], 1), "usg": r["usg"],
                    "ou": r["ou"], "spread": r["spread"],
                    "pts": round(r["pts"], 1), "reb": round(r["reb"], 1), "ast": round(r["ast"], 1),
                    "stl": round(r["stl"], 1), "blk": round(r["blk"], 1), "to": round(r["to"], 1),
                    # 12/23: a bench player's turnovers can make his projection negative; show 0 instead.
                    "dk": round(max(0.0, r["dk"]), 1), "value": round(max(0.0, r["dk"]) / (sal / 1000.0), 2) if sal else None,
                    "note": tight_note(" ".join(r["why"])), "why": hand_why.get(norm(r["player"]))})
    games_out = list(gm.values())
    outs_pub = [{"player": o["player"], "team": o["team"], "note": tight_note(o["note"])} for o in out_list]
    hist = {norm(r["player"]): {"player": r["player"], "team": r["team"], "base_min": r["base"], "min": round(r["min"], 1),
                                "dk": round(r["dk"], 1), "slr": round(r["slr"], 3) if r.get("slr") else None, "salary": r.get("salary")} for r in rows}

    # Keep the lock-time ownership fields ownership.py saved earlier today (own, osim, ofdk,
    # oslate, lock); ownership.py decides whether they may still change.
    ph0 = load_json(os.path.join(HIST, day + ".json"), {})
    for k, v in hist.items():
        for f in ("own", "osim", "ofdk", "oslate", "lock"):
            if f in ph0.get(k, {}):
                v[f] = ph0[k][f]

    pmap = {(p["player"], p["team"]): p for p in pub}
    for v in hist.values():
        q = pmap.get((v["player"], v["team"])) or {}
        for k in ("pos", "opp", "ou", "slate"):
            if q.get(k) is not None:
                v[k] = q[k]

    # Games that have tipped keep the last projection made before tip.
    utcnow = os.environ.get("NOW_UTC") or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    locked = {t for t, g in games.items() if g["time"] and g["time"] <= utcnow}
    prev = load_json(os.path.join(D, "projections.json"), {})
    if locked and prev.get("date") == day:
        cur = {(p["player"], p["team"]): p for p in pub}
        gprev = {}
        for g in prev.get("games", []):
            gprev[g["home"]] = gprev[g["away"]] = g
        kept = []
        for p in prev.get("players", []):
            if p["team"] not in locked:
                continue
            p = dict(p)
            c = cur.get((p["player"], p["team"])) or {}
            for k in ("usg", "ou", "spread"):
                if k not in p:
                    p[k] = c.get(k)
            g = gprev.get(p["team"])
            if g and p.get("ou") is None:
                p["ou"] = g.get("ou")
            if g and p.get("spread") is None and g.get("line") is not None:
                p["spread"] = -g["line"] if g.get("fav") == p["team"] else (g["line"] if g.get("fav") else 0.0)
            kept.append(p)
        pub = [p for p in pub if p["team"] not in locked] + kept
        outs_pub = [o for o in outs_pub if o["team"] not in locked] + [o for o in prev.get("out", []) if o["team"] in locked]
        games_out = [g for g in games_out if g["home"] not in locked] + [g for g in prev.get("games", []) if g["home"] in locked]
        ph = load_json(os.path.join(HIST, day + ".json"), {})
        hist = {k: v for k, v in hist.items() if v["team"] not in locked}
        hist.update({k: v for k, v in ph.items() if v["team"] in locked})

    # DraftKings removes a slate from its lobby once it locks, so keep the IDs and
    # salaries we already had for today's main slate.
    if prev.get("date") == day:
        # 12/31: once the early main slate locks and leaves the lobby, the night slate is the
        # only group left and comes back tagged "main". Keep it as "late" so the two slates
        # keep separate Own% and lineup sims.
        prev_main = {p["team"] for p in prev.get("players", []) if p.get("slate") == "main"}
        prev_late = {p["team"] for p in prev.get("players", []) if p.get("slate") == "late"}
        if prev_main and prev_late and not (prev_main & prev_late):
            for p in pub:
                if p["team"] in prev_late and p.get("slate") == "main":
                    p["slate"] = "late"
            for g in games_out:
                if g.get("home") in prev_late and g.get("slate") == "main":
                    g["slate"] = "late"
        had = {(p["player"], p["team"]): p for p in prev.get("players", []) if p.get("dkid")}
        for p in pub:
            h = had.get((p["player"], p["team"]))
            if h and not p.get("dkid"):
                p["dkid"] = h["dkid"]
                p["slate"] = h.get("slate", p.get("slate"))
                if h.get("salary"):
                    p["salary"] = h["salary"]
                    p["value"] = round(p["dk"] / (h["salary"] / 1000.0), 2)
    pub.sort(key=lambda x: -x["dk"])
    # 12/30: after a trade, DraftKings moves a player to his new team before the injury report
    # does (Draymond Green and Moses Moody listed WAS on DK, GSW on the report). An out player
    # whom DraftKings lists only under another team goes under DraftKings' team.
    dkteams = {}
    for (n, t) in dks:
        dkteams.setdefault(n, set()).add(t)
    for o in outs_pub:
        ts = dkteams.get(norm(o["player"])) or set()
        if ts and o["team"] not in ts and len(ts) == 1:
            o["team"] = next(iter(ts))
    now = datetime.now(ET)
    doc = {"date": day, "updated": now.strftime("%-I:%M %p ET"),
           "games": sorted(games_out, key=lambda g: (g["time"], g["home"])),
           "players": pub, "out": sorted(outs_pub, key=lambda o: (o["team"], o["player"])),
           # Every DraftKings salary tonight, including players ruled out (the injury page shows them).
           "salaries": {"%s|%s" % (n, t): v[0] for (n, t), v in dks.items()}}
    doc["b2b"] = back_to_backs(day, {t for g in doc["games"] for t in (g["home"], g["away"])})
    auto_storylines(day, doc)
    acc = load_json(os.path.join(HIST, "accuracy.json"), None)
    if acc:
        doc["accuracy"] = acc.get("summary")
    with open(os.path.join(D, "projections.json"), "w", encoding="utf-8") as fh:
        json.dump(doc, fh, indent=1, ensure_ascii=False)
    os.makedirs(HIST, exist_ok=True)
    with open(os.path.join(HIST, day + ".json"), "w", encoding="utf-8") as fh:
        json.dump(hist, fh, indent=1, ensure_ascii=False)
    print("projections:", day, len(pub), "players,", len(gm), "games,", len(out_list), "out")


if __name__ == "__main__":
    main()
