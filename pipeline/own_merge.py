# usage: python3 own_merge.py O413.json STK-1204 DATE   (run in repo root)
import json,re,sys,unicodedata
def k(s): s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z ]','',s).replace(' jr','').replace(' iii','').replace(' ii','').strip()
O,tag,day=sys.argv[1],sys.argv[2],sys.argv[3]
so=json.load(open('data/show_own.json')); d=so.setdefault(day,{})
pl=json.load(open('data/projections.json'))['players']
names={k(p['player']):p['player'] for p in pl}
m=0;miss=[]
for o in json.load(open(O)):
    nm=names.get(k(o['player']))
    if not nm:  # nickname on the site (Dom Barlow): same team and last name
        c=[p['player'] for p in pl if p['team']==o.get('team') and k(p['player']).split()[-1]==k(o['player']).split()[-1]]
        nm=c[0] if len(c)==1 else None
    if not nm: miss.append(o['player']); continue
    if nm not in d: d[nm]=[o['own'],tag]; m+=1
json.dump(so,open('data/show_own.json','w'),indent=1); print('own',m,'miss',miss)
