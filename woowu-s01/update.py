"""从 season.json 与 lessons.json 验证、更新静态教学站。只需 Python 3。"""
from pathlib import Path
import json
root=Path(__file__).resolve().parent
def check(path):
 p=(root/path).resolve()
 assert p.is_relative_to(root) and p.is_file(),path
 return p
episodes=json.loads(check('season.json').read_bytes())
studio=json.loads(check('lessons.json').read_bytes())
assets=studio['assets']
lessons=studio['lessons']
ids={e['id'] for e in episodes}
assert len(ids)==len(episodes) and ids<=set('EP%02d'%n for n in range(1,9))
assert len({x['id'] for x in lessons})==len(lessons)
for k,a in assets.items():
 if a['path']:check(a['path'])
for e in episodes:
 ep=e['id']
 assert ep+'A' in {l['id'] for l in lessons}
 for s in ['portrait','wide']:assert ep+s in assets
 for p in ['portrait.webp','wide.webp','film/main.mp4']+(['film/sub.mp4'] if e['sub'] else [])+e['imgs']:
  check(ep+'/'+p)
 for rec in e['prompts']:rec[1]=check(ep+'/'+rec[2]).read_text(encoding='utf-8-sig')
 assert e['times'][0][0]==0 and e['times']==sorted(e['times'])
for l in lessons:
 assert l['ep'] in ids and l['id']==l['ep']+l['key']
 assert set(l['refs']+l['extra'])<=assets.keys()
 for key in ['src','poster']:check(l[key])
 l['prompt']=check(l['path']).read_text(encoding='utf8')
 assert len(l['tips'])==4
for name,value in [('episodes',episodes),('studio',studio)]:
 path=root/('data.js' if name=='episodes' else 'lessons.js')
 path.write_text('const '+name+'='+json.dumps(value,ensure_ascii=False)+';',encoding='utf8')
print('OK',len(ids),len(lessons),sum(bool(a['path']) for a in assets.values()))
