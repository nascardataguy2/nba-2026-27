"""Source names never appear on nbadfs.com (12/10 Tory Langley; 12/14 Pearce: "remove source names moving
forward just say sources"). Runs at the start of build.py over every data file the site reads, so a
helper slip or an old note never reaches the page. The point stays; only the credit changes to "sources".
sources.json keeps the real names (it is never shown)."""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data")
SKIP = {"sources.json", "db.json"}

NAMES = [
    "The Kevin O'Connor Show", "Kevin O'Connor Show", "Kevin O'Connor", "Kevin O’Connor", "KOC",
    "Locked On NBA", "Locked On", "Old Man Squad", "Fantasy Alarm", "RotoWire", "Rotowire",
    "Sports Ethos", "Number Two Sports", "Yahoo NBA", "Yahoo Sports", "Splash Play", "Splash Sports",
    "Stokastic", "Dan Besbris", "Besbris", "Tory Langley", "Langley", "SportsLine",
    "DailyFantasyFuel", "Daily Fantasy Fuel",
]
GENERIC = r"(?:the|one|a|another|both|two|three|several|multiple)\s+(?:(?:DFS|NBA|fantasy|daily)\s+)?(?:shows?|podcasts?|hosts?)"
NAME_RX = r"(?:%s)" % "|".join(re.escape(n) for n in sorted(NAMES, key=len, reverse=True))
SRC_RX = re.compile(r"\b(?:%s|%s)\b(['’]s?\b)?" % (NAME_RX, GENERIC), re.IGNORECASE)
TEST_RX = re.compile(r"\b(?:%s|%s)\b" % (NAME_RX, GENERIC), re.IGNORECASE)

PLURAL = {"says": "say", "has": "have", "is": "are", "was": "were", "does": "do", "thinks": "think",
          "expects": "expect", "likes": "like", "calls": "call", "believes": "believe", "wants": "want",
          "sees": "see", "loves": "love", "notes": "note", "projects": "project", "ranks": "rank",
          "prefers": "prefer", "considers": "consider", "suggests": "suggest", "warns": "warn",
          "argues": "argue", "mentions": "mention", "treats": "treat", "views": "view", "feels": "feel",
          "questions": "question", "worries": "worry", "doubts": "doubt", "flags": "flag", "points": "point",
          "highlights": "highlight", "pegs": "peg", "puts": "put", "lists": "list", "keeps": "keep",
          "recommends": "recommend", "leans": "lean", "pushes": "push", "admits": "admit", "adds": "add",
          "describes": "describe", "labels": "label", "names": "name", "picks": "pick", "fades": "fade",
          "trusts": "trust", "fears": "fear", "hopes": "hope", "insists": "insist", "stresses": "stress"}

OPINION = {k for k in PLURAL if k not in ("is", "was", "has", "does", "points", "puts", "keeps", "names", "notes", "adds", "lists")}
SAID = {"said", "added", "called", "noted", "liked", "expected", "thought", "argued", "warned", "pointed",
        "listed", "ranked", "projected", "suggested", "believed", "described", "mentioned", "framed"}


def scrub(t):
    if not isinstance(t, str):
        return t
    if not TEST_RX.search(t):
        return agree_all(t) if "ources" in t else t
    t = SRC_RX.sub(lambda m: "\x01" if m.group(1) else "\x00", t)
    # Possessives: "in X's view" -> "in the view of sources", otherwise "sources'".
    t = re.sub(r"\b(in|In) \x01 (view|opinion|eyes)", lambda m: m.group(1) + " the " + m.group(2) + " of \x00", t)
    t = t.replace("\x01", "\x00'")
    # A later "It said/thinks..." in the same text meant the show.
    if "\x00" in t:
        t = re.sub(r"(?<=[.!?] )It (also |still |then |later |further )?(\w+)\b",
                   lambda m: ("\x00 " + (m.group(1) or "") + PLURAL.get(m.group(2), m.group(2)))
                   if m.group(2) in OPINION or m.group(2) in SAID else m.group(0), t)
        t = re.sub(r"\b(but|and|while) it (also |still )?(?:does not|doesn't) (expect|think|see|like|believe|want|trust)\b",
                   lambda m: m.group(1) + " \x00 " + (m.group(2) or "") + "do not " + m.group(3), t)
        t = re.sub(r"\b[Ii]t (also |still |even )?(\w+)\b",
                   lambda m: ("\x00 " + (m.group(1) or "") + PLURAL.get(m.group(2), m.group(2)))
                   if m.group(2) in OPINION or m.group(2) in SAID else m.group(0), t)
        t = re.sub(r"\b[Ii]t (was|is) (also |still )?(unsure|not sure|worried|concerned|skeptical|confident|bullish|high on|low on|lukewarm)\b",
                   lambda m: "\x00 " + ("were " if m.group(1) == "was" else "are ") + (m.group(2) or "") + m.group(3), t)
        t = re.sub(r"\b[Ii]ts (view|take|read|pick|lean|concern|worry|projection|ranking|favorite)\b", lambda m: "\x00' " + m.group(1), t)
    t = re.sub(r"\x00(\s+(?:also|still|even|now|again|already|clearly|really)?\s*)(\w+)",
               lambda m: "\x00" + m.group(1) + PLURAL.get(m.group(2).lower(), m.group(2)), t)
    t = re.sub(r"\x00(\s+(?:and|or|,)\s*\x00)+", "\x00", t)
    # After the first mention, "said sources expect" reads better as "said they expect".
    first = t.find("\x00")
    if first > -1:
        head, tail = t[:first + 1], t[first + 1:]
        tail = re.sub(r"\b(said|says|that|and|but|so|though|because|while) \x00(?!')", r"\1 they", tail)
        t = head + tail
    t = t.replace("\x00", "sources")
    t = re.sub(r"(^|[.!?:]\s+|\"|\()sources", lambda m: m.group(1) + "Sources", t)
    t = re.sub(r"\b(the|a|one)\s+(sources)\b", r"\2", t, flags=re.IGNORECASE)
    return agree_all(t)



def agree_all(t):
    # "Sources called X but expects Y" -> "but expect" (sources stays the subject; no new subject in between).
    def agree(m):
        mid = m.group(2)
        # Skip reported speech ("Sources said he is hurt and expects..."): the verb belongs to "he".
        if re.match(r"\s+(?:also |still )?(?:said|say|says|think|thought|believe|believed|expect|expected|noted|added|mentioned)\b", mid):
            return m.group(0)
        v = m.group(4)
        v = "do not" if v in ("does not", "doesn't") else PLURAL.get(v, v)
        return m.group(1) + mid + m.group(3) + " " + v
    return re.sub(r"(\b[Ss]ources\b)([^.!?]*?)(\b(?:but|and|yet))\s+(does not|doesn't|expects|thinks|likes|sees|believes|wants|says|calls|views|treats|considers)\b", agree, t)

def walk(o):
    if isinstance(o, dict):
        return {k: walk(v) for k, v in o.items()}
    if isinstance(o, list):
        return [walk(v) for v in o]
    return scrub(o)


def run():
    n = 0
    for path in glob.glob(os.path.join(D, "*.json")) + glob.glob(os.path.join(D, "recaps", "*.json")):
        if os.path.basename(path) in SKIP:
            continue
        with open(path, encoding="utf-8") as f:
            raw = f.read()
        if not TEST_RX.search(raw) and "ources" not in raw:
            continue
        doc = json.loads(raw)
        new = walk(doc)
        if new == doc:
            continue
        with open(path, "w", encoding="utf-8") as f:
            json.dump(new, f, indent=1, ensure_ascii=False)
        n += 1
    return n


if __name__ == "__main__":
    print("scrub:", run(), "files fixed")
