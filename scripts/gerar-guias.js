// Gera os guias que vão junto com o app (README.html e LEIA-ME.html)
// a partir dos READMEs do GitHub. Roda sozinho no "npm run build".
'use strict';
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const raiz = path.join(__dirname, '..');
const CSS = `body{margin:0;background:#16171b;color:#ececf1;font:16px/1.6 "Segoe UI Variable Text","Segoe UI",sans-serif}
main{max-width:820px;margin:0 auto;padding:40px 24px 80px}
h1{font-size:32px}h2{margin-top:44px;padding-top:20px;border-top:1px solid #2c2d34}h3{margin-top:28px;color:#fff}
a{color:#6aaeff}code{background:#24252c;padding:2px 6px;border-radius:6px;font-family:Consolas,monospace;font-size:14px}
pre{background:#24252c;padding:14px;border-radius:10px;overflow:auto}pre code{padding:0}
blockquote{margin:16px 0;padding:10px 16px;border-left:3px solid #6aaeff;background:#1f2128;border-radius:0 10px 10px 0}
table{border-collapse:collapse;width:100%;margin:16px 0}th,td{border:1px solid #2c2d34;padding:8px 10px;text-align:left;vertical-align:top}th{background:#202127}
li{margin:4px 0}`;

function gerar(origem, destino, idioma) {
  let md = fs.readFileSync(path.join(raiz, origem), 'utf8');
  md = md
    .replace(/<!-- download -->[\s\S]*?<!-- \/download -->\n?/g, '')
    .replace(/<!-- telas -->[\s\S]*?<!-- \/telas -->\n?/g, '')
    .replace(/<!-- tela-config -->[\s\S]*?<!-- \/tela-config -->\n?/g, '')
    .replace(/<br clear="right">\n?/g, '')
    .replace(/\(README\.pt-BR\.md\)/g, '(LEIA-ME.html)')
    .replace(/\(README\.md\)/g, '(README.html)')
    .replace(/\(LICENSE\)/g, '(https://github.com/Orcelli/agenda-glass/blob/main/LICENSE)');
  const html = `<!doctype html><html lang="${idioma}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Agenda Glass</title>
<style>${CSS}</style></head><body><main>${marked.parse(md)}</main></body></html>\n`;
  fs.writeFileSync(path.join(raiz, destino), html);
  console.log('guia gerado:', destino);
}

gerar('README.md', 'README.html', 'en');
gerar('README.pt-BR.md', 'LEIA-ME.html', 'pt-BR');
