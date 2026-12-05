# usage: python3 merge_bundle.py CONFIG.json  -> adds sources, storylines, writes merged log file
import json,sys,glob,re,os
cfg=json.load(open(sys.argv[1])); R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
src=json.load(open(R+'data/sources.json')); ex={x['id'] for x in src}; ids={}
for x,show,pre in cfg['shows']:
    fn=glob.glob(R+f'transcripts/extra/{x}_*.txt')[0]; d=fn.split('_')[-1][:10]; base=pre+d[5:7]+d[8:10]
    for suf in ['','b','c','d','e']:
        if base+suf not in ex: i=base+suf; ex.add(i); break
    h=open(fn).readline().strip(' =\n')
    src.append({'id':i,'date':d,'show':show,'title':re.split(r' \| \d{4}-\d\d-\d\d \| ',h)[0],'url':h.split(' | ')[-1].strip(' =')}); ids[x]=i
for w in cfg.get('web',[]):
    if w['id'] not in ex: src.append(w)
json.dump(src,open(R+'data/sources.json','w'),indent=1,ensure_ascii=False)
if cfg.get('storylines'):
    q=json.load(open(R+'data/quickhits.json'))
    items=[dict(it,source=ids.get(it['source'],it['source'])) for it in cfg['storylines']['items']]
    old=q.get('storylines',{})
    if old.get('date')==cfg['storylines']['date']:
        names={i['player'] for i in items}; items=items+[i for i in old['items'] if i['player'] not in names]
    q['storylines']={'date':cfg['storylines']['date'],'items':items}
    json.dump(q,open(R+'data/quickhits.json','w'),indent=1,ensure_ascii=False)
new=[]
drop=cfg.get('drop',[])
for f in cfg['logs']:
    for e in json.load(open(f'/tmp/claude-0/log/{f}.json')):
        if any(e['player']==d[1] and f==d[0] for d in drop): continue
        e['src']=ids.get(e.pop('tid',''),'')
        new.append(e)
json.dump(new,open(cfg['out'],'w'),indent=1,ensure_ascii=False)
print(ids,len(new))
