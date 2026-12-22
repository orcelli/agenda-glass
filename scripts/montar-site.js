// =============================================================
// montar-site.js — monta a página de download em site-dist/
// -------------------------------------------------------------
//   npm run site
// Junta:
//   • site/index.html, com as versões (do CHANGELOG.md) e o histórico
//     (de docs/historico.md) já convertidos para HTML
//   • a demonstração: a tela de verdade do widget (renderer/) com os
//     dados de exemplo de site/demo-dados.js
//   • o guia completo (LEIA-ME.html, gerado pelo npm run build)
//   • site/downloads.json, com os links dos zips (fica fora do git:
//     os links só aparecem para quem recebe o endereço da página)
// =============================================================
'use strict';

const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const raiz = path.join(__dirname, '..');
const site = path.join(raiz, 'site');
const saida = path.join(raiz, 'site-dist');
const versaoAtual = require(path.join(raiz, 'package.json')).version;

const ler = (...p) => fs.readFileSync(path.join(raiz, ...p), 'utf8');
const escrever = (nome, conteudo) => {
  const destino = path.join(saida, nome);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, conteudo);
};

// Cada "## 1.7.0 — data" do CHANGELOG vira um cartão com botão de download
function montarVersoes() {
  const md = ler('CHANGELOG.md');
  const partes = md.split(/^## /m).slice(1);
  return partes.map((parte) => {
    const [titulo, ...resto] = parte.split('\n');
    const [versao, data] = titulo.split(/\s+—\s+/);
    const atual = versao === versaoAtual ? '<span class="atual">atual</span>' : '';
    return `<article class="versao" id="v${versao}">
<div class="versao-topo"><h3>Versão ${versao}${atual}<small>${data || ''}</small></h3>
<div class="versao-botoes"><a class="versao-baixar" data-baixar="${versao}" data-sistema="win" href="#versoes" aria-disabled="true"><span data-rotulo>Download em preparação</span></a><a class="versao-baixar" data-baixar="${versao}" data-sistema="mac" href="#versoes" aria-disabled="true" hidden><span data-rotulo>Mac</span></a></div></div>
${marked.parse(resto.join('\n'))}</article>`;
  }).join('\n');
}

function montarHistorico() {
  return marked.parse(ler('docs', 'historico.md').replace(/\(\.\.\/CHANGELOG\.md\)/g, '(#versoes)'));
}

fs.rmSync(saida, { recursive: true, force: true });

let pagina = ler('site', 'index.html')
  .replace('<!--VERSOES-->', () => montarVersoes())
  .replace('<!--HISTORICO-->', () => montarHistorico())
  .replace('<!--VERSAO-->', versaoAtual)
  .replace('<html lang="pt-BR">', `<html lang="pt-BR" data-atual="${versaoAtual}">`);
escrever('index.html', pagina);

// Demonstração: a mesma tela do app, com os dados de exemplo antes do app.js
const demo = ler('renderer', 'index.html')
  .replace('<script src="i18n.js"></script>', '<script src="demo-dados.js"></script>\n  <script src="i18n.js"></script>');
escrever('demo/index.html', demo);
for (const arquivo of ['app.js', 'i18n.js', 'styles.css']) escrever(`demo/${arquivo}`, ler('renderer', arquivo));
escrever('demo/demo-dados.js', ler('site', 'demo-dados.js'));

// Guia completo
const guia = path.join(raiz, 'LEIA-ME.html');
if (!fs.existsSync(guia)) {
  console.error('Falta o LEIA-ME.html. Rode antes: npm run guides');
  process.exit(1);
}
fs.copyFileSync(guia, path.join(saida, 'guia.html'));
fs.copyFileSync(path.join(raiz, 'assets', 'icone.png'), path.join(saida, 'icone.png'));

// Não aparece em buscadores
escrever('robots.txt', 'User-agent: *\nDisallow: /\n');
escrever('vercel.json', `${JSON.stringify({
  headers: [{ source: '/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }] }],
}, null, 2)}\n`);

const downloads = path.join(site, 'downloads.json');
if (fs.existsSync(downloads)) fs.copyFileSync(downloads, path.join(saida, 'downloads.json'));
else console.warn('Sem site/downloads.json: os botões de download aparecem como "em preparação".');

console.log(`Página montada em ${saida}`);
