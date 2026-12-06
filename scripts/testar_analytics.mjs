import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../js/analytics.js', import.meta.url), 'utf8');
function browser(hostname, protocol = 'https:') {
  const scripts = [];
  const window = { location: { hostname, protocol } };
  const document = {
    createElement(tag) { assert.equal(tag, 'script'); return {}; },
    head: { appendChild(script) { scripts.push(script); } }
  };
  const context = vm.createContext({ window, document });
  return { window, scripts, run: () => vm.runInContext(source, context) };
}

for (const host of ['rogerioduarte.org', 'www.rogerioduarte.org']) {
  const page = browser(host);
  page.run(); page.run();
  assert.equal(page.scripts.length, 1, 'inicialização deve ser idempotente');
  assert.equal(page.scripts[0].async, true, 'Google deve carregar de forma assíncrona');
  const id = new URL(page.scripts[0].src).searchParams.get('id');
  assert.match(id, /^G-[A-Z0-9]+$/);
  const commands = page.window.dataLayer.map(args => Array.from(args));
  assert.equal(commands.length, 2);
  assert.equal(commands[0][0], 'js');
  assert.equal(commands[1][0], 'config');
  assert.equal(commands[1][1], id, 'fila e carregador devem usar o mesmo ID');
}
for (const [host, protocol] of [
  ['127.0.0.1', 'http:'], ['localhost', 'http:'], ['', 'file:'],
  ['example.com', 'https:'], ['rogerioduarte.org', 'http:']
]) {
  const page = browser(host, protocol);
  page.run();
  assert.equal(page.scripts.length, 0, 'preview não deve enviar métricas');
  assert.equal(page.window.dataLayer, undefined);
}
console.log('OK: domínios, ID consistente, fila, carga assíncrona, idempotência e preview sem coleta.');
