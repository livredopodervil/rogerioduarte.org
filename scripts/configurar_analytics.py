#!/usr/bin/env python3
"""Instala ou verifica a referência central do Analytics em todos os HTML do site.

Não publica, não usa rede e não altera scripts, estilos ou conteúdo existentes.
"""
import argparse
from html.parser import HTMLParser
from pathlib import Path
import subprocess

TAG = '<script defer src="/js/analytics.js" data-rd-analytics="ga4"></script>'
MARKER = 'data-rd-analytics="ga4"'
IGNORED = {'.git', '.venv', '.preview', 'node_modules', '__pycache__'}
PRESERVED = {'index-anterior-20261206.html'}  # cópia íntegra da home publicada anterior


class Positions(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=False)
        self.offsets = [0]
        for line in source.splitlines(keepends=True):
            self.offsets.append(self.offsets[-1] + len(line))
        self.ends = {}

    def handle_endtag(self, tag):
        if tag in ('head', 'body', 'html') and tag not in self.ends:
            line, column = self.getpos()
            self.ends[tag] = self.offsets[line - 1] + column


def instrument(source):
    if MARKER in source:
        if source.count(TAG) != 1 or source.count(MARKER) != 1:
            raise ValueError('referência Analytics conflitante ou duplicada')
        return source
    parser = Positions(source)
    parser.feed(source)
    parser.close()
    at = next((parser.ends[tag] for tag in ('head', 'body', 'html')
               if tag in parser.ends), len(source))
    return source[:at] + TAG + '\n' + source[at:]


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true', help='verifica sem modificar')
    cli.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    args = cli.parse_args()
    root = args.root.resolve()
    tracked = subprocess.check_output(['git', '-C', str(root), 'ls-files', '-z'])
    tracked_html = [root / name.decode() for name in tracked.split(b'\0')
                    if name.lower().endswith((b'.html', b'.htm'))]
    missing = [str(path.relative_to(root)) for path in tracked_html if not path.is_file()]
    if missing:
        cli.error(f'checkout incompleto: {len(missing)} HTML ausentes; nenhum arquivo alterado')

    # Resolve todo o lote antes de escrever: um conflito não deixa aplicação parcial.
    pages = sorted(path for path in root.rglob('*')
                   if path.is_file() and path.suffix.lower() in ('.html', '.htm')
                   and path.relative_to(root).as_posix() not in PRESERVED
                   and not any(part in IGNORED for part in path.relative_to(root).parts))
    changes = []
    for path in pages:
        source = path.read_bytes().decode('utf-8')
        try:
            updated = instrument(source)
        except ValueError as error:
            cli.error(f'{path.relative_to(root)}: {error}; nenhum arquivo alterado')
        if updated != source:
            changes.append((path, updated))
    if not args.check:
        for path, source in changes:
            path.write_bytes(source.encode('utf-8'))
    print(f'HTML verificados: {len(pages)}; ' +
          (f'pendentes: {len(changes)}' if args.check else f'atualizados: {len(changes)}'))
    return 1 if args.check and changes else 0


if __name__ == '__main__':
    raise SystemExit(main())
