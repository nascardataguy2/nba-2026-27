# usage: python3 pipeline/story_merge.py STORY_OUT.json
# Puts the hand-written Storylines into data/quickhits.json for today's slate (replacing the automatic fallback).
import json, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
D = os.path.join(R, "data")
day = json.load(open(os.path.join(D, "projections.json")))["date"]
items = json.load(open(sys.argv[1]))
sid = "STORY-" + day[5:7] + day[8:10]
qp = os.path.join(D, "quickhits.json")
qh = json.load(open(qp))
qh["storylines"] = {"date": day, "auto": False, "items": [{"player": i["player"], "team": i["team"], "text": i["text"], "source": sid} for i in items]}
json.dump(qh, open(qp, "w"), indent=1, ensure_ascii=False)
sp = os.path.join(D, "sources.json")
srcs = json.load(open(sp))
if not any(s.get("id") == sid for s in srcs):
    srcs.append({"id": sid, "date": day, "show": "nbadfs.com storylines", "title": "Tonight's storylines, written from the season's notes", "url": ""})
    json.dump(srcs, open(sp, "w"), indent=1, ensure_ascii=False)
print(day, len(items), "storylines")
