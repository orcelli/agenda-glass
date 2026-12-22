// =============================================================
// main.js — o "cérebro" do widget (processo principal do Electron)
// -------------------------------------------------------------
// Cuida de: janela, posição na tela, ícone na bandeja, iniciar com
// o Windows, atalho de criar evento, arrastar a janela, busca da agenda e das
// tarefas, lembretes (notificações do Windows) e atualização
// automática do próprio app quando os arquivos dele mudam.
// =============================================================
'use strict';

const {
  app, BrowserWindow, Tray, Menu, ipcMain, screen, globalShortcut, powerMonitor, shell, nativeTheme,
  Notification,
} = require('electron');
const path = require('path');
const fs = require('fs');
const {
  ClienteAgenda, carregarCredenciais, salvarChavesCriptografadas, lerChavesCriptografadas,
  apagarChavesCriptografadas, definirTradutor,
} = require('./calendar');
const I18N = require('./renderer/i18n.js');

// ---------------- Ajustes fáceis de mudar ----------------
const LARGURA_WIDGET = 340; // largura do widget, em pixels
const ALTURA_MAXIMA = 820; // limite da janela (a lista para em 520 px no styles.css; só a tela de chaves passa disso)
const MARGEM_DA_TELA = 24; // distância do canto superior direito
const MARGEM_SOMBRA = 24; // área transparente em volta, para a sombra aparecer
const INTERVALO_ATUALIZACAO = 3 * 60 * 1000; // 3 minutos
const ATALHO_CRIAR = 'CommandOrControl+Alt+N'; // cria um evento no Google Agenda
const PRESETS_LEMBRETE = [5, 10, 15, 30, 60]; // minutos
// ----------------------------------------------------------

const LARGURA_JANELA = LARGURA_WIDGET + MARGEM_SOMBRA * 2;
const ID_DO_APP = 'com.agendaglass.widget';
const NO_MAC = process.platform === 'darwin';

// Páginas abertas pelos botões do widget (lista fechada, por segurança)
const LINKS = {
  api: 'https://console.cloud.google.com/flows/enableapi?apiid=calendar-json.googleapis.com,tasks.googleapis.com',
  'api-tarefas': 'https://console.cloud.google.com/flows/enableapi?apiid=tasks.googleapis.com',
  acesso: 'https://console.developers.google.com/auth/branding',
  publicar: 'https://console.developers.google.com/auth/audience',
  chaves: 'https://console.developers.google.com/auth/clients',
  agenda: 'https://calendar.google.com/calendar/r',
};

let janela = null;
let bandeja = null;
let menuDaBandeja = null;
let cliente = null;
let configuracoes = {};
let alturaJanela = 180 + MARGEM_SOMBRA * 2;
let saindo = false;
let buscando = false;
let buscandoTarefas = false;
let autorizando = false;
let arraste = null;
let relogioSalvarPosicao = null;
let relogioNovaTentativa = null;
let sessaoDeLogin = 0;
let t = I18N.tradutor('en'); // trocado em iniciar(), conforme o idioma

// Estado que a tela recebe para se desenhar
let estado = {
  status: 'carregando', erro: null, eventos: [], atualizadoEm: null, calendarios: [], podeEditar: false,
};
let estadoTarefas = { status: 'carregando', erro: null, tarefas: [], listas: [] };

// ---------------- Configurações salvas ----------------
function arquivoDeConfiguracoes() {
  return path.join(app.getPath('userData'), 'configuracoes.json');
}

function lerConfiguracoes() {
  try {
    return JSON.parse(fs.readFileSync(arquivoDeConfiguracoes(), 'utf8')) || {};
  } catch {
    return {};
  }
}

function salvarConfiguracoes() {
  try {
    fs.mkdirSync(path.dirname(arquivoDeConfiguracoes()), { recursive: true });
    fs.writeFileSync(arquivoDeConfiguracoes(), JSON.stringify(configuracoes, null, 2));
  } catch (erro) {
    console.error('Não foi possível salvar as configurações:', erro);
  }
}

// Valores padrão dos lembretes
function lembretes() {
  const l = configuracoes.lembretes || {};
  configuracoes.lembretes = {
    ativo: l.ativo !== false,
    modo: ['todos', 'marcados', 'google'].includes(l.modo) ? l.modo : 'marcados',
    padrao: Number.isInteger(l.padrao) && l.padrao > 0 ? l.padrao : 10,
    porEvento: l.porEvento && typeof l.porEvento === 'object' ? l.porEvento : {},
    avisados: l.avisados && typeof l.avisados === 'object' ? l.avisados : {},
  };
  return configuracoes.lembretes;
}

// ---------------- Idioma ----------------
// 'auto' segue o Windows; 'pt' ou 'en' fixam o idioma
function idiomaAtual() {
  return I18N.resolverIdioma(configuracoes.idioma, app.getLocale());
}

function aplicarIdioma() {
  t = I18N.tradutor(idiomaAtual());
  definirTradutor(t);
}

function mudarIdioma(escolha) {
  configuracoes.idioma = escolha;
  salvarConfiguracoes();
  aplicarIdioma();
  atualizarMenuDaBandeja();
  enviar('idioma:mudou', t.idioma);
}

// ---------------- Posição da janela ----------------
function posicaoPadrao() {
  const area = screen.getPrimaryDisplay().workArea;
  return {
    x: Math.round(area.x + area.width - LARGURA_WIDGET - MARGEM_DA_TELA - MARGEM_SOMBRA),
    y: Math.round(area.y + MARGEM_DA_TELA - MARGEM_SOMBRA),
  };
}

function pontoEstaEmAlgumaTela(x, y) {
  return screen.getAllDisplays().some(({ workArea: a }) => (
    x >= a.x && x < a.x + a.width && y >= a.y && y < a.y + a.height
  ));
}

// A posição é válida se o topo do widget (cabeçalho) estiver visível
function posicaoEstaVisivel(posicao) {
  if (!posicao || !Number.isFinite(posicao.x) || !Number.isFinite(posicao.y)) return false;
  const topo = posicao.y + MARGEM_SOMBRA + 20;
  const esquerda = posicao.x + MARGEM_SOMBRA + 20;
  const direita = posicao.x + MARGEM_SOMBRA + LARGURA_WIDGET - 20;
  return pontoEstaEmAlgumaTela(esquerda, topo) && pontoEstaEmAlgumaTela(direita, topo);
}

function posicaoInicial() {
  return posicaoEstaVisivel(configuracoes.posicao) ? configuracoes.posicao : posicaoPadrao();
}

function moverPara(x, y) {
  if (!janela || janela.isDestroyed()) return;
  janela.setBounds({ x: Math.round(x), y: Math.round(y), width: LARGURA_JANELA, height: alturaJanela });
}

function salvarPosicao() {
  if (!janela || janela.isDestroyed()) return;
  const [x, y] = janela.getPosition();
  configuracoes.posicao = { x, y };
  salvarConfiguracoes();
}

function salvarPosicaoComAtraso() {
  clearTimeout(relogioSalvarPosicao);
  relogioSalvarPosicao = setTimeout(salvarPosicao, 400);
}

// Se um monitor for desconectado e o widget ficar fora da tela, volta ao canto
function garantirQueEstaVisivel() {
  if (!janela || janela.isDestroyed()) return;
  const [x, y] = janela.getPosition();
  if (!posicaoEstaVisivel({ x, y })) {
    const p = posicaoPadrao();
    moverPara(p.x, p.y);
    salvarPosicao();
  }
}

// ---------------- Janela ----------------
function criarJanela() {
  const { x, y } = posicaoInicial();
  janela = new BrowserWindow({
    x,
    y,
    width: LARGURA_JANELA,
    height: alturaJanela,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    darkTheme: true,
    hasShadow: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: configuracoes.fixado === true,
    show: false,
    title: 'Agenda Glass',
    icon: path.join(__dirname, 'assets', 'icone.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  janela.setMenu(null);
  // No Mac, aparece em todas as mesas (Spaces), inclusive sobre apps em tela cheia
  if (NO_MAC) janela.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  janela.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // Mostra sem "roubar" o foco do que você estiver fazendo
  janela.once('ready-to-show', () => janela.showInactive());

  janela.on('moved', salvarPosicaoComAtraso);

  // Fechar (Alt+F4) só esconde; para sair de verdade, use "Sair" na bandeja
  janela.on('close', (evento) => {
    if (!saindo) {
      evento.preventDefault();
      janela.hide();
    }
  });

  // Segurança: a tela nunca abre outras janelas nem navega para fora
  janela.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  janela.webContents.on('will-navigate', (evento) => evento.preventDefault());
}

function mostrarJanela() {
  if (!janela || janela.isDestroyed()) return;
  garantirQueEstaVisivel();
  janela.show();
}

// Mostra o widget já com o formulário de novo evento aberto (e com foco, para digitar)
function abrirNovoEvento() {
  if (!janela || janela.isDestroyed()) return;
  mostrarJanela();
  janela.focus();
  enviar('popup:novo-evento');
}

function alternarJanela() {
  if (!janela || janela.isDestroyed()) return;
  if (janela.isVisible()) janela.hide();
  else mostrarJanela();
}

function ajustarAltura(alturaDoConteudo) {
  if (!janela || janela.isDestroyed()) return;
  const altura = Math.min(Math.max(Math.ceil(Number(alturaDoConteudo) || 0), 60), ALTURA_MAXIMA);
  const nova = altura + MARGEM_SOMBRA * 2;
  if (nova === alturaJanela) return;
  alturaJanela = nova;
  const [x, y] = janela.getPosition();
  moverPara(x, y);
}

// ---------------- Arrastar com o mouse ----------------
// Enquanto o botão está pressionado, a janela acompanha o cursor.
function iniciarArraste() {
  if (!janela || janela.isDestroyed() || arraste) return;
  const cursor = screen.getCursorScreenPoint();
  const [x, y] = janela.getPosition();
  arraste = { dx: cursor.x - x, dy: cursor.y - y };
  arraste.relogio = setInterval(() => {
    if (!arraste) return;
    const ponto = screen.getCursorScreenPoint();
    moverPara(ponto.x - arraste.dx, ponto.y - arraste.dy);
  }, 16);
}

function finalizarArraste() {
  if (!arraste) return;
  clearInterval(arraste.relogio);
  arraste = null;
  garantirQueEstaVisivel();
  salvarPosicao();
}

// ---------------- Iniciar com o Windows ----------------
function opcoesDeInicializacao() {
  // Na versão pronta, abre o próprio .exe. No modo "npm start",
  // abre o Electron apontando para a pasta do projeto.
  if (app.isPackaged) return { path: process.execPath, args: [] };
  return { path: process.execPath, args: [path.resolve(app.getAppPath())] };
}

function aplicarInicioAutomatico(ligar) {
  try {
    app.setLoginItemSettings({ openAtLogin: ligar, ...opcoesDeInicializacao() });
  } catch (erro) {
    console.error('Não foi possível ajustar a inicialização com o Windows:', erro);
  }
}

function definirInicioAutomatico(ligar) {
  configuracoes.iniciarComWindows = Boolean(ligar);
  salvarConfiguracoes();
  aplicarInicioAutomatico(configuracoes.iniciarComWindows);
  atualizarMenuDaBandeja();
}

// Atalho no menu Iniciar: o Windows exige isso para mostrar notificações.
// Também deixa o Agenda Glass fácil de achar pela busca do Iniciar.
function criarAtalhoNoIniciar() {
  if (process.platform !== 'win32' || !app.isPackaged) return;
  try {
    const pasta = path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs');
    shell.writeShortcutLink(path.join(pasta, 'Agenda Glass.lnk'), 'create', {
      target: process.execPath,
      cwd: path.dirname(process.execPath),
      appUserModelId: ID_DO_APP,
      icon: process.execPath,
      iconIndex: 0,
      description: 'Agenda Glass',
    });
  } catch (erro) {
    console.error('Não foi possível criar o atalho no menu Iniciar:', erro);
  }
}

// ---------------- Atualização automática do app ----------------
// Quando os arquivos do widget (pasta resources\app) mudam, o app
// reinicia sozinho alguns segundos depois, já com a versão nova.
function vigiarAtualizacoes() {
  if (!app.isPackaged) return;
  const pastaDoApp = path.join(process.resourcesPath, 'app');
  let relogio = null;
  try {
    fs.watch(pastaDoApp, { recursive: true }, (_tipo, arquivo) => {
      if (!arquivo || !/\.(js|html|css|json|png|ico)$/i.test(String(arquivo))) return;
      clearTimeout(relogio);
      relogio = setTimeout(() => {
        saindo = true;
        app.relaunch();
        app.exit(0);
      }, 3000);
    });
  } catch (erro) {
    console.error('Não foi possível vigiar atualizações:', erro);
  }
}

// ---------------- Bandeja do sistema ----------------
function criarBandeja() {
  // No Mac, um ícone "template" (preto), que o macOS pinta conforme o tema da barra de menus
  const iconeBandeja = process.platform === 'win32' ? 'icone.ico' : NO_MAC ? 'bandejaTemplate.png' : 'bandeja.png';
  bandeja = new Tray(path.join(__dirname, 'assets', iconeBandeja));
  bandeja.setToolTip('Agenda Glass');
  bandeja.on('click', alternarJanela);
  // No Mac, o clique mostra/esconde o widget e o clique direito abre o menu
  if (NO_MAC) bandeja.on('right-click', () => bandeja.popUpContextMenu(menuDaBandeja));
  atualizarMenuDaBandeja();
}

function mudarLembretes(mudancas) {
  Object.assign(lembretes(), mudancas);
  salvarConfiguracoes();
  atualizarMenuDaBandeja();
  enviarLembretes();
}

function atualizarMenuDaBandeja() {
  if (!bandeja) return;
  const l = lembretes();
  menuDaBandeja = Menu.buildFromTemplate([
    { label: t('menu.mostrar'), click: alternarJanela },
    { label: t('menu.criar'), accelerator: ATALHO_CRIAR, click: abrirNovoEvento },
    { label: t('menu.atualizar'), click: () => atualizarTudo() },
    { type: 'separator' },
    {
      label: t('menu.lembretes'),
      submenu: [
        { label: t('menu.ativar-lembretes'), type: 'checkbox', checked: l.ativo, click: (item) => mudarLembretes({ ativo: item.checked }) },
        { type: 'separator' },
        { label: t('menu.todos'), type: 'radio', checked: l.modo === 'todos', enabled: l.ativo, click: () => mudarLembretes({ modo: 'todos' }) },
        { label: t('menu.marcados'), type: 'radio', checked: l.modo === 'marcados', enabled: l.ativo, click: () => mudarLembretes({ modo: 'marcados' }) },
        { label: t('menu.google'), type: 'radio', checked: l.modo === 'google', enabled: l.ativo, click: () => mudarLembretes({ modo: 'google' }) },
        { type: 'separator' },
        {
          label: t('menu.antecedencia', { m: l.padrao }),
          enabled: l.ativo,
          submenu: PRESETS_LEMBRETE.map((m) => ({
            label: t('menu.minutos-antes', { m }),
            type: 'radio',
            checked: l.padrao === m,
            click: () => mudarLembretes({ padrao: m }),
          })),
        },
        { type: 'separator' },
        { label: t('menu.testar'), click: testarNotificacao },
      ],
    },
    {
      label: t('menu.iniciar-windows'),
      type: 'checkbox',
      checked: configuracoes.iniciarComWindows !== false,
      click: (item) => definirInicioAutomatico(item.checked),
    },
    {
      label: t('menu.idioma'),
      submenu: [
        { label: t('menu.idioma-auto'), type: 'radio', checked: !['pt', 'en'].includes(configuracoes.idioma), click: () => mudarIdioma('auto') },
        { label: 'English', type: 'radio', checked: configuracoes.idioma === 'en', click: () => mudarIdioma('en') },
        { label: 'Português', type: 'radio', checked: configuracoes.idioma === 'pt', click: () => mudarIdioma('pt') },
      ],
    },
    {
      label: t('menu.conta'),
      submenu: [
        { label: t('conectar-de-novo'), click: () => conectarGoogle() },
        { label: t('menu.trocar-chaves'), click: trocarChaves },
      ],
    },
    { type: 'separator' },
    { label: t('menu.sair'), click: sair },
  ]);
  // No Windows, o menu abre no clique direito sozinho; no Mac, ele é aberto pelo 'right-click'
  if (!NO_MAC) bandeja.setContextMenu(menuDaBandeja);
}

function sair() {
  saindo = true;
  app.quit();
}

// ---------------- Atalho ----------------
function registrarAtalhos() {
  for (const [atalho, acao] of [[ATALHO_CRIAR, abrirNovoEvento]]) {
    try {
      if (!globalShortcut.register(atalho, acao)) {
        console.warn(`O atalho ${atalho} já é usado por outro programa.`);
      }
    } catch (erro) {
      console.warn('Não foi possível registrar o atalho:', erro);
    }
  }
}

// ---------------- Links ----------------
function abrirLink(id) {
  if (id === 'guia') {
    const pasta = app.isPackaged ? path.dirname(process.execPath) : __dirname;
    const nome = t.idioma === 'pt' ? 'LEIA-ME.html' : 'README.html';
    const guia = fs.existsSync(path.join(pasta, nome)) ? nome : 'LEIA-ME.html';
    shell.openPath(path.join(pasta, guia));
    return;
  }
  if (LINKS[id]) shell.openExternal(LINKS[id]);
}

// Só abre endereços do próprio Google (os links vêm da API do Google)
function abrirEnderecoDoGoogle(endereco) {
  try {
    const url = new URL(endereco);
    const confiavel = url.protocol === 'https:'
      && (url.hostname === 'google.com' || url.hostname.endsWith('.google.com'));
    if (confiavel) shell.openExternal(url.toString());
  } catch {
    /* endereço inválido: ignora */
  }
}

// ---------------- Agenda ----------------
function enviar(canal, dados) {
  if (janela && !janela.isDestroyed()) janela.webContents.send(canal, dados);
}

function definirEstado(mudancas) {
  estado = { ...estado, ...mudancas };
  enviar('agenda:estado', estado);
}

function definirEstadoTarefas(mudancas) {
  estadoTarefas = { ...estadoTarefas, ...mudancas };
  enviar('tarefas:estado', estadoTarefas);
}

function caminhosDoArquivoEnv() {
  if (app.isPackaged) {
    return [
      path.join(process.resourcesPath, '.env'),
      path.join(path.dirname(process.execPath), '.env'),
      path.join(app.getPath('userData'), '.env'),
    ];
  }
  return [path.join(__dirname, '.env')];
}

function prepararCliente() {
  if (cliente) return true;
  // 1º o arquivo .env; 2º as chaves coladas na tela do widget (criptografadas)
  const credenciais = carregarCredenciais(caminhosDoArquivoEnv()) || lerChavesCriptografadas(app.getPath('userData'));
  if (!credenciais) {
    definirEstado({ status: 'erro', erro: 'configuracao' });
    return false;
  }
  cliente = new ClienteAgenda({ ...credenciais, pastaDados: app.getPath('userData') });
  return true;
}

function trocarChaves() {
  cancelarLoginAberto();
  apagarChavesCriptografadas(app.getPath('userData'));
  if (cliente) cliente.desconectar();
  cliente = null;
  definirEstado({ status: 'erro', erro: 'configuracao', eventos: [] });
  mostrarJanela();
}

function agendarNovaTentativa() {
  clearTimeout(relogioNovaTentativa);
  relogioNovaTentativa = setTimeout(() => atualizarTudo(), 30 * 1000);
}

function cancelarLoginAberto() {
  sessaoDeLogin += 1; // invalida a tentativa anterior
  if (cliente) cliente.cancelarLogin();
  autorizando = false;
}

function cancelarConexao() {
  cancelarLoginAberto();
  definirEstado({ status: 'erro', erro: 'conectar', eventos: [] });
}

// Sempre começa uma tentativa nova. Se já havia uma aberta (página do
// Google travada, por exemplo), ela é cancelada antes.
async function conectarGoogle() {
  if (!prepararCliente()) return;
  if (autorizando) cliente.cancelarLogin();
  const sessao = ++sessaoDeLogin;
  autorizando = true;
  definirEstado({ status: 'autorizando', erro: null });
  try {
    await cliente.autorizar((url) => shell.openExternal(url));
    if (sessao !== sessaoDeLogin) return;
    autorizando = false;
    await atualizarTudo();
  } catch (erro) {
    if (sessao !== sessaoDeLogin) return; // tentativa antiga, ignora
    autorizando = false;
    console.error('Login no Google não concluído:', erro.message);
    let tipo = 'conectar';
    if (['configuracao', 'acesso-negado', 'escopo'].includes(erro.tipo)) tipo = erro.tipo;
    else if (erro.tipo === 'rede') tipo = 'rede-login';
    definirEstado({ status: 'erro', erro: tipo });
  }
}

async function atualizarAgenda() {
  if (!prepararCliente()) return;
  if (autorizando || buscando) return;
  if (!cliente.temAutorizacao()) {
    definirEstado({ status: 'erro', erro: 'conectar', eventos: [] });
    return;
  }

  buscando = true;
  clearTimeout(relogioNovaTentativa);
  if (estado.status !== 'ok') definirEstado({ status: 'carregando', erro: null });

  try {
    const eventos = await cliente.buscarEventos();
    definirEstado({
      status: 'ok',
      erro: null,
      eventos,
      atualizadoEm: Date.now(),
      calendarios: cliente.calendariosEditaveis,
      podeEditar: cliente.temEdicaoDaAgenda(),
    });
    limparLembretesAntigos(eventos);
    verificarLembretes();
  } catch (erro) {
    console.error('Falha ao buscar a agenda:', erro.message);
    if (erro.tipo === 'autorizacao') {
      definirEstado({ status: 'erro', erro: 'conectar', eventos: [] });
    } else if (estado.status === 'ok' && erro.tipo === 'rede') {
      // Já temos eventos na tela: mantém e tenta de novo em 30 s
      agendarNovaTentativa();
    } else {
      const tipo = ['configuracao', 'api', 'rede', 'escopo'].includes(erro.tipo) ? erro.tipo : 'geral';
      definirEstado({ status: 'erro', erro: tipo });
      if (tipo === 'rede' || tipo === 'geral') agendarNovaTentativa();
    }
  } finally {
    buscando = false;
  }
}

async function atualizarTarefas() {
  if (!cliente || !cliente.temAutorizacao() || autorizando || buscandoTarefas) return;
  if (!cliente.temTarefas()) {
    definirEstadoTarefas({ status: 'erro', erro: 'permissao', tarefas: [] });
    return;
  }
  buscandoTarefas = true;
  if (estadoTarefas.status !== 'ok') definirEstadoTarefas({ status: 'carregando', erro: null });
  try {
    const tarefas = await cliente.buscarTarefas();
    definirEstadoTarefas({ status: 'ok', erro: null, tarefas, listas: cliente.listasDeTarefas });
  } catch (erro) {
    console.error('Falha ao buscar as tarefas:', erro.message);
    if (estadoTarefas.status === 'ok' && erro.tipo === 'rede') return;
    let tipo = 'geral';
    if (erro.tipo === 'api') tipo = 'api-tarefas';
    else if (erro.tipo === 'escopo') tipo = 'permissao';
    else if (erro.tipo === 'rede') tipo = 'rede';
    else if (erro.tipo === 'autorizacao') tipo = 'permissao';
    definirEstadoTarefas({ status: 'erro', erro: tipo });
  } finally {
    buscandoTarefas = false;
  }
}

async function atualizarTudo() {
  await atualizarAgenda();
  await atualizarTarefas();
}

async function concluirTarefa(listaId, tarefaId) {
  if (!cliente) return { ok: false };
  try {
    await cliente.concluirTarefa(String(listaId), String(tarefaId));
    definirEstadoTarefas({ tarefas: estadoTarefas.tarefas.filter((t) => t.id !== tarefaId) });
    return { ok: true };
  } catch (erro) {
    console.error('Falha ao concluir a tarefa:', erro.message);
    return { ok: false };
  }
}

// ---------------- Criar, editar e excluir (pedidos da tela) ----------------
const DATA_VALIDA = /^\d{4}-\d{2}-\d{2}$/;
const HORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/;

function texto(valor, limite) {
  return typeof valor === 'string' ? valor.trim().slice(0, limite) : '';
}

// Transforma o erro do Google numa resposta simples para a tela
function respostaDeErro(erro, acao) {
  console.error(`Falha ao ${acao}:`, erro && erro.message);
  const tipo = erro && erro.tipo;
  if (['escopo', 'rede', 'api', 'sem-acesso'].includes(tipo)) return { ok: false, erro: tipo };
  if (tipo === 'autorizacao') {
    definirEstado({ status: 'erro', erro: 'conectar', eventos: [] });
    return { ok: false, erro: 'escopo' };
  }
  return { ok: false, erro: 'geral' };
}

async function criarEvento(dados = {}) {
  if (!cliente || !cliente.temAutorizacao()) return { ok: false, erro: 'escopo' };
  const titulo = texto(dados.titulo, 1000);
  const diaInteiro = dados.diaInteiro === true;
  const data = texto(dados.data, 10);
  const dataFim = texto(dados.dataFim, 10) || data;
  const horaInicio = texto(dados.horaInicio, 5);
  const horaFim = texto(dados.horaFim, 5);
  const calendarioId = texto(dados.calendarioId, 500);
  const descricao = texto(dados.descricao, 8000);

  if (!titulo || !DATA_VALIDA.test(data) || !DATA_VALIDA.test(dataFim)) return { ok: false, erro: 'invalido' };
  if (!diaInteiro && (!HORA_VALIDA.test(horaInicio) || !HORA_VALIDA.test(horaFim))) return { ok: false, erro: 'invalido' };
  const inicio = `${data}T${diaInteiro ? '00:00' : horaInicio}`;
  const fim = `${dataFim}T${diaInteiro ? '00:00' : horaFim}`;
  if (diaInteiro ? fim < inicio : fim <= inicio) return { ok: false, erro: 'fim-antes' };
  const calendarios = cliente.calendariosEditaveis || [];
  if (calendarioId && !calendarios.some((c) => c.id === calendarioId)) return { ok: false, erro: 'invalido' };

  try {
    await cliente.criarEvento({
      titulo, diaInteiro, data, dataFim, horaInicio, horaFim, descricao,
      calendarioId: calendarioId || (calendarios[0] && calendarios[0].id) || 'primary',
    });
  } catch (erro) {
    return respostaDeErro(erro, 'criar o evento');
  }
  await atualizarAgenda();
  return { ok: true };
}

async function excluirEvento(id) {
  const ev = (estado.eventos || []).find((e) => e.id === id);
  if (!cliente || !ev) return { ok: false, erro: 'geral' };
  if (!ev.editavel) return { ok: false, erro: 'sem-acesso' };
  try {
    await cliente.excluirEvento(ev.calendarioId, ev.eventoId);
  } catch (erro) {
    return respostaDeErro(erro, 'excluir o evento');
  }
  definirEstado({ eventos: estado.eventos.filter((e) => e.id !== id) });
  atualizarAgenda();
  return { ok: true };
}

function dadosDaTarefa(dados = {}) {
  const titulo = texto(dados.titulo, 1024);
  const notas = texto(dados.notas, 8000);
  const prazo = texto(dados.prazo, 10) || null;
  if (!titulo || (prazo && !DATA_VALIDA.test(prazo))) return null;
  return { titulo, notas, prazo };
}

async function criarTarefa(listaId, dados) {
  const tarefa = dadosDaTarefa(dados);
  if (!cliente || !tarefa) return { ok: false, erro: 'invalido' };
  const listas = estadoTarefas.listas || [];
  const lista = listas.find((l) => l.id === listaId) || listas[0];
  if (!lista) return { ok: false, erro: 'geral' };
  try {
    await cliente.criarTarefa(lista.id, tarefa);
  } catch (erro) {
    return respostaDeErro(erro, 'criar a tarefa');
  }
  await atualizarTarefas();
  return { ok: true };
}

async function editarTarefa(listaId, tarefaId, dados) {
  const tarefa = dadosDaTarefa(dados);
  const existe = estadoTarefas.tarefas.some((x) => x.id === tarefaId && x.listaId === listaId);
  if (!cliente || !tarefa || !existe) return { ok: false, erro: 'invalido' };
  try {
    await cliente.editarTarefa(listaId, tarefaId, tarefa);
  } catch (erro) {
    return respostaDeErro(erro, 'editar a tarefa');
  }
  definirEstadoTarefas({
    tarefas: estadoTarefas.tarefas.map((x) => (x.id === tarefaId ? { ...x, ...tarefa } : x)),
  });
  atualizarTarefas();
  return { ok: true };
}

async function excluirTarefa(listaId, tarefaId) {
  const existe = estadoTarefas.tarefas.some((x) => x.id === tarefaId && x.listaId === listaId);
  if (!cliente || !existe) return { ok: false, erro: 'geral' };
  try {
    await cliente.excluirTarefa(listaId, tarefaId);
  } catch (erro) {
    return respostaDeErro(erro, 'excluir a tarefa');
  }
  // Subtarefas somem junto com a tarefa principal no Google
  definirEstadoTarefas({ tarefas: estadoTarefas.tarefas.filter((x) => x.id !== tarefaId && x.pai !== tarefaId) });
  atualizarTarefas();
  return { ok: true };
}

function iniciarAgenda() {
  if (!prepararCliente()) return;
  if (cliente.temAutorizacao()) atualizarTudo();
  else conectarGoogle(); // primeira vez: abre o navegador para você autorizar
}

// ---------------- Lembretes ----------------
// Quais avisos (em minutos antes) valem para um evento
function minutosDoLembrete(ev) {
  const l = lembretes();
  if (!l.ativo || ev.diaInteiro) return [];
  const escolhido = l.porEvento[ev.id];
  if (escolhido === 0) return []; // desligado só para este evento
  if (Number.isInteger(escolhido) && escolhido > 0) return [escolhido];
  if (l.modo === 'todos') return [l.padrao];
  if (l.modo === 'google') return (ev.lembretesGoogle || []).filter((m) => m >= 0);
  return [];
}

function textoAntecedencia(minutos) {
  if (minutos <= 0) return t('aviso.agora');
  if (minutos < 60) return t('aviso.min', { m: minutos });
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return m ? t('aviso.h-min', { h, m }) : t('aviso.h', { h });
}

// Hora no fuso do computador: 14:30 (pt) ou 2:30 PM (en)
function horaDe(instante) {
  return new Intl.DateTimeFormat(t.local, t.idioma === 'pt'
    ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
    : { hour: 'numeric', minute: '2-digit', hour12: true }).format(instante);
}

function notificar(titulo, corpo, link) {
  if (!Notification.isSupported()) return;
  const aviso = new Notification({
    title: titulo,
    body: corpo,
    icon: path.join(__dirname, 'assets', 'icone.png'),
  });
  aviso.on('click', () => {
    if (link) abrirEnderecoDoGoogle(link);
    else mostrarJanela();
  });
  aviso.show();
}

function testarNotificacao() {
  notificar('Agenda Glass', t('aviso.teste'), null);
}

// Roda a cada 20 segundos: avisa o que estiver na hora
function verificarLembretes() {
  const l = lembretes();
  if (!l.ativo || estado.status !== 'ok') return;
  const agora = Date.now();
  let mudou = false;

  for (const ev of estado.eventos || []) {
    const inicio = Date.parse(ev.inicio);
    if (!Number.isFinite(inicio) || inicio + 60 * 1000 < agora) continue;
    for (const minutos of minutosDoLembrete(ev)) {
      const momento = inicio - minutos * 60 * 1000;
      // Só avisa dentro de uma janela de 5 minutos (evita avisos velhos ao ligar o PC)
      if (agora < momento || agora > momento + 5 * 60 * 1000) continue;
      const chave = `${ev.id}|${ev.inicio}|${minutos}`;
      if (l.avisados[chave]) continue;
      l.avisados[chave] = agora;
      mudou = true;
      notificar(ev.titulo, `${horaDe(inicio)} · ${textoAntecedencia(Math.round((inicio - agora) / 60000))}`, ev.link);
    }
  }

  // Esquece avisos com mais de 2 dias
  for (const [chave, quando] of Object.entries(l.avisados)) {
    if (agora - quando > 2 * 24 * 60 * 60 * 1000) {
      delete l.avisados[chave];
      mudou = true;
    }
  }
  if (mudou) salvarConfiguracoes();
}

// Apaga escolhas de eventos que já não existem (a lista é refeita a cada busca)
function limparLembretesAntigos(eventos) {
  const l = lembretes();
  const ids = new Set(eventos.map((ev) => ev.id));
  let mudou = false;
  for (const id of Object.keys(l.porEvento)) {
    if (!ids.has(id)) {
      delete l.porEvento[id];
      mudou = true;
    }
  }
  if (mudou) {
    salvarConfiguracoes();
    enviarLembretes();
  }
}

function resumoDosLembretes() {
  const l = lembretes();
  return { ativo: l.ativo, modo: l.modo, padrao: l.padrao, porEvento: l.porEvento, presets: PRESETS_LEMBRETE };
}

function enviarLembretes() {
  enviar('lembretes:estado', resumoDosLembretes());
}

// valor: número de minutos; 0 = desligar para este evento; null = voltar ao padrão
function definirLembrete(id, valor) {
  const l = lembretes();
  const evento = (estado.eventos || []).find((ev) => ev.id === id);
  if (!evento) return;
  if (valor === null) delete l.porEvento[id];
  else {
    const minutos = Math.round(Number(valor));
    if (!Number.isFinite(minutos) || minutos < 0 || minutos > 7 * 24 * 60) return;
    l.porEvento[id] = minutos;
  }
  salvarConfiguracoes();
  enviarLembretes();
  verificarLembretes();
}

// ---------------- Comunicação com a tela ----------------
function registrarCanais() {
  ipcMain.handle('agenda:obter', () => estado);
  ipcMain.handle('tarefas:obter', () => estadoTarefas);
  ipcMain.handle('lembretes:obter', () => resumoDosLembretes());
  ipcMain.handle('idioma:obter', () => t.idioma);

  ipcMain.on('agenda:atualizar', () => {
    if (estado.erro === 'configuracao') {
      cliente = null; // relê as chaves
      iniciarAgenda();
    } else if (['conectar', 'rede-login', 'acesso-negado', 'escopo'].includes(estado.erro)) {
      conectarGoogle();
    } else {
      atualizarTudo();
    }
  });
  ipcMain.on('agenda:conectar', () => conectarGoogle());
  ipcMain.on('agenda:cancelar', () => cancelarConexao());
  ipcMain.on('tarefas:atualizar', () => atualizarTarefas());
  ipcMain.handle('tarefa:concluir', (_evento, listaId, tarefaId) => concluirTarefa(listaId, tarefaId));
  ipcMain.handle('tarefa:criar', (_evento, listaId, dados) => criarTarefa(String(listaId), dados));
  ipcMain.handle('tarefa:editar', (_evento, listaId, tarefaId, dados) => editarTarefa(String(listaId), String(tarefaId), dados));
  ipcMain.handle('tarefa:excluir', (_evento, listaId, tarefaId) => excluirTarefa(String(listaId), String(tarefaId)));
  ipcMain.handle('evento:criar', (_evento, dados) => criarEvento(dados));
  ipcMain.handle('evento:excluir', (_evento, id) => excluirEvento(String(id)));
  ipcMain.on('tarefa:abrir', (_evento, tarefaId) => {
    const tarefa = estadoTarefas.tarefas.find((t) => t.id === tarefaId);
    if (tarefa && tarefa.link) abrirEnderecoDoGoogle(tarefa.link);
  });

  ipcMain.on('evento:abrir', (_evento, id) => {
    const ev = (estado.eventos || []).find((e) => e.id === id);
    if (ev && ev.link) abrirEnderecoDoGoogle(ev.link);
    else abrirLink('agenda');
  });
  ipcMain.on('lembrete:definir', (_evento, id, valor) => definirLembrete(String(id), valor));

  // Chaves do Google coladas na tela do widget
  ipcMain.handle('chaves:salvar', (_evento, chaves) => {
    const resultado = salvarChavesCriptografadas(app.getPath('userData'), chaves);
    if (resultado.ok) {
      cliente = null; // recria o cliente com as chaves novas
      iniciarAgenda();
    }
    return { ok: resultado.ok, codigo: resultado.codigo };
  });
  ipcMain.on('link:abrir', (_evento, id) => abrirLink(String(id)));

  ipcMain.handle('janela:obterFixado', () => configuracoes.fixado === true);
  ipcMain.on('janela:fixar', (_evento, valor) => {
    configuracoes.fixado = valor === true;
    if (janela && !janela.isDestroyed()) janela.setAlwaysOnTop(configuracoes.fixado);
    salvarConfiguracoes();
  });
  ipcMain.on('janela:altura', (_evento, altura) => ajustarAltura(altura));
  ipcMain.on('arraste:inicio', iniciarArraste);
  ipcMain.on('arraste:fim', finalizarArraste);
}

// ---------------- Início do app ----------------
function iniciar() {
  // Visual Grafite: sempre no modo escuro, mesmo com o Windows no tema claro
  nativeTheme.themeSource = 'dark';

  configuracoes = lerConfiguracoes();
  delete configuracoes.tema; // os temas foram removidos
  lembretes();
  aplicarIdioma();

  // Na primeira vez, liga a inicialização com o Windows
  if (configuracoes.iniciarComWindows === undefined) configuracoes.iniciarComWindows = true;
  salvarConfiguracoes();
  aplicarInicioAutomatico(configuracoes.iniciarComWindows);
  criarAtalhoNoIniciar();

  registrarCanais();
  criarJanela();
  criarBandeja();
  registrarAtalhos();
  vigiarAtualizacoes();

  // Atualização automática da agenda e checagem dos lembretes
  setInterval(() => atualizarTudo(), INTERVALO_ATUALIZACAO);
  setInterval(verificarLembretes, 20 * 1000);
  powerMonitor.on('resume', () => setTimeout(() => atualizarTudo(), 5000));
  powerMonitor.on('unlock-screen', () => setTimeout(() => atualizarTudo(), 2000));

  // Monitores conectados/desconectados
  screen.on('display-removed', garantirQueEstaVisivel);
  screen.on('display-metrics-changed', garantirQueEstaVisivel);

  iniciarAgenda();
}

if (process.platform === 'win32') app.setAppUserModelId(ID_DO_APP);
// No Mac, o widget mora só na barra de menus (sem ícone no Dock)
if (NO_MAC && app.dock) app.dock.hide();

// Garante que só exista um widget aberto por vez
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', mostrarJanela);
  app.whenReady().then(iniciar);
  app.on('before-quit', () => { saindo = true; });
  app.on('will-quit', () => globalShortcut.unregisterAll());
  // O app continua rodando na bandeja mesmo sem janela visível
  app.on('window-all-closed', () => {});
}

// Só para os testes automáticos (não muda nada no uso normal)
if (process.env.AGENDA_GLASS_TESTE) {
  module.exports = {
    _teste: {
      minutosDoLembrete, verificarLembretes, definirLembrete, limparLembretesAntigos, lembretes,
      definirEstado: (e) => { estado = { ...estado, ...e }; },
      config: () => configuracoes,
    },
  };
}
