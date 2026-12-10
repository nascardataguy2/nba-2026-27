"""12/10: names that must never appear on nbadfs.com (Pearce: "dont mention tory langley on the site").
Runs at the start of build.py over every data file the site reads, so a helper slip never reaches the page.
The show's point stays; only the credit changes to "one DFS show". sources.json keeps real names (it is never shown)."""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data")
SKIP = {"sources.json", "db.json"}


def scrub(t):
    if not isinstance(t, str) or "Langley" not in t:
        return t
    t = t.replace("in Tory Langley's view", "in one DFS show's view").replace("Tory Langley's", "one DFS show's")
    t = re.sub(r"(^|[.!?]\s+)Tory Langley", lambda m: m.group(1) + "One DFS show", t)
    t = t.replace("Tory Langley", "one DFS show")
    t = re.sub(r"(DFS show[^.]*?)\b(one of )?his favorite\b", lambda m: m.group(1) + (m.group(2) or "") + "its favorite", t)
    return t.replace("Langley", "one DFS show")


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
        if "Langley" not in raw:
            continue
        doc = walk(json.loads(raw))
        with open(path, "w", encoding="utf-8") as f:
            json.dump(doc, f, indent=1, ensure_ascii=False)
        n += 1
    return n


if __name__ == "__main__":
    print("scrub:", run(), "files fixed")
