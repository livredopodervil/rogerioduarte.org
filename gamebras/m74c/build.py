import base64,hashlib,io,json,runpy,zipfile
from pathlib import Path
P=Path(__file__).resolve().parent
L=runpy.run_path(str(P/'gamebras-m641.py'))
def build(source,atlas):
 b=source.read_bytes(); assert L['verify'](b); raw,m=L['unpack'](b); a=L['bundle'](raw); j=json.loads(a['aventura_diabetes.json']); old=j['clinicalModule']; hero=j['heroSprite']; assert hero['asset']=='ubs_medico' and j['assets']['ubs_medico_marcha']['cols']==4
 name='assets/ubs-visual/medico-marcha.webp';a[name]=atlas;j['assets']['ubs_medico_marcha'].update(cols=8,rows=8)
 hero['directionSpace']='camera';hero['animations']['walk'].update(frames=list(range(8)),fps=10,rows={'N':0,'NE':1,'E':2,'SE':3,'S':4,'SW':5,'W':6,'NW':7})
 assert j['clinicalModule']==old
 a['aventura_diabetes.json']=json.dumps(j,ensure_ascii=False).encode()
 zbuf=io.BytesIO()
 with zipfile.ZipFile(zbuf,'w',zipfile.ZIP_DEFLATED) as z:
  for n,v in a.items():z.writestr(n,v)
 raw=L['BUNDLE'].sub(lambda x:x[1]+base64.b64encode(zbuf.getvalue())+x[3],raw,count=1)
 for f in m['files'].values():
  if 'bundle' in f:f['hash']=L['digest'](a[f['bundle']])
 m['files']['visual/medico-marcha.webp']={'bundle':name,'hash':L['digest'](atlas)}
 m.update(parents=[m['version_id']],parent_urls=[],milestone=m['milestone']+' / M7.4.3 poses novas',content_hash=L['digest'](raw));m['version_id']=L['identity'](m)
 out=raw.replace(b'</head>',b'<script id="gb-lineage" type="application/json">'+L['canonical'](m)+b'</script>\n</head>',1);assert L['verify'](out);return out
if __name__=='__main__':
 import argparse
 ap=argparse.ArgumentParser();ap.add_argument('source',type=Path);ap.add_argument('output',type=Path);args=ap.parse_args();args.output.write_bytes(build(args.source,(P/'medico-marcha.webp').read_bytes()))
