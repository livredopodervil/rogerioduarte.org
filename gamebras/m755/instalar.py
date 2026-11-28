from pathlib import Path
import argparse,subprocess,runpy,json,hashlib,base64,re,shutil
P=Path(__file__).resolve().parent; L=runpy.run_path(str(P/'gamebras-m641.py'))
def build(b):
 assert L['verify'](b),'Manifesto inválido';raw,m=L['unpack'](b);old=raw
 needle=b'char.mesh.position.y=.675+(Number.isFinite(def.hover)?def.hover:0);GBPBL.decorate(this,char);'
 assert raw.count(needle)==1
 raw=raw.replace(needle,needle+b'if(window.GBSVG)window.GBSVG.draw(this,char,dt);')
 context=b'<script id="gb-portable-context">';assert raw.count(context)==1
 start=raw.index(context)+len(context);end=raw.index(b'</script>',start);raw=raw[:start]+(P/'context.js').read_bytes()+raw[end:]
 ui=(P/'ui.js').read_bytes().replace(b'EDITOR_BASE64',base64.b64encode((P/'editor.html').read_bytes()));assert raw.count(b'</body>')==1
 raw=raw.replace(b'</body>',b'<script id="gb-svg-runtime">'+(P/'svg-runtime.js').read_bytes()+b'</script><script id="gb-svg-ui">'+ui+b'</script></body>')
 assert L['bundle'](raw)==L['bundle'](old)
 m.update(parents=[m['version_id']],parent_urls=[],milestone='M7.5.5 SVG experimental',content_hash=L['digest'](raw));m['version_id']=L['identity'](m)
 out=raw.replace(b'</head>',b'<script id="gb-lineage" type="application/json">'+L['canonical'](m)+b'</script>\n</head>',1);assert L['verify'](out);return out
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--site',type=Path,required=True);p.add_argument('--commit',action='store_true');a=p.parse_args();site=a.site.expanduser().resolve();root=site/'gamebras'
 def git(*args):return subprocess.check_output(['git','-C',str(site),*args],text=True).strip()
 assert 'rogerioduarte.org' in git('remote','get-url','origin');assert git('branch','--show-current')=='main';assert not git('status','--porcelain'),'Preserve alterações locais antes de instalar.'
 print('HEAD',git('rev-parse','HEAD'));dest=root/'m755';assert not dest.exists();page=root/'index.html';s=page.read_text();assert s.count('</body>')==1
 report=json.loads((P/'sizes.json').read_text());out={}
 for v,r in report.items():
  b=(root/'m74'/f'{v}-real.html').read_bytes();assert hashlib.sha256(b).hexdigest()==r['parent_sha256'],'Base M7.4 diferente';out[v]=build(b);assert len(out[v])==r['new_bytes']
 dest.mkdir()
 for v,b in out.items():(dest/f'{v}-svg.html').write_bytes(b)
 for n in ['editor.html','svg-runtime.js','ui.js','context.js','instalar.py','gamebras-m641.py','sizes.json','M7.5.5.md']:shutil.copy2(P/n,dest/n)
 panel='<section id="gb-svg-m755" style="padding:16px"><h2>SVG articulado M7.5.5 experimental</h2><label>Versão funcional <select id="gb755-version"><option value="m72">M7.2</option><option value="m71">M7.1</option></select></label> <label>Representação <select id="gb755-visual"><option value="svg">SVG</option><option value="real">Semirrealista</option><option value="procedural">Procedural</option><option value="original">Original</option><option value="text">Textual</option></select></label> <button onclick="const v=document.getElementById(\'gb755-version\').value,g=document.getElementById(\'gb755-visual\').value;location.href=(g===\'svg\'?\'m755/\':\'m74/\')+v+\'-\'+g+\'.html\'">Abrir</button></section>'
 page.write_text(s.replace('</body>',panel+'</body>'))
 if a.commit:
  git('add','--','gamebras/index.html','gamebras/m755');git('diff','--cached','--check');print(git('commit','-m','feat(gamebras): integrate SVG character editor and all-character adapter'));print(git('rev-parse','HEAD'))
 print('Sem push. /gamebras/m755/m72-svg.html')
