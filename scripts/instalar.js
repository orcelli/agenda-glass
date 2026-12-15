// =============================================================
// instalar.js — coloca o app pronto na pasta "app" do projeto
// -------------------------------------------------------------
// Assim fica tudo numa pasta só: o código na raiz e o programa
// em app\Agenda Glass.exe.
//
//   npm run instalar   gera o app (dist\win-unpacked) e copia para app\
//                      (feche o Agenda Glass antes: o .exe fica em uso)
//   npm run atualizar  copia só o código para app\resources\app;
//                      o widget aberto reinicia sozinho com a versão nova
// =============================================================
'use strict';

const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const destino = path.join(raiz, 'app');
const pacote = require(path.join(raiz, 'package.json'));
const soCodigo = process.argv.includes('--codigo');

function copiar(de, para) {
  fs.cpSync(de, para, { recursive: true, force: true });
}

function emUso(erro) {
  return erro && ['EBUSY', 'EPERM', 'EACCES'].includes(erro.code);
}

if (soCodigo) {
  const pastaDoCodigo = path.join(destino, 'resources', 'app');
  if (!fs.existsSync(pastaDoCodigo)) {
    console.error('O app ainda não está instalado em app\\. Rode primeiro: npm run instalar');
    process.exit(1);
  }
  // Os mesmos arquivos que o electron-builder coloca no app (package.json > build.files)
  const itens = pacote.build.files.map((padrao) => padrao.replace(/\/\*\*\/\*$/, ''));
  for (const item of itens) {
    copiar(path.join(raiz, item), path.join(pastaDoCodigo, item));
    console.log('copiado:', item);
  }
  console.log('Pronto. Se o Agenda Glass estiver aberto, ele reinicia sozinho em alguns segundos.');
  process.exit(0);
}

const origem = path.join(raiz, 'dist', 'win-unpacked');
if (!fs.existsSync(path.join(origem, 'Agenda Glass.exe'))) {
  console.error('Não achei dist\\win-unpacked. Rode: npm run instalar (ele gera o app antes de copiar).');
  process.exit(1);
}

try {
  copiar(origem, destino);
} catch (erro) {
  if (emUso(erro)) {
    console.error('O Agenda Glass está aberto e o Windows não deixa trocar o programa.');
    console.error('Feche pela bandeja (botão direito no ícone > Sair) e rode de novo.');
    console.error('Para mudar só o código sem fechar, use: npm run atualizar');
    process.exit(1);
  }
  throw erro;
}
console.log(`Instalado em ${path.join(destino, 'Agenda Glass.exe')}`);
