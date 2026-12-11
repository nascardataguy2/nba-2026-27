"""Check Last Night lines against that night's box scores.

Usage: python3 pipeline/check_claims.py 2026-12-10

Flags any line that calls a player out/sat/missing when the box score shows he played,
and any line that says a player returned or played when he is not in the box score.
Helpers date notes by the game they describe, so older "X is out" notes can slip into a
line after X is back (12/10: Markkanen and RJ Barrett). Fix every flag by hand before build.
Exit code 1 when anything is flagged.
"""
import json, re, sys

night = sys.argv[1]
games = json.load(open(f"data/games/{night}.json"))
box = {p["player"]: p["min"] for g in games for p in g["players"]}
lines = json.load(open("data/night_hand.json"))["nights"].get(night, {})

names = set(box)
try:
    pj = json.load(open("data/players.json"))
    pj = pj.get("players", pj) if isinstance(pj, dict) else {}
    if isinstance(pj, dict):
        names |= set(pj)
except Exception:
    pass

_OUT = re.compile(r"\b(out|sat|sitting|missed|missing|without|absence|absent|rested|resting|inactive|scratched|did not play|DNP)\b", re.I)
_IN = re.compile(r"\b(returned|return|back|played|started|start)\b", re.I)

OUT_AFTER = re.compile(r"^(?:'s)?(?:\s+and\s+[A-Z][\w.'-]*(?:\s+[A-Z][\w.'-]*)*)?\s+(?:(?:is|was|were|are|has been|had been)\s+)?(?:still\s+)?(?:out|sat|sitting|missed|missing|absent|rested|resting|inactive|scratched|did not play)\b")
OUT_BEFORE = re.compile(r"\b(?:without|minus)\s+(?:[A-Z][\w.'-]*\s+and\s+)?$")
BACK_AFTER = re.compile(r"^(?:'s)?\s+(?:(?:is|was)\s+)?(?:returned|came back|played|started)\b")

SPLIT = r"[,;]|(?<!Jr)(?<!Sr)(?<!St)\.(?:\s|$)"
flags = 0
for who, line in lines.items():
    for nm in names:
        if nm == who:
            continue
        for m in re.finditer(re.escape(nm), line):
            before = re.split(SPLIT, line[:m.start()])[-1]
            after = re.split(SPLIT, line[m.end():])[0]
            mins = box.get(nm, 0) or 0
            if mins > 0 and (OUT_AFTER.search(after) or OUT_BEFORE.search(before)):
                print(f"PLAYED {mins:.0f} MIN but called out: [{who}] {nm} :: {line}")
                flags += 1
            elif mins == 0 and BACK_AFTER.search(after):
                print(f"NOT IN BOX but called back/played: [{who}] {nm} :: {line}")
                flags += 1
print(f"{flags} flag(s) for {night}")
sys.exit(1 if flags else 0)
