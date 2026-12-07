#!/usr/bin/env python3
"""Publica os commits aprovados usando o Git/autenticação do próprio aparelho.

Distribuído com site-home-v2.bundle e PUBLICACAO.json. Não altera checkouts
existentes, não recebe credenciais e não usa force, reset ou merge.
"""
from pathlib import Path
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
from urllib.parse import urlsplit

HTTPS = 'https://github.com/livredopodervil/rogerioduarte.org.git'
SSH = 'git@github.com:livredopodervil/rogerioduarte.org.git'
SITE = 'https://rogerioduarte.org/'
BACKUP = 'refs/heads/backup/home-pre-v2-20261206'
SOURCE_REF = 'refs/heads/work/publicar-home-v2'


def git(repo, *args, output=False):
    command = ['git', '-C', str(repo), *map(str, args)]
    env = dict(os.environ, GIT_TERMINAL_PROMPT='0')
    if output:
        return subprocess.check_output(command, text=True, env=env).strip()
    subprocess.run(command, check=True, env=env)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def remote_state(repo, remote):
    text = git(repo, 'ls-remote', remote, 'refs/heads/main', BACKUP, output=True)
    return {line.split()[1]: line.split()[0] for line in text.splitlines() if line}


def promote(repo, remote, base, target):
    refs = remote_state(repo, remote)
    if refs.get('refs/heads/main') == target:
        print('Este commit já está no main remoto.', flush=True)
        return
    if refs.get('refs/heads/main') != base:
        raise RuntimeError('Main remoto mudou desde a preparação. Nenhuma alteração enviada; preserve o pacote e traga o relatório.')
    if BACKUP in refs and refs[BACKUP] != base:
        raise RuntimeError('Já existe um backup com outro conteúdo. Nenhum backup será sobrescrito.')
    git(repo, 'merge-base', '--is-ancestor', base, target)
    # As duas referências são atualizadas juntas, sem reescrever histórico.
    git(repo, 'push', '--atomic', remote, base + ':' + BACKUP, target + ':refs/heads/main')
    actual = remote_state(repo, remote)
    if actual.get('refs/heads/main') != target or actual.get(BACKUP) != base:
        raise RuntimeError('O resultado remoto não corresponde ao esperado. Não repita o push sem verificar o relatório.')
    print('PUSH CONFIRMADO: ' + target, flush=True)


def existing_source(home):
    """Procura somente metadados Git; empresta objetos sem editar o repositório."""
    ignored = {'storage', 'node_modules', 'Android', 'Downloads', 'Download'}
    for folder, directories, files in os.walk(home, followlinks=False):
        here = Path(folder)
        depth = len(here.relative_to(home).parts)
        is_repo = '.git' in directories or '.git' in files
        directories[:] = sorted(d for d in directories if not d.startswith('.') and d not in ignored)
        if depth >= 3 or here.name.startswith('rd-publicar-site-'):
            directories[:] = []
        if not is_repo:
            continue
        try:
            remote = git(here, 'remote', 'get-url', 'origin', output=True)
        except subprocess.CalledProcessError:
            continue
        if remote.startswith('git@github.com:'):
            if remote.removeprefix('git@github.com:').removesuffix('.git').rstrip('/') == 'livredopodervil/rogerioduarte.org':
                return here, SSH
        else:
            u = urlsplit(remote)
            if u.hostname == 'github.com' and u.path.rstrip('/').removesuffix('.git') == '/livredopodervil/rogerioduarte.org':
                return here, SSH if u.scheme == 'ssh' else HTTPS
    return None, HTTPS


def prepare(package, info):
    state_file = package / 'ESTADO-LOCAL.json'
    if state_file.is_file():
        state = json.loads(state_file.read_text())
        repo = Path(state['repo'])
        if state.get('target') != info['target'] or not repo.is_dir():
            raise RuntimeError('Preparação local diferente ou ausente; não será reutilizada automaticamente.')
        if git(repo, 'rev-parse', 'rd-publicar-v2', output=True) != info['target']:
            raise RuntimeError('Commit local alterado; publicação interrompida.')
        return repo, state['remote'], state_file
    workspace = Path(tempfile.mkdtemp(prefix='rd-publicar-site-', dir=Path.home()))
    repo = workspace / 'repositorio.git'
    source, remote = existing_source(Path.home())
    if source:
        print('Reutilizando objetos de: ' + str(source), flush=True)
        subprocess.run(['git', 'clone', '--bare', '--shared', str(source), str(repo)], check=True)
        git(repo, 'remote', 'set-url', 'origin', remote)
    else:
        subprocess.run(['git', 'init', '--bare', str(repo)], check=True)
        git(repo, 'remote', 'add', 'origin', remote)
    if remote == HTTPS and shutil.which('gh'):
        authenticated = subprocess.run(['gh', 'auth', 'status', '--hostname', 'github.com'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if authenticated.returncode == 0:
            git(repo, 'config', 'credential.helper', '!gh auth git-credential')
    print('Conferindo main remoto; checkouts existentes ficam preservados.', flush=True)
    git(repo, 'fetch', '--no-tags', '--depth=1', '--filter=blob:none', 'origin', 'refs/heads/main')
    current = git(repo, 'rev-parse', 'FETCH_HEAD', output=True)
    if current not in (info['base'], info['target']):
        raise RuntimeError('Main remoto mudou. Nada foi publicado; pasta de preparação: ' + str(workspace))
    git(repo, 'bundle', 'verify', package / 'site-home-v2.bundle')
    git(repo, 'fetch', str(package / 'site-home-v2.bundle'), SOURCE_REF + ':refs/heads/rd-publicar-v2')
    if git(repo, 'rev-parse', 'rd-publicar-v2', output=True) != info['target']:
        raise RuntimeError('Commit recebido não corresponde ao pacote aprovado.')
    state = {'repo': str(repo), 'remote': remote, 'base': info['base'], 'target': info['target'], 'pushed': False}
    state_file.write_text(json.dumps(state, ensure_ascii=False, indent=2) + '\n')
    return repo, remote, state_file


def verify_site(info):
    print('Aguardando atualização do GitHub Pages...', flush=True)
    expected = info['public_files']
    for attempt in range(24):
        try:
            ok = True
            for name, digest in expected.items():
                url = SITE + name + '?rd_publicacao=' + info['target'][:12]
                with urllib.request.urlopen(url, timeout=15) as response:
                    body = response.read()
                if hashlib.sha256(body).hexdigest() != digest:
                    ok = False
                    break
            if ok:
                print('SITE ATUALIZADO E VERIFICADO: ' + SITE, flush=True)
                if shutil.which('termux-open-url'):
                    subprocess.run(['termux-open-url', SITE], check=False)
                return True
        except (OSError, ValueError):
            pass
        if attempt < 23:
            print('Push concluído; Pages ainda atualizando (' + str(attempt + 1) + '/24).', flush=True)
            time.sleep(5)
    print('Push confirmado. A atualização pública ainda não pôde ser confirmada. Não é necessário repetir o push.', flush=True)
    return False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verificar', action='store_true', help='confere o pacote sem acessar GitHub')
    parser.add_argument('--preparar', action='store_true', help='prepara os commits sem executar push')
    args = parser.parse_args()
    package = Path(__file__).resolve().parent
    info = json.loads((package / 'PUBLICACAO.json').read_text())
    for name, digest in info['sha256'].items():
        if sha(package / name) != digest:
            raise RuntimeError('Arquivo ausente ou alterado: ' + name)
    if info['remote'] != HTTPS or not shutil.which('git'):
        raise RuntimeError('Remoto inválido ou Git não instalado.')
    heads = git(package, 'bundle', 'list-heads', package / 'site-home-v2.bundle', output=True)
    if heads != info['target'] + ' ' + SOURCE_REF:
        raise RuntimeError('A referência do bundle não corresponde à versão aprovada.')
    print('Pacote íntegro. Commit aprovado: ' + info['target'], flush=True)
    if args.verificar:
        return
    repo, remote, state_file = prepare(package, info)
    if args.preparar:
        print('Preparação concluída sem push. Para publicar, execute novamente este script sem --preparar.', flush=True)
        return
    promote(repo, remote, info['base'], info['target'])
    state = json.loads(state_file.read_text()); state['pushed'] = True
    state_file.write_text(json.dumps(state, ensure_ascii=False, indent=2) + '\n')
    verify_site(info)


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError) as error:
        print('\nINTERROMPIDO: ' + str(error), file=sys.stderr)
        print('Use a autenticação já existente do seu Git/SSH. Se usar GitHub CLI: gh auth login --hostname github.com --git-protocol https --web', file=sys.stderr)
        raise SystemExit(1)
