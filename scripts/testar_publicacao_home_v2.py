#!/usr/bin/env python3
"""Testa publicação e backup em Git local descartável; nunca acessa GitHub."""
from pathlib import Path
import importlib.util
import subprocess
import tempfile

spec = importlib.util.spec_from_file_location('publisher', Path(__file__).with_name('publicar_home_v2_termux.py'))
publisher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(publisher)


def run(repo, *args):
    return subprocess.check_output(['git', '-C', str(repo), *map(str,args)], text=True, stderr=subprocess.DEVNULL).strip()


with tempfile.TemporaryDirectory(prefix='rd-publish-test-') as work:
    root=Path(work);remote=root/'remote.git';source=root/'source'
    subprocess.run(['git','init','--bare',str(remote)],check=True,capture_output=True)
    subprocess.run(['git','init','-b','main',str(source)],check=True,capture_output=True)
    run(source,'config','user.name','Teste');run(source,'config','user.email','teste@example.invalid')
    (source/'index.html').write_text('semente');run(source,'add','.');run(source,'commit','-m','semente')
    (source/'index.html').write_text('antes');run(source,'add','.');run(source,'commit','-m','base')
    base=run(source,'rev-parse','HEAD');run(source,'remote','add','origin',remote)
    run(source,'push','origin','main')
    (source/'index.html').write_text('depois');run(source,'add','.');run(source,'commit','-m','nova home')
    target=run(source,'rev-parse','HEAD')
    package=root/'package';package.mkdir()
    run(source,'branch','work/publicar-home-v2',target)
    run(source,'bundle','create',package/'site-home-v2.bundle','work/publicar-home-v2','^'+base)
    old_source=publisher.existing_source;old_mkdtemp=publisher.tempfile.mkdtemp
    publisher.existing_source=lambda home:(None,str(remote))
    publisher.tempfile.mkdtemp=lambda **kw:old_mkdtemp(prefix='prepared-',dir=root)
    try:
        prepared,transport,state_file=publisher.prepare(package,{'base':base,'target':target})
    finally:
        publisher.existing_source=old_source;publisher.tempfile.mkdtemp=old_mkdtemp
    assert run(prepared,'rev-parse','rd-publicar-v2')==target
    assert run(source,'rev-parse','HEAD')==target,'checkout de origem deve permanecer igual'
    publisher.promote(prepared,transport,base,target)
    refs=publisher.remote_state(source,str(remote))
    assert refs['refs/heads/main']==target
    assert refs[publisher.BACKUP]==base
    publisher.promote(source,str(remote),base,target)  # repetição segura
    (source/'extra.txt').write_text('mudança remota posterior');run(source,'add','.');run(source,'commit','-m','posterior')
    changed=run(source,'rev-parse','HEAD');run(source,'push','origin','HEAD:main')
    try:
        publisher.promote(source,str(remote),base,target)
        raise AssertionError('Deveria recusar main que avançou')
    except RuntimeError:
        pass
    assert publisher.remote_state(source,str(remote))['refs/heads/main']==changed
    assert (source/'index.html').read_text()=='depois'
print('OK: preparação rasa, importação do bundle, push atômico, backup, repetição segura e bloqueio quando main avança. Sem GitHub.')
