// =============================================================
// calendar.js — conexão com o Google Calendar
// -------------------------------------------------------------
// O que este arquivo faz:
//   1. Lê o client ID e o client secret do arquivo .env
//   2. Faz o login no Google (OAuth 2.0 para "app para computador"),
//      abrindo o navegador na primeira vez
//   3. Guarda o token CRIPTOGRAFADO com o safeStorage do Electron
//      (no Windows ele usa a proteção da sua conta de usuário)
//   4. Busca os eventos de todos os calendários visíveis
//   5. Cria e exclui eventos (só quando você pede, pelo widget)
//   6. Busca, cria, edita, conclui e exclui tarefas do Google Tasks
// =============================================================
'use strict';

const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { net, safeStorage } = require('electron');

const ESCOPO_AGENDA = 'https://www.googleapis.com/auth/calendar.readonly';
// Permite criar e excluir eventos (logins antigos, só de leitura, não têm)
const ESCOPO_EVENTOS = 'https://www.googleapis.com/auth/calendar.events';
const ESCOPO_TAREFAS = 'https://www.googleapis.com/auth/tasks';
const URL_AUTORIZACAO = 'https://accounts.google.com/o/oauth2/v2/auth';
const URL_TOKEN = 'https://oauth2.googleapis.com/token';
const URL_API = 'https://www.googleapis.com/calendar/v3';
const URL_TAREFAS = 'https://tasks.googleapis.com/tasks/v1';
const FUSO = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; // fuso do computador
const DIAS_PROXIMOS = 14; // hoje + 14 dias
const TEMPO_LIMITE_REDE = 20 * 1000; // 20 segundos por requisição
const TEMPO_LIMITE_LOGIN = 10 * 60 * 1000; // 10 minutos para você autorizar no navegador

// Erro com um "tipo" simples, para a tela mostrar uma mensagem amigável.
// Tipos: 'configuracao', 'autorizacao', 'api', 'escopo', 'acesso-negado',
//        'rede', 'cancelado', 'geral'
class ErroAgenda extends Error {
  constructor(tipo, mensagem, extra = {}) {
    super(mensagem || tipo);
    this.tipo = tipo;
    Object.assign(this, extra);
  }
}

// -------------------------------------------------------------
// Leitura do arquivo .env (formato: NOME=valor, uma por linha)
// -------------------------------------------------------------
function lerArquivoEnv(caminho) {
  let texto;
  try {
    texto = fs.readFileSync(caminho, 'utf8');
  } catch {
    return null;
  }
  texto = texto.replace(/^﻿/, ''); // remove o "BOM" que o Bloco de Notas às vezes coloca
  const valores = {};
  for (const linhaOriginal of texto.split(/\r?\n/)) {
    const linha = linhaOriginal.trim();
    if (!linha || linha.startsWith('#')) continue;
    const posicao = linha.indexOf('=');
    if (posicao < 1) continue;
    const nome = linha.slice(0, posicao).trim();
    let valor = linha.slice(posicao + 1).trim();
    if ((valor.startsWith('"') && valor.endsWith('"')) || (valor.startsWith("'") && valor.endsWith("'"))) {
      valor = valor.slice(1, -1);
    }
    valores[nome] = valor;
  }
  return valores;
}

// Procura o .env nos caminhos indicados e devolve as credenciais (ou null)
function carregarCredenciais(caminhos) {
  for (const caminho of caminhos) {
    const valores = lerArquivoEnv(caminho);
    if (!valores) continue;
    const clientId = (valores.GOOGLE_CLIENT_ID || '').trim();
    const clientSecret = (valores.GOOGLE_CLIENT_SECRET || '').trim();
    const preenchido = clientId && clientSecret && !/COLE_AQUI|PASTE_HERE/.test(clientId + clientSecret);
    if (preenchido) return { clientId, clientSecret };
  }
  return null;
}

// -------------------------------------------------------------
// Chaves coladas na tela do widget (guardadas com criptografia)
// -------------------------------------------------------------
function arquivoDeChaves(pasta) {
  return path.join(pasta, 'google-chaves.bin');
}

function validarChaves({ clientId, clientSecret } = {}) {
  const id = String(clientId || '').trim();
  const segredo = String(clientSecret || '').trim();
  if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(id)) {
    return { ok: false, codigo: 'chaves.id-invalido' };
  }
  if (segredo.length < 10 || /\s/.test(segredo)) {
    return { ok: false, codigo: 'chaves.segredo-invalido' };
  }
  return { ok: true, clientId: id, clientSecret: segredo };
}

function salvarChavesCriptografadas(pasta, chaves) {
  const valido = validarChaves(chaves);
  if (!valido.ok) return valido;
  let disponivel = false;
  try {
    disponivel = safeStorage.isEncryptionAvailable();
  } catch {
    disponivel = false;
  }
  if (!disponivel) return { ok: false, codigo: 'chaves.sem-cripto' };
  try {
    fs.mkdirSync(pasta, { recursive: true });
    const conteudo = JSON.stringify({ clientId: valido.clientId, clientSecret: valido.clientSecret });
    fs.writeFileSync(arquivoDeChaves(pasta), safeStorage.encryptString(conteudo));
    return { ok: true };
  } catch {
    return { ok: false, codigo: 'chaves.erro' };
  }
}

function lerChavesCriptografadas(pasta) {
  try {
    if (!safeStorage.isEncryptionAvailable()) return null;
    const dados = JSON.parse(safeStorage.decryptString(fs.readFileSync(arquivoDeChaves(pasta))));
    const valido = validarChaves(dados);
    return valido.ok ? { clientId: valido.clientId, clientSecret: valido.clientSecret } : null;
  } catch {
    return null;
  }
}

function apagarChavesCriptografadas(pasta) {
  try {
    fs.unlinkSync(arquivoDeChaves(pasta));
  } catch {
    /* já não existia */
  }
}

// -------------------------------------------------------------
// Datas no fuso de São Paulo (datas no formato 'AAAA-MM-DD')
// -------------------------------------------------------------
const formatoData = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit',
});
const formatoPartes = new Intl.DateTimeFormat('en-US', {
  timeZone: FUSO, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
});

function dataNoFuso(instante) {
  return formatoData.format(instante); // ex.: '2026-12-03'
}

function adicionarDias(data, dias) {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

function diaDaSemana(data) {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay(); // 0 = domingo
}

// Diferença (em minutos) entre o horário de São Paulo e o UTC num instante
function deslocamentoMinutos(instante) {
  const p = {};
  for (const parte of formatoPartes.formatToParts(instante)) p[parte.type] = parte.value;
  const comoUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((comoUtc - instante.getTime()) / 60000);
}

// Meia-noite (00:00) de uma data em São Paulo, como instante real
function inicioDoDia(data) {
  const [a, m, d] = data.split('-').map(Number);
  const utc = Date.UTC(a, m - 1, d);
  let instante = utc - deslocamentoMinutos(new Date(utc)) * 60000;
  instante = utc - deslocamentoMinutos(new Date(instante)) * 60000;
  return new Date(instante);
}

// Segunda-feira da semana de uma data
function segundaDaSemana(data) {
  return adicionarDias(data, -((diaDaSemana(data) + 6) % 7));
}

// -------------------------------------------------------------
// Rede
// -------------------------------------------------------------
async function buscarComLimite(url, opcoes = {}) {
  const controle = new AbortController();
  const relogio = setTimeout(() => controle.abort(), TEMPO_LIMITE_REDE);
  try {
    return await net.fetch(url, { ...opcoes, signal: controle.signal });
  } catch (erro) {
    throw new ErroAgenda('rede', erro && erro.message);
  } finally {
    clearTimeout(relogio);
  }
}

function base64url(buffer) {
  return buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Textos que aparecem fora da tela do widget (página do login, "sem título").
// O main.js troca esta função pela do idioma escolhido.
let traduzir = (chave) => chave;
function definirTradutor(funcao) {
  if (typeof funcao === 'function') traduzir = funcao;
}

function escaparHtml(texto) {
  return String(texto).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function paginaDeResposta(sucesso) {
  const titulo = escaparHtml(traduzir(sucesso ? 'login.ok.titulo' : 'login.erro.titulo'));
  const texto = escaparHtml(traduzir(sucesso ? 'login.ok.texto' : 'login.erro.texto'));
  return `<!doctype html><html lang="${traduzir.local || 'en'}"><head><meta charset="utf-8"><title>Agenda Glass</title>
<style>body{margin:0;height:100vh;display:grid;place-items:center;font-family:"Segoe UI Variable Text","Segoe UI Variable","Segoe UI",sans-serif;
background:linear-gradient(135deg,#dfe9f7,#f4f0fb);color:#1c1d22}
.caixa{background:rgba(255,255,255,.6);border:1px solid rgba(255,255,255,.8);border-radius:16px;padding:32px 40px;
box-shadow:0 8px 32px rgba(0,0,0,.12);text-align:center;max-width:420px}h1{font-size:22px;margin:0 0 8px}p{margin:0;opacity:.75}</style>
</head><body><div class="caixa"><h1>${titulo}</h1><p>${texto}</p></div></body></html>`;
}

// -------------------------------------------------------------
// Cofre: guarda o token criptografado em disco (nunca em texto puro)
// -------------------------------------------------------------
class CofreDoToken {
  constructor(pasta) {
    this.arquivo = path.join(pasta, 'google-token.bin');
  }

  disponivel() {
    try {
      return safeStorage.isEncryptionAvailable();
    } catch {
      return false;
    }
  }

  ler() {
    if (!this.disponivel()) return null;
    try {
      const conteudo = fs.readFileSync(this.arquivo);
      return JSON.parse(safeStorage.decryptString(conteudo));
    } catch {
      return null;
    }
  }

  salvar(dados) {
    // Sem criptografia disponível, o token fica só na memória (nunca em texto puro)
    if (!this.disponivel()) return false;
    try {
      fs.mkdirSync(path.dirname(this.arquivo), { recursive: true });
      fs.writeFileSync(this.arquivo, safeStorage.encryptString(JSON.stringify(dados)));
      return true;
    } catch {
      return false;
    }
  }

  apagar() {
    try {
      fs.unlinkSync(this.arquivo);
    } catch {
      /* o arquivo já não existia */
    }
  }
}

// Você pode criar/excluir eventos neste calendário?
function podeEditar(calendario) {
  return calendario.accessRole === 'owner' || calendario.accessRole === 'writer';
}

// O Google Tasks guarda o prazo como meia-noite UTC da data
function prazoParaApi(data) {
  return data ? `${data}T00:00:00.000Z` : null;
}

// -------------------------------------------------------------
// Cliente do Google Calendar
// -------------------------------------------------------------
class ClienteAgenda {
  constructor({ clientId, clientSecret, pastaDados }) {
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.cofre = new CofreDoToken(pastaDados);
    this.token = this.cofre.ler();
    this.cores = null;
    this.urlDeLogin = null;
    this.calendariosEditaveis = [];
    this.listasDeTarefas = [];
  }

  temAutorizacao() {
    return Boolean(this.token && this.token.refresh_token);
  }

  // As tarefas exigem uma permissão a mais (logins antigos não têm)
  temTarefas() {
    return this.temAutorizacao() && String(this.token.escopos || '').includes(ESCOPO_TAREFAS);
  }

  // Criar e excluir eventos exige a permissão de edição da agenda
  temEdicaoDaAgenda() {
    return this.temAutorizacao()
      && String(this.token.escopos || '').split(/\s+/).includes(ESCOPO_EVENTOS);
  }

  desconectar() {
    this.token = null;
    this.cofre.apagar();
  }

  // Cancela a espera do login atual (a página do Google pode ficar aberta; é só fechar)
  cancelarLogin() {
    if (this.pararEspera) this.pararEspera('Login cancelado');
  }

  // Abre de novo a página de login, se ela ainda estiver aguardando
  reabrirLogin(abrirNoNavegador) {
    if (this.urlDeLogin) abrirNoNavegador(this.urlDeLogin);
  }

  // Login com o Google: abre o navegador e espera você autorizar.
  // Usa um "servidor" temporário só no seu computador (127.0.0.1)
  // para receber a resposta do Google, com PKCE para mais segurança.
  async autorizar(abrirNoNavegador) {
    const verificador = base64url(crypto.randomBytes(32));
    const desafio = base64url(crypto.createHash('sha256').update(verificador).digest());
    const estadoSecreto = base64url(crypto.randomBytes(16));

    const servidor = http.createServer();
    await new Promise((resolver, rejeitar) => {
      servidor.once('error', rejeitar);
      servidor.listen(0, '127.0.0.1', resolver);
    });
    const enderecoRetorno = `http://127.0.0.1:${servidor.address().port}`;

    this.urlDeLogin = `${URL_AUTORIZACAO}?${new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: enderecoRetorno,
      response_type: 'code',
      scope: `${ESCOPO_AGENDA} ${ESCOPO_EVENTOS} ${ESCOPO_TAREFAS}`,
      access_type: 'offline',
      include_granted_scopes: 'true',
      prompt: 'consent',
      code_challenge: desafio,
      code_challenge_method: 'S256',
      state: estadoSecreto,
    })}`;

    try {
      const codigo = await new Promise((resolver, rejeitar) => {
        const limite = setTimeout(() => rejeitar(new ErroAgenda('cancelado', 'Tempo esgotado')), TEMPO_LIMITE_LOGIN);
        // Permite cancelar a espera (botão Cancelar ou nova tentativa)
        this.pararEspera = (motivo) => {
          clearTimeout(limite);
          rejeitar(new ErroAgenda('cancelado', motivo));
        };

        servidor.on('request', (pedido, resposta) => {
          const url = new URL(pedido.url, enderecoRetorno);
          const erro = url.searchParams.get('error');
          const code = url.searchParams.get('code');
          if (url.pathname !== '/' || (!erro && !code)) {
            resposta.writeHead(404);
            resposta.end();
            return;
          }
          const ok = !erro && code && url.searchParams.get('state') === estadoSecreto;
          resposta.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          resposta.end(paginaDeResposta(ok));
          clearTimeout(limite);
          if (ok) resolver(code);
          else rejeitar(new ErroAgenda(erro === 'access_denied' ? 'acesso-negado' : 'cancelado', erro || 'Resposta inválida'));
        });

        abrirNoNavegador(this.urlDeLogin);
      });

      const dados = await this._pedirToken({
        code: codigo,
        client_id: this.clientId,
        client_secret: this.clientSecret,
        redirect_uri: enderecoRetorno,
        grant_type: 'authorization_code',
        code_verifier: verificador,
      });
      if (!dados.refresh_token) throw new ErroAgenda('autorizacao', 'O Google não enviou o token de atualização');
      // Na tela do Google dá para desmarcar permissões: a da agenda é obrigatória
      const escopos = String(dados.scope || '');
      if (escopos && !escopos.includes(ESCOPO_AGENDA)) {
        throw new ErroAgenda('escopo', 'A permissão da agenda foi desmarcada');
      }

      this.token = {
        refresh_token: dados.refresh_token,
        access_token: dados.access_token,
        escopos: escopos || ESCOPO_AGENDA,
        expira_em: Date.now() + (Number(dados.expires_in || 3600) - 60) * 1000,
      };
      this.cofre.salvar(this.token);
    } finally {
      this.urlDeLogin = null;
      this.pararEspera = null;
      servidor.close();
    }
  }

  async _pedirToken(parametros) {
    const resposta = await buscarComLimite(URL_TOKEN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(parametros).toString(),
    });
    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
      if (dados.error === 'invalid_client') throw new ErroAgenda('configuracao', dados.error);
      if (dados.error === 'invalid_grant' || dados.error === 'unauthorized_client') {
        throw new ErroAgenda('autorizacao', dados.error);
      }
      throw new ErroAgenda('geral', dados.error || `HTTP ${resposta.status}`);
    }
    return dados;
  }

  // Devolve um token de acesso válido (renova sozinho quando vence)
  async _tokenDeAcesso(forcarRenovacao = false) {
    if (!this.temAutorizacao()) throw new ErroAgenda('autorizacao', 'Sem autorização');
    if (!forcarRenovacao && this.token.access_token && Date.now() < this.token.expira_em) {
      return this.token.access_token;
    }
    try {
      const dados = await this._pedirToken({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        refresh_token: this.token.refresh_token,
        grant_type: 'refresh_token',
      });
      this.token = {
        ...this.token,
        access_token: dados.access_token,
        expira_em: Date.now() + (Number(dados.expires_in || 3600) - 60) * 1000,
      };
      if (dados.refresh_token) this.token.refresh_token = dados.refresh_token;
      if (dados.scope) this.token.escopos = String(dados.scope);
      this.cofre.salvar(this.token);
      return this.token.access_token;
    } catch (erro) {
      if (erro.tipo === 'autorizacao') this.desconectar(); // acesso revogado ou vencido
      throw erro;
    }
  }

  // Faz uma chamada à API do Google, renovando o token quando preciso
  async _chamar(url, { metodo = 'GET', corpo, servico = 'agenda' } = {}, tentativa = 0) {
    const token = await this._tokenDeAcesso(tentativa > 0);
    const opcoes = { method: metodo, headers: { Authorization: `Bearer ${token}` } };
    if (corpo !== undefined) {
      opcoes.headers['Content-Type'] = 'application/json';
      opcoes.body = JSON.stringify(corpo);
    }
    const resposta = await buscarComLimite(url, opcoes);

    if (resposta.status === 401) {
      if (tentativa === 0) return this._chamar(url, { metodo, corpo, servico }, 1);
      this.desconectar();
      throw new ErroAgenda('autorizacao', 'Acesso negado');
    }
    if (!resposta.ok) {
      const texto = await resposta.text().catch(() => '');
      if (resposta.status === 403 && /accessNotConfigured|SERVICE_DISABLED|has not been used/i.test(texto)) {
        throw new ErroAgenda('api', `API desativada (${servico})`, { servico });
      }
      if (resposta.status === 403 && /insufficient|SCOPE_INSUFFICIENT/i.test(texto)) {
        throw new ErroAgenda('escopo', `Sem permissão (${servico})`, { servico });
      }
      throw new ErroAgenda('geral', `HTTP ${resposta.status}`, { servico, status: resposta.status });
    }
    if (resposta.status === 204) return {};
    return resposta.json();
  }

  async _get(caminho, parametros) {
    const consulta = parametros ? `?${new URLSearchParams(parametros)}` : '';
    return this._chamar(`${URL_API}${caminho}${consulta}`);
  }

  async _todasAsPaginas(caminho, parametros) {
    const itens = [];
    let proximaPagina;
    for (let pagina = 0; pagina < 10; pagina++) {
      const dados = await this._get(caminho, proximaPagina ? { ...parametros, pageToken: proximaPagina } : parametros);
      itens.push(...(dados.items || []));
      proximaPagina = dados.nextPageToken;
      if (!proximaPagina) break;
    }
    return itens;
  }

  async _coresDosEventos() {
    if (this.cores) return this.cores;
    try {
      const dados = await this._get('/colors');
      this.cores = dados.event || {};
    } catch (erro) {
      if (erro.tipo === 'autorizacao') throw erro;
      return {}; // as cores são só um detalhe visual
    }
    return this.cores;
  }

  // Busca os eventos de hoje até +14 dias (o que já terminou é escondido na tela)
  async buscarEventos() {
    const hoje = dataNoFuso(new Date());
    const inicio = hoje;
    const fim = adicionarDias(hoje, DIAS_PROXIMOS + 1);

    const lista = await this._todasAsPaginas('/users/me/calendarList', { minAccessRole: 'reader' });
    const cores = await this._coresDosEventos();

    // "Visíveis" = calendários marcados na lista lateral do Google Agenda
    let calendarios = lista.filter((c) => c.selected && !c.hidden && !c.deleted);
    if (!calendarios.length) calendarios = lista.filter((c) => c.primary);

    // Calendários onde você pode criar eventos (o principal vem primeiro)
    this.calendariosEditaveis = lista
      .filter((c) => podeEditar(c) && !c.deleted && (c.primary || (c.selected && !c.hidden)))
      .sort((a, b) => Number(Boolean(b.primary)) - Number(Boolean(a.primary)))
      .map((c) => ({
        id: c.id,
        nome: c.summaryOverride || c.summary || c.id,
        cor: c.backgroundColor || null,
        principal: Boolean(c.primary),
      }));

    const parametros = {
      timeMin: inicioDoDia(inicio).toISOString(),
      timeMax: inicioDoDia(fim).toISOString(),
      singleEvents: 'true',
      orderBy: 'startTime',
      showDeleted: 'false',
      maxResults: '250',
      timeZone: FUSO,
    };

    const resultados = await Promise.allSettled(
      calendarios.map((calendario) =>
        this._todasAsPaginas(`/calendars/${encodeURIComponent(calendario.id)}/events`, parametros)
          .then((eventos) => ({ calendario, eventos })),
      ),
    );

    const falhas = resultados.filter((r) => r.status === 'rejected').map((r) => r.reason);
    const sucessos = resultados.filter((r) => r.status === 'fulfilled').map((r) => r.value);
    const falhaDeAutorizacao = falhas.find((e) => e && e.tipo === 'autorizacao');
    if (falhaDeAutorizacao) throw falhaDeAutorizacao;
    if (calendarios.length && !sucessos.length) throw falhas[0];

    const eventos = [];
    const jaVistos = new Set();
    for (const { calendario, eventos: itens } of sucessos) {
      for (const ev of itens) {
        if (ev.status === 'cancelled') continue; // ignora eventos cancelados
        if (!ev.start || !ev.end) continue;
        const eu = (ev.attendees || []).find((p) => p.self);
        if (eu && eu.responseStatus === 'declined') continue; // convites que você recusou

        const inicioEv = ev.start.dateTime || ev.start.date;
        const chave = `${ev.iCalUID || ev.id}|${inicioEv}`;
        if (jaVistos.has(chave)) continue; // mesmo evento em dois calendários
        jaVistos.add(chave);

        const corDoEvento = ev.colorId && cores[ev.colorId] && cores[ev.colorId].background;
        // Lembretes que você configurou no próprio Google Agenda (só os de notificação)
        const regras = ev.reminders && !ev.reminders.useDefault
          ? (ev.reminders.overrides || [])
          : (calendario.defaultReminders || []);
        const lembretesGoogle = [...new Set(regras
          .filter((r) => r.method === 'popup' && Number.isFinite(Number(r.minutes)))
          .map((r) => Number(r.minutes)))];
        eventos.push({
          id: `${calendario.id}|${ev.id}`,
          calendarioId: calendario.id,
          eventoId: ev.id,
          editavel: podeEditar(calendario),
          recorrente: Boolean(ev.recurringEventId),
          titulo: (ev.summary || '').trim() || traduzir('sem-titulo'),
          diaInteiro: Boolean(ev.start.date),
          inicio: inicioEv,
          fim: ev.end.dateTime || ev.end.date,
          cor: corDoEvento || calendario.backgroundColor || null,
          calendario: calendario.summaryOverride || calendario.summary || '',
          link: typeof ev.htmlLink === 'string' ? ev.htmlLink : null,
          lembretesGoogle,
        });
      }
    }

    eventos.sort((a, b) => {
      const ia = a.diaInteiro ? inicioDoDia(a.inicio).getTime() : Date.parse(a.inicio);
      const ib = b.diaInteiro ? inicioDoDia(b.inicio).getTime() : Date.parse(b.inicio);
      return ia - ib;
    });
    return eventos;
  }

  // Cria um evento. dados: { titulo, calendarioId, diaInteiro, data, horaInicio, horaFim, dataFim? }
  // (datas 'AAAA-MM-DD', horas 'HH:MM', no fuso do computador)
  async criarEvento(dados) {
    if (!this.temEdicaoDaAgenda()) throw new ErroAgenda('escopo', 'Sem permissão para criar eventos');
    const corpo = { summary: dados.titulo };
    if (dados.descricao) corpo.description = dados.descricao;
    if (dados.diaInteiro) {
      // Na API, a data final de um evento de dia inteiro é exclusiva
      corpo.start = { date: dados.data };
      corpo.end = { date: adicionarDias(dados.dataFim || dados.data, 1) };
    } else {
      corpo.start = { dateTime: `${dados.data}T${dados.horaInicio}:00`, timeZone: FUSO };
      corpo.end = { dateTime: `${dados.dataFim || dados.data}T${dados.horaFim}:00`, timeZone: FUSO };
    }
    const calendario = encodeURIComponent(dados.calendarioId || 'primary');
    return this._chamar(`${URL_API}/calendars/${calendario}/events`, { metodo: 'POST', corpo });
  }

  // Exclui um evento (num evento que se repete, só esta ocorrência)
  async excluirEvento(calendarioId, eventoId) {
    if (!this.temEdicaoDaAgenda()) throw new ErroAgenda('escopo', 'Sem permissão para excluir eventos');
    try {
      await this._chamar(
        `${URL_API}/calendars/${encodeURIComponent(calendarioId)}/events/${encodeURIComponent(eventoId)}`,
        { metodo: 'DELETE' },
      );
    } catch (erro) {
      if (erro.status === 404 || erro.status === 410) return; // já tinha sido excluído
      if (erro.status === 403) throw new ErroAgenda('sem-acesso', 'Sem permissão neste calendário');
      throw erro;
    }
  }

  // ---------------- Google Tasks ----------------
  async _tarefas(caminho, parametros, opcoes = {}) {
    const consulta = parametros ? `?${new URLSearchParams(parametros)}` : '';
    return this._chamar(`${URL_TAREFAS}${caminho}${consulta}`, { ...opcoes, servico: 'tarefas' });
  }

  // Tarefas pendentes de todas as suas listas
  async buscarTarefas() {
    if (!this.temTarefas()) throw new ErroAgenda('escopo', 'Sem permissão para tarefas', { servico: 'tarefas' });
    const listas = [];
    let pagina;
    for (let i = 0; i < 5; i++) {
      const dados = await this._tarefas('/users/@me/lists', { maxResults: '100', ...(pagina ? { pageToken: pagina } : {}) });
      listas.push(...(dados.items || []));
      pagina = dados.nextPageToken;
      if (!pagina) break;
    }
    this.listasDeTarefas = listas.map((l) => ({ id: l.id, titulo: l.title || '' }));

    const tarefas = [];
    for (const lista of listas) {
      let paginaTarefas;
      for (let i = 0; i < 5; i++) {
        const dados = await this._tarefas(`/lists/${encodeURIComponent(lista.id)}/tasks`, {
          showCompleted: 'false',
          showHidden: 'false',
          maxResults: '100',
          ...(paginaTarefas ? { pageToken: paginaTarefas } : {}),
        });
        for (const t of dados.items || []) {
          if (t.status === 'completed' || t.deleted || t.hidden) continue;
          const titulo = (t.title || '').trim();
          if (!titulo) continue;
          tarefas.push({
            id: t.id,
            listaId: lista.id,
            lista: lista.title || '',
            titulo,
            notas: typeof t.notes === 'string' ? t.notes : '',
            prazo: typeof t.due === 'string' ? t.due.slice(0, 10) : null, // a data vem como meia-noite UTC
            subtarefa: Boolean(t.parent),
            pai: t.parent || null,
            posicao: t.position || '',
            link: typeof t.webViewLink === 'string' ? t.webViewLink : null,
          });
        }
        paginaTarefas = dados.nextPageToken;
        if (!paginaTarefas) break;
      }
    }
    return tarefas;
  }

  async concluirTarefa(listaId, tarefaId) {
    if (!this.temTarefas()) throw new ErroAgenda('escopo', 'Sem permissão para tarefas', { servico: 'tarefas' });
    await this._tarefas(
      `/lists/${encodeURIComponent(listaId)}/tasks/${encodeURIComponent(tarefaId)}`,
      null,
      { metodo: 'PATCH', corpo: { status: 'completed' } },
    );
  }

  _caminhoTarefa(listaId, tarefaId) {
    return `/lists/${encodeURIComponent(listaId)}/tasks${tarefaId ? `/${encodeURIComponent(tarefaId)}` : ''}`;
  }

  // dados: { titulo, notas, prazo ('AAAA-MM-DD' ou null) }
  async criarTarefa(listaId, dados) {
    if (!this.temTarefas()) throw new ErroAgenda('escopo', 'Sem permissão para tarefas', { servico: 'tarefas' });
    const corpo = { title: dados.titulo, notes: dados.notas || '' };
    if (dados.prazo) corpo.due = prazoParaApi(dados.prazo);
    return this._tarefas(this._caminhoTarefa(listaId), null, { metodo: 'POST', corpo });
  }

  async editarTarefa(listaId, tarefaId, dados) {
    if (!this.temTarefas()) throw new ErroAgenda('escopo', 'Sem permissão para tarefas', { servico: 'tarefas' });
    const corpo = { title: dados.titulo, notes: dados.notas || '', due: prazoParaApi(dados.prazo) };
    return this._tarefas(this._caminhoTarefa(listaId, tarefaId), null, { metodo: 'PATCH', corpo });
  }

  async excluirTarefa(listaId, tarefaId) {
    if (!this.temTarefas()) throw new ErroAgenda('escopo', 'Sem permissão para tarefas', { servico: 'tarefas' });
    try {
      await this._tarefas(this._caminhoTarefa(listaId, tarefaId), null, { metodo: 'DELETE' });
    } catch (erro) {
      if (erro.status === 404 || erro.status === 410) return; // já tinha sido excluída
      throw erro;
    }
  }
}

module.exports = {
  ClienteAgenda,
  ErroAgenda,
  carregarCredenciais,
  salvarChavesCriptografadas,
  lerChavesCriptografadas,
  apagarChavesCriptografadas,
  definirTradutor,
  // exportados para testes
  _datas: { dataNoFuso, adicionarDias, diaDaSemana, inicioDoDia, segundaDaSemana },
};
