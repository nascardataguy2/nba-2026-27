"""Keep the written Whys in step with the live numbers.

The Whys are written once in the morning, but projections, Own% and DK points keep changing with
each run (12/25: "we project 10.3 minutes" for Dalton Knecht while the site showed 1.9). This
rewrites every figure a Why states as OUR number (minutes, DK points, Own%) for its own player,
from data/projections.json. Figures quoted from games or from sources are left alone.

Run after projections.py and ownership.py, before build.py. Prints each change.
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from projections import load_json, D, norm  # noqa: E402

NUM = r"(\d+(?:\.\d+)?)(?!\.?\d)"


def fmt(new, old):
    """Same style as the number it replaces: whole numbers stay whole."""
    return ("%d" % round(new)) if "." not in old else ("%.1f" % new)


def sync(text, p):
    mins, dk, own = p.get("min"), p.get("dk"), p.get("own")
    out = text
    pats = []
    if mins is not None:
        pats += [
            (r"(we project (?:only |just |him for |him at |about )?)" + NUM + r"( minutes)", mins),
            (r"(we project (?:only |just |him for |about )?)" + NUM + r"( against| at \$| off the bench| for him| tonight|[.,])", mins),
            (r"(our (?:only )?)" + NUM + r"(-minute projection)", mins),
            (r"(our )" + NUM + r"( minutes is)", mins),
            (r"(our )" + NUM + r"( projection)", mins),
            (r"(than (?:the |our )?)" + NUM + r"( we project)", mins),
            (r"(below our )" + NUM + r"(-minute)", mins),
            (r"(above our )" + NUM + r"( projection)", mins),
            (r"(right next to the \d+ he played on [\d/]+|our )" + NUM + r"(-minute projection)", mins),
            (r"(projection of |projected for |we have him at )" + NUM + r"( minutes)", mins),
            (r"(so we project )" + NUM + r"(\.)", mins),
        ]
    if dk is not None:
        pats += [(r"(we project (?:only |just )?)" + NUM + r"( DraftKings points| DK points)", dk)]
    if own is not None:
        pats += [
            (r"(at )" + NUM + r"(% (?:projected )?ownership)", own),
            (r"(at )" + NUM + r"( percent projected ownership)", own),
            (r"(at )" + NUM + r"( percent ownership)", own),
            (r"(we project )" + NUM + r"( percent ownership)", own),
            (r"(we project him at )" + NUM + r"( percent)", own),
            (r"(projects at )" + NUM + r"(% ownership)", own),
            (r"(Ownership projects at )" + NUM + r"( percent)", own),
            (r"()" + NUM + r"( percent projected ownership)", own),
            (r"()" + NUM + r"(% projected ownership)", own),
        ]
    for pat, val in pats:
        def rep(m):
            return m.group(1) + fmt(val, m.group(2)) + m.group(3)
        # a DK-points figure must not be read as minutes
        if val is mins:
            out = re.sub(pat, lambda m: m.group(0) if re.match(r"\s*(DraftKings|DK)", m.string[m.end():m.end() + 12]) else rep(m), out, flags=re.I)
        else:
            out = re.sub(pat, rep, out, flags=re.I)
    return out


def main():
    doc = load_json(os.path.join(D, "projections.json"), {})
    byk = {norm(p["player"]): p for p in doc.get("players", [])}
    path = os.path.join(D, "why.json")
    w = load_json(path, {})
    if w.get("date") != doc.get("date"):
        print("why_sync: Whys are for", w.get("date"), "and projections for", doc.get("date"), "- nothing to sync")
        return
    n = 0
    for name, txt in list(w.get("players", {}).items()):
        p = byk.get(norm(name))
        if not p:
            continue
        new = sync(txt, p)
        if new != txt:
            n += 1
            w["players"][name] = new
            print("why_sync:", name, "|", txt, "\n   ->", new)
    # The projections file carries a copy of each Why for the table; keep it the same.
    for p in doc.get("players", []):
        if p.get("why") and p["player"] in w.get("players", {}):
            p["why"] = w["players"][p["player"]]
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(w, fh, indent=1, ensure_ascii=False)
    with open(os.path.join(D, "projections.json"), "w", encoding="utf-8") as fh:
        json.dump(doc, fh, indent=1, ensure_ascii=False)
    print("why_sync: %d Whys updated" % n)


if __name__ == "__main__":
    main()
