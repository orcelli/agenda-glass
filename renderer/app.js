// =============================================================
// app.js — a lógica da tela do widget
// -------------------------------------------------------------
// Recebe os eventos do processo principal e desenha:
//   • "Próximos compromissos" (hoje + 14 dias), com o próximo em destaque
//   • "Tarefas" (Google Tasks), com botão para concluir
// Entre os compromissos aparecem os blocos livres. Cada evento tem
// um sininho para escolher o lembrete.
// As datas usam o fuso horário do computador. Os textos vêm do
// i18n.js (português ou inglês, conforme o idioma do Windows).
// =============================================================
'use strict';

const I18 = typeof I18N !== 'undefined' ? I18N : require('./i18n.js');
const FUSO = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const DIAS_PROXIMOS = 14;
const LIMITE_DE_ITENS = 60;
let t = I18.tradutor('pt');
const COR_VALIDA = /^#[0-9a-f]{3,8}$/i;
const LIVRE_MINIMO = 15 * 60 * 1000; // só mostra blocos livres de 15 min ou mais

// ---------------- Datas e horários ----------------
const formatoData = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit',
});
let formatoHora = null;

// Troca o idioma dos textos e o formato da hora (14:30 ou 2:30 PM)
function definirIdioma(idioma) {
  t = I18.tradutor(idioma);
  formatoHora = new Intl.DateTimeFormat(t.local, t.idioma === 'pt'
    ? { timeZone: FUSO, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
    : { timeZone: FUSO, hour: 'numeric', minute: '2-digit', hour12: true });
}
definirIdioma('pt');
const formatoPartes = new Intl.DateTimeFormat('en-US', {
  timeZone: FUSO, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
});

function dataNoFuso(instante) {
  return formatoData.format(instante); // 'AAAA-MM-DD'
}

function hora(instante) {
  return formatoHora.format(instante); // '14:30'
}

function partesDaData(data) {
  const [a, m, d] = data.split('-').map(Number);
  return { a, m, d };
}

function adicionarDias(data, dias) {
  const { a, m, d } = partesDaData(data);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

function diaDaSemana(data) {
  const { a, m, d } = partesDaData(data);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}

function diferencaEmDias(de, ate) {
  const x = partesDaData(de);
  const y = partesDaData(ate);
  return Math.round((Date.UTC(y.a, y.m - 1, y.d) - Date.UTC(x.a, x.m - 1, x.d)) / 86400000);
}

function deslocamentoMinutos(instante) {
  const p = {};
  for (const parte of formatoPartes.formatToParts(instante)) p[parte.type] = parte.value;
  const comoUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((comoUtc - instante.getTime()) / 60000);
}

// Meia-noite de uma data no fuso do computador (em milissegundos)
function inicioDoDia(data) {
  const { a, m, d } = partesDaData(data);
  const utc = Date.UTC(a, m - 1, d);
  let instante = utc - deslocamentoMinutos(new Date(utc)) * 60000;
  instante = utc - deslocamentoMinutos(new Date(instante)) * 60000;
  return instante;
}

// "Sex, 4 de dez" / "Fri, Dec 4"
function dataCurta(data) {
  const { m, d } = partesDaData(data);
  return t('data.curta', { dia: t('dias')[diaDaSemana(data)], d, mes: t('meses')[m - 1] });
}

// "Hoje", "Amanhã" ou "Sex, 4 de dez"
function rotuloDoDia(data, hoje) {
  const diferenca = diferencaEmDias(hoje, data);
  if (diferenca === 0) return t('hoje');
  if (diferenca === 1) return t('amanha');
  return dataCurta(data);
}

// Texto do horário de um evento dentro de um dia
function textoDoHorario(ev, dia) {
  if (ev.diaInteiro) return t('dia-inteiro');
  const inicio = Date.parse(ev.inicio);
  const fim = Date.parse(ev.fim);
  const diaDoInicio = dataNoFuso(new Date(inicio));
  const diaDoFim = dataNoFuso(new Date(Math.max(inicio, fim - 1)));
  if (diaDoInicio === dia && diaDoFim === dia) {
    return fim > inicio ? `${hora(inicio)} – ${hora(fim)}` : hora(inicio);
  }
  if (diaDoInicio === dia) return t('horario.em-diante', { h: hora(inicio) });
  if (diaDoFim === dia) return t('horario.ate', { h: hora(fim) });
  return t('dia-inteiro');
}

// "Agora", "Em 25 min", "Em 2 h 10 min", "Amanhã", "Em 3 dias"
function textoDoTempoRestante(ev, agora) {
  const inicio = Date.parse(ev.inicio);
  const fim = Date.parse(ev.fim);
  if (inicio <= agora && agora < fim) return t('falta.agora');
  const minutos = Math.max(1, Math.ceil((inicio - agora) / 60000));
  if (minutos < 60) return t('falta.min', { m: minutos });
  if (minutos < 24 * 60) {
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return m ? t('falta.h-min', { h, m }) : t('falta.h', { h });
  }
  const dias = diferencaEmDias(dataNoFuso(new Date(agora)), dataNoFuso(new Date(inicio)));
  return dias <= 1 ? t('amanha') : t('falta.dias', { n: dias });
}

// ---------------- Organização dos eventos ----------------
function ordenarNoDia(a, b) {
  if (a.diaInteiro !== b.diaInteiro) return a.diaInteiro ? -1 : 1;
  if (a.diaInteiro) return a.titulo.localeCompare(b.titulo, t.local);
  return Date.parse(a.inicio) - Date.parse(b.inicio);
}

// Próximos compromissos: de agora até o fim do 14º dia a partir de hoje
function montarProximos(eventos, agora) {
  const hoje = dataNoFuso(new Date(agora));
  const ultimoDia = adicionarDias(hoje, DIAS_PROXIMOS + 1); // exclusivo
  const limite = inicioDoDia(ultimoDia);
  const itens = [];

  for (const ev of eventos) {
    if (ev.diaInteiro) {
      // Na API, a data final de um evento de dia inteiro é exclusiva
      if (ev.fim <= hoje || ev.inicio >= ultimoDia) continue;
      itens.push({ ev, dia: ev.inicio > hoje ? ev.inicio : hoje });
    } else {
      const inicio = Date.parse(ev.inicio);
      const fim = Date.parse(ev.fim);
      if (fim <= agora || inicio >= limite) continue;
      itens.push({ ev, dia: dataNoFuso(new Date(Math.max(inicio, agora))) });
    }
  }

  itens.sort((x, y) => (x.dia === y.dia ? ordenarNoDia(x.ev, y.ev) : x.dia < y.dia ? -1 : 1));
  const selecionados = itens.slice(0, LIMITE_DE_ITENS);

  // O próximo evento: o que está acontecendo agora ou o que começa primeiro
  let destaque = null;
  for (const item of selecionados) {
    if (item.ev.diaInteiro) continue;
    if (!destaque || Date.parse(item.ev.inicio) < Date.parse(destaque.inicio)) destaque = item.ev;
  }

  const grupos = [];
  for (const item of selecionados) {
    let grupo = grupos[grupos.length - 1];
    if (!grupo || grupo.dia !== item.dia) {
      grupo = { dia: item.dia, itens: [] };
      grupos.push(grupo);
    }
    grupo.itens.push(item.ev);
  }
  return { hoje, grupos, destaque };
}


// ---------------- Blocos livres ----------------
// "45 min", "1 h", "1 h 30"
function textoDuracao(ms) {
  const minutos = Math.round(ms / 60000);
  if (minutos < 60) return t('duracao.min', { m: minutos });
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return m ? t('duracao.h-min', { h, m: String(m).padStart(2, '0') }) : t('duracao.h', { h });
}

// Recebe os eventos de um dia (já ordenados) e devolve a lista com os
// intervalos livres entre um compromisso e o próximo.
function intercalarLivres(eventos, dia) {
  const comecoDoDia = inicioDoDia(dia);
  const fimDoDia = inicioDoDia(adicionarDias(dia, 1));
  const saida = [];
  let ultimoFim = null;
  for (const ev of eventos) {
    if (ev.diaInteiro) {
      saida.push({ tipo: 'evento', ev });
      continue;
    }
    const inicio = Math.max(Date.parse(ev.inicio), comecoDoDia);
    const fim = Math.min(Date.parse(ev.fim), fimDoDia);
    if (ultimoFim !== null && inicio - ultimoFim >= LIVRE_MINIMO) {
      saida.push({ tipo: 'livre', inicio: ultimoFim, fim: inicio });
    }
    saida.push({ tipo: 'evento', ev });
    ultimoFim = ultimoFim === null ? fim : Math.max(ultimoFim, fim);
  }
  return saida;
}

// ---------------- Lembretes ----------------
// Quais avisos (em minutos antes) valem para um evento.
// É a mesma regra do main.js, usada aqui só para desenhar o sininho.
function minutosDoLembrete(ev, cfg) {
  if (!cfg || !cfg.ativo || ev.diaInteiro) return [];
  const escolhido = cfg.porEvento ? cfg.porEvento[ev.id] : undefined;
  if (escolhido === 0) return [];
  if (Number.isInteger(escolhido) && escolhido > 0) return [escolhido];
  if (cfg.modo === 'todos') return [cfg.padrao];
  if (cfg.modo === 'google') return (ev.lembretesGoogle || []).filter((m) => m >= 0);
  return [];
}

function textoMinutos(minutos) {
  if (minutos < 60) return t('duracao.min', { m: minutos });
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return m ? t('duracao.h-min', { h, m }) : t('duracao.h', { h });
}

// ---------------- Tarefas ----------------
function rotuloDoPrazo(prazo, hoje) {
  const diferenca = diferencaEmDias(hoje, prazo);
  if (diferenca === 0) return t('hoje');
  if (diferenca === 1) return t('amanha');
  if (diferenca === -1) return t('ontem');
  return dataCurta(prazo);
}

// Agrupa em: Atrasadas, Hoje, Próximas e Sem data
function organizarTarefas(tarefas, hoje) {
  const grupos = { atrasadas: [], hoje: [], proximas: [], semData: [] };
  for (const t of tarefas) {
    if (!t.prazo) grupos.semData.push(t);
    else if (t.prazo < hoje) grupos.atrasadas.push(t);
    else if (t.prazo === hoje) grupos.hoje.push(t);
    else grupos.proximas.push(t);
  }
  const porPrazo = (a, b) => (a.prazo === b.prazo
    ? String(a.posicao).localeCompare(String(b.posicao))
    : a.prazo < b.prazo ? -1 : 1);
  const porPosicao = (a, b) => (a.lista === b.lista
    ? String(a.posicao).localeCompare(String(b.posicao))
    : a.lista.localeCompare(b.lista, t.local));
  return [
    { titulo: t('tarefas.atrasadas'), atrasadas: true, itens: grupos.atrasadas.sort(porPrazo) },
    { titulo: t('hoje'), itens: grupos.hoje.sort(porPrazo) },
    { titulo: t('tarefas.proximas'), itens: grupos.proximas.sort(porPrazo) },
    { titulo: t('tarefas.sem-data'), itens: grupos.semData.sort(porPosicao) },
  ].filter((g) => g.itens.length);
}

// =============================================================
// Parte visual (só roda dentro do widget)
// =============================================================
if (typeof document !== 'undefined' && window.agenda) {
  const ICONE_SINO = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11.5V7.2a4 4 0 0 1 8 0v4.3l1.2 1.2H2.8z"/><path d="M6.6 14.2a1.5 1.5 0 0 0 2.8 0"/></svg>';
  const ICONE_CHECK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.4 6.8 11 12 5.4"/></svg>';
  const ICONE_LIXEIRA = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.8 4.3h10.4"/><path d="M6.3 4.3V3h3.4v1.3"/><path d="M4.2 4.3l.6 8.4c.1.8.6 1.3 1.4 1.3h3.6c.8 0 1.3-.5 1.4-1.3l.6-8.4"/><path d="M6.8 7v4.2M9.2 7v4.2"/></svg>';
  const ICONE_TAREFAS = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="11" rx="3"/><path d="M5.5 8.2 7.2 9.9 10.6 6.3"/></svg>';
  const ICONE_AGENDA = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="3.2" width="11" height="10.3" rx="2.4"/><path d="M2.5 6.6h11M5.5 2v2.4M10.5 2v2.4"/></svg>';

  const elementos = {
    widget: document.getElementById('widget'),
    titulo: document.getElementById('titulo'),
    fixar: document.getElementById('botao-fixar'),
    criarEvento: document.getElementById('botao-criar'),
    tarefas: document.getElementById('botao-tarefas'),
    conteudo: document.getElementById('conteudo'),
    popup: document.getElementById('popup'),
  };

  let modo = 'agenda'; // 'agenda' ou 'tarefas'
  let estado = { status: 'carregando', erro: null, eventos: [], calendarios: [], podeEditar: false };
  let estadoTarefas = { status: 'carregando', erro: null, tarefas: [], listas: [] };
  let lembretes = { ativo: false, modo: 'marcados', padrao: 10, porEvento: {}, presets: [5, 10, 15, 30, 60] };
  let lembreteAberto = null; // id do evento com o painel do sininho aberto
  const concluindo = new Set(); // tarefas sendo concluídas agora
  let erroTarefa = null;
  let popup = null; // null, { tipo: 'evento' } ou { tipo: 'tarefa', tarefa? }
  let confirmando = null; // { tipo: 'evento' | 'tarefa', id, erro? }: pedido de exclusão aberto
  const excluindo = new Set(); // ids sendo excluídos agora
  let assinaturaAnterior = '';
  let telaAnterior = '';
  let acabouDeArrastar = false;

  // Mensagens de erro da agenda (geradas na hora, no idioma atual)
  function mensagens() {
    return {
      api: { texto: t('msg.api'), botao: t('ativar-api'), link: 'api' },
      conectar: { texto: t('msg.conectar'), botao: t('conectar') },
      'acesso-negado': {
        texto: t('msg.acesso-negado'), botao: t('tentar-de-novo'), link: 'publicar', rotuloLink: t('msg.abrir-publico'),
      },
      escopo: { texto: t('msg.escopo'), botao: t('conectar-de-novo') },
      'rede-login': { texto: t('msg.rede-login'), botao: t('tentar-de-novo') },
      rede: { texto: t('sem-internet'), botao: t('tentar-de-novo') },
      geral: { texto: t('msg.geral'), botao: t('tentar-de-novo') },
    };
  }

  // ---------- Pequenos ajudantes para criar elementos ----------
  function criar(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  function criarBotao(classe, texto, acao) {
    const botao = criar('button', classe, texto);
    botao.type = 'button';
    botao.addEventListener('click', acao);
    return botao;
  }

  function criarAviso(texto, rotuloBotao, acao, extras = []) {
    const aviso = criar('div', 'aviso');
    aviso.append(criar('div', '', texto));
    if (rotuloBotao || extras.length) {
      const linha = criar('div', 'linha-botoes');
      if (rotuloBotao) linha.append(criarBotao('botao', rotuloBotao, acao));
      linha.append(...extras);
      aviso.append(linha);
    }
    return aviso;
  }

  // Elementos clicáveis que não são botões (cartões, títulos de tarefa)
  function tornarClicavel(el, rotulo, acao) {
    el.tabIndex = 0;
    el.setAttribute('role', 'link');
    el.setAttribute('aria-label', rotulo);
    el.addEventListener('click', (evento) => {
      if (evento.target.closest('button')) return;
      acao();
    });
    el.addEventListener('keydown', (evento) => {
      if (evento.target !== el) return;
      if (evento.key === 'Enter' || evento.key === ' ') {
        evento.preventDefault();
        acao();
      }
    });
  }

  // ---------- Cartões de evento ----------
  function criarSino(ev) {
    const minutos = minutosDoLembrete(ev, lembretes);
    const ligado = minutos.length > 0;
    const sino = criar('button', 'sino');
    sino.type = 'button';
    sino.innerHTML = ICONE_SINO;
    if (ligado) {
      sino.classList.add('ligado');
      sino.append(criar('span', 'sino-texto', textoMinutos(Math.min(...minutos))));
    }
    if (lembreteAberto === ev.id) sino.classList.add('aberto');
    const descricao = ligado
      ? t('sino.ligado', { m: minutos.map(textoMinutos).join(t('sino.e')) })
      : t('sino.desligado');
    sino.title = descricao;
    sino.setAttribute('aria-label', descricao);
    sino.setAttribute('aria-expanded', String(lembreteAberto === ev.id));
    sino.addEventListener('click', () => {
      lembreteAberto = lembreteAberto === ev.id ? null : ev.id;
      desenhar();
    });
    return sino;
  }

  function criarCartao(ev, { horario, destaque, selo, encerrado }) {
    const cartao = criar('div', 'cartao');
    if (destaque) cartao.classList.add('destaque');
    if (encerrado) cartao.classList.add('encerrado');
    cartao.title = `${ev.titulo}${ev.calendario ? `\n${ev.calendario}` : ''}\n${t('cartao.dica')}`;
    tornarClicavel(cartao, t('cartao.rotulo', { titulo: ev.titulo, horario }), () => window.agenda.abrirEvento(ev.id));

    const barra = criar('div', 'barra');
    if (ev.cor && COR_VALIDA.test(ev.cor)) barra.style.backgroundColor = ev.cor;

    const linha = criar('div', 'linha-horario');
    linha.append(criar('span', 'horario', horario));
    const direita = criar('div', 'linha-direita');
    if (selo) direita.append(criar('span', 'selo-tempo', selo));
    if (lembretes.ativo && !ev.diaInteiro && !encerrado) direita.append(criarSino(ev));
    if (ev.editavel && !encerrado) direita.append(criarLixeira('evento', ev.id, ev.titulo));
    linha.append(direita);

    cartao.append(barra, linha, criar('div', 'nome-evento', ev.titulo));
    return cartao;
  }

  // Painel do sininho: presets, minutos livres, desligar
  function criarPainelLembrete(ev) {
    const painel = criar('div', 'painel-lembrete');
    const escolhido = lembretes.porEvento[ev.id];
    painel.append(criar('div', 'painel-titulo', t('lembrete.pergunta')));

    const chips = criar('div', 'chips');
    for (const minutos of lembretes.presets) {
      const chip = criarBotao('chip', textoMinutos(minutos), () => escolher(minutos));
      chip.setAttribute('aria-pressed', String(escolhido === minutos));
      chips.append(chip);
    }
    painel.append(chips);

    const outro = criar('form', 'outro-tempo');
    const campo = criar('input', 'campo campo-minutos');
    campo.type = 'number';
    campo.min = '1';
    campo.max = '10080';
    campo.step = '1';
    campo.placeholder = t('lembrete.outro');
    campo.setAttribute('aria-label', t('lembrete.outro-rotulo'));
    if (Number.isInteger(escolhido) && escolhido > 0 && !lembretes.presets.includes(escolhido)) {
      campo.value = String(escolhido);
    }
    const ok = criar('button', 'chip', 'OK');
    ok.type = 'submit';
    outro.append(campo, criar('span', 'unidade', 'min'), ok);
    outro.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const minutos = Math.round(Number(campo.value));
      if (Number.isFinite(minutos) && minutos >= 1 && minutos <= 10080) escolher(minutos);
      else campo.focus();
    });
    painel.append(outro);

    const rodape = criar('div', 'painel-rodape');
    const desligar = criarBotao('chip chip-discreto', t('lembrete.sem'), () => escolher(0));
    desligar.setAttribute('aria-pressed', String(escolhido === 0));
    rodape.append(desligar);
    if (escolhido !== undefined) rodape.append(criarBotao('chip chip-discreto', t('lembrete.padrao'), () => escolher(null)));
    painel.append(rodape);

    const regra = t(`lembrete.regra.${lembretes.modo}`, { m: lembretes.padrao });
    painel.append(criar('div', 'painel-nota', t('lembrete.nota', { regra })));

    function escolher(valor) {
      window.agenda.definirLembrete(ev.id, valor);
      lembreteAberto = null;
    }
    return painel;
  }

  function criarLivre(bloco, agora) {
    const livre = criar('div', 'livre');
    if (bloco.fim <= agora) livre.classList.add('passado');
    livre.append(
      criar('span', 'livre-texto', t('livre', { d: textoDuracao(bloco.fim - bloco.inicio) })),
      criar('span', 'livre-horario', `${hora(bloco.inicio)} – ${hora(bloco.fim)}`),
    );
    return livre;
  }

  // Desenha os eventos de um dia, com os blocos livres entre eles
  function desenharDia(bloco, eventos, dia, agora, opcoes) {
    for (const item of intercalarLivres(eventos, dia)) {
      if (item.tipo === 'livre') {
        bloco.append(criarLivre(item, agora));
        continue;
      }
      const ev = item.ev;
      bloco.append(criarCartao(ev, opcoes(ev)));
      if (lembreteAberto === ev.id) bloco.append(criarPainelLembrete(ev));
      if (confirmando && confirmando.tipo === 'evento' && confirmando.id === ev.id) {
        bloco.append(criarConfirmacaoEvento(ev));
      }
    }
  }

  // ---------- Telas da agenda ----------
  function desenharProximos(agora) {
    const { hoje, grupos, destaque } = montarProximos(estado.eventos || [], agora);
    if (!grupos.length) return [criarAviso(t('vazio.agenda'))];

    return grupos.map((grupo) => {
      const bloco = criar('div', 'grupo');
      bloco.append(criar('div', 'rotulo-dia', rotuloDoDia(grupo.dia, hoje)));
      desenharDia(bloco, grupo.itens, grupo.dia, agora, (ev) => {
        const ehDestaque = Boolean(destaque && ev.id === destaque.id);
        return {
          horario: textoDoHorario(ev, grupo.dia),
          destaque: ehDestaque,
          selo: ehDestaque ? textoDoTempoRestante(ev, agora) : null,
        };
      });
      return bloco;
    });
  }

  // ---------- Tela de tarefas ----------
  function desenharTarefas(agora) {
    if (estadoTarefas.status === 'carregando') return [criarAviso(t('tarefas.carregando'))];
    if (estadoTarefas.status === 'erro') {
      if (estadoTarefas.erro === 'permissao') {
        return [criarAviso(
          t('tarefas.permissao'),
          t('tarefas.autorizar'),
          () => window.agenda.conectar(),
        )];
      }
      if (estadoTarefas.erro === 'api-tarefas') {
        return [criarAviso(
          t('tarefas.api'),
          t('ativar-api'),
          () => window.agenda.abrirLink('api-tarefas'),
          [criarBotao('botao botao-secundario', t('tentar-de-novo'), () => window.agenda.atualizarTarefas())],
        )];
      }
      const texto = estadoTarefas.erro === 'rede' ? t('sem-internet') : t('tarefas.erro');
      return [criarAviso(texto, t('tentar-de-novo'), () => window.agenda.atualizarTarefas())];
    }

    const hoje = dataNoFuso(new Date(agora));
    const grupos = organizarTarefas(estadoTarefas.tarefas || [], hoje);
    if (!grupos.length) return [criarAviso(t('tarefas.vazio'))];
    const variasListas = new Set((estadoTarefas.tarefas || []).map((t) => t.listaId)).size > 1;

    const partes = [];
    if (erroTarefa) partes.push(criar('p', 'mensagem-erro aviso-tarefa', erroTarefa));
    for (const grupo of grupos) {
      const bloco = criar('div', 'grupo');
      bloco.append(criar('div', `rotulo-dia${grupo.atrasadas ? ' rotulo-atrasadas' : ''}`, grupo.titulo));
      for (const tf of grupo.itens) {
        bloco.append(criarTarefa(tf, hoje, variasListas));
        if (confirmando && confirmando.tipo === 'tarefa' && confirmando.id === tf.id) {
          bloco.append(criarConfirmacaoTarefa(tf));
        }
      }
      partes.push(bloco);
    }
    return partes;
  }

  function criarTarefa(tarefa, hoje, variasListas) {
    const tf = tarefa;
    const item = criar('div', 'tarefa');
    if (tf.subtarefa) item.classList.add('subtarefa');
    if (concluindo.has(tf.id)) item.classList.add('concluindo');

    const marcar = criar('button', 'marcar');
    marcar.type = 'button';
    marcar.innerHTML = ICONE_CHECK;
    marcar.setAttribute('aria-label', t('tarefas.concluir', { titulo: tf.titulo }));
    marcar.title = t('tarefas.marcar');
    marcar.disabled = concluindo.has(tf.id);
    marcar.addEventListener('click', () => concluir(tf));

    const texto = criar('div', 'tarefa-texto');
    texto.append(criar('div', 'tarefa-titulo', tf.titulo));
    const detalhes = [];
    if (tf.prazo) detalhes.push(rotuloDoPrazo(tf.prazo, hoje));
    if (variasListas && tf.lista) detalhes.push(tf.lista);
    if (detalhes.length) {
      const meta = criar('div', 'tarefa-meta', detalhes.join(' · '));
      if (tf.prazo && tf.prazo < hoje) meta.classList.add('atrasada');
      texto.append(meta);
    }
    item.title = t('tarefas.dica');
    tornarClicavel(texto, t('tarefas.rotulo', { titulo: tf.titulo }), () => abrirPopup({ tipo: 'tarefa', tarefa: tf }));

    item.append(marcar, texto, criarLixeira('tarefa', tf.id, tf.titulo));
    return item;
  }

  // ---------- Excluir (com confirmação) ----------
  function criarLixeira(tipo, id, titulo) {
    const aberto = Boolean(confirmando && confirmando.tipo === tipo && confirmando.id === id);
    const botao = criar('button', 'lixeira');
    botao.type = 'button';
    botao.innerHTML = ICONE_LIXEIRA;
    if (aberto) botao.classList.add('aberto');
    const dica = t(tipo === 'evento' ? 'excluir.dica-evento' : 'excluir.dica-tarefa', { titulo });
    botao.title = dica;
    botao.setAttribute('aria-label', dica);
    botao.setAttribute('aria-expanded', String(aberto));
    botao.addEventListener('click', () => {
      confirmando = aberto ? null : { tipo, id };
      lembreteAberto = null;
      desenhar();
    });
    return botao;
  }

  // Caixa "Excluir isto?" com Cancelar / Excluir
  function criarConfirmacao({ id, pergunta, titulo, nota, excluir }) {
    const caixa = criar('div', 'confirmar');
    caixa.setAttribute('role', 'alertdialog');
    caixa.append(criar('div', 'confirmar-pergunta', pergunta));
    caixa.append(criar('div', 'confirmar-titulo', titulo));
    if (nota) caixa.append(criar('div', 'painel-nota', nota));
    if (confirmando.erro) caixa.append(criarErroDeAcao(confirmando.erro));

    const ocupado = excluindo.has(id);
    const linha = criar('div', 'linha-botoes linha-botoes-direita');
    const cancelar = criarBotao('botao botao-secundario', t('cancelar'), () => {
      confirmando = null;
      desenhar();
    });
    const confirmar = criarBotao('botao botao-perigo', ocupado ? t('acao.excluindo') : t('acao.excluir'), async () => {
      excluindo.add(id);
      confirmando.erro = null;
      desenhar();
      const resposta = await excluir();
      excluindo.delete(id);
      if (resposta && resposta.ok) confirmando = null;
      else if (confirmando && confirmando.id === id) confirmando.erro = (resposta && resposta.erro) || 'geral';
      desenhar();
    });
    cancelar.disabled = ocupado;
    confirmar.disabled = ocupado;
    linha.append(cancelar, confirmar);
    caixa.append(linha);
    // Foco no "Excluir" ao abrir, para confirmar com Enter (ou sair com Esc)
    requestAnimationFrame(() => { if (!ocupado && caixa.isConnected) confirmar.focus({ preventScroll: true }); });
    return caixa;
  }

  function criarConfirmacaoEvento(ev) {
    if (!estado.podeEditar) {
      // Login antigo, só de leitura: precisa autorizar de novo uma vez
      const caixa = criar('div', 'confirmar');
      caixa.append(criarErroDeAcao('escopo'));
      return caixa;
    }
    return criarConfirmacao({
      id: ev.id,
      pergunta: t('excluir.evento'),
      titulo: ev.titulo,
      nota: ev.recorrente ? t('excluir.recorrente') : null,
      excluir: () => window.agenda.excluirEvento(ev.id),
    });
  }

  function criarConfirmacaoTarefa(tf) {
    const temSubtarefas = (estadoTarefas.tarefas || []).some((x) => x.pai === tf.id);
    return criarConfirmacao({
      id: tf.id,
      pergunta: t('excluir.tarefa'),
      titulo: tf.titulo,
      nota: temSubtarefas ? t('excluir.subtarefas') : null,
      excluir: () => window.agenda.excluirTarefa(tf.listaId, tf.id),
    });
  }

  // Mensagem de erro de uma ação (criar, editar, excluir). Se faltar
  // permissão do Google, mostra também o botão para conectar de novo.
  function criarErroDeAcao(codigo) {
    const textos = {
      escopo: t('erro.escopo'),
      rede: t('sem-internet'),
      api: t('erro.api'),
      'sem-acesso': t('erro.sem-acesso'),
      'fim-antes': t('erro.fim-antes'),
      invalido: t('erro.invalido'),
      titulo: t('erro.titulo'),
    };
    const caixa = criar('div', 'erro-acao');
    caixa.append(criar('p', 'mensagem-erro', textos[codigo] || t('erro.geral')));
    if (codigo === 'escopo') {
      caixa.append(criarBotao('botao', t('conectar-de-novo'), () => {
        fecharPopup();
        confirmando = null;
        window.agenda.conectar();
      }));
    }
    return caixa;
  }

  async function concluir(tf) {
    if (concluindo.has(tf.id)) return;
    concluindo.add(tf.id);
    erroTarefa = null;
    desenhar();
    const resposta = await window.agenda.concluirTarefa(tf.listaId, tf.id);
    concluindo.delete(tf.id);
    if (!resposta || !resposta.ok) erroTarefa = t('tarefas.erro-concluir');
    desenhar();
  }

  // ---------- Popups: novo evento, nova tarefa, editar tarefa ----------
  // Ficam numa área própria (#popup), no lugar da lista. A lista continua
  // sendo atualizada por trás, sem apagar o que você está digitando.
  function abrirPopup(novo) {
    popup = novo;
    confirmando = null;
    lembreteAberto = null;
    const form = novo.tipo === 'evento' ? criarPopupEvento() : criarPopupTarefa(novo.tarefa || null);
    elementos.popup.replaceChildren(form);
    elementos.popup.hidden = false;
    elementos.conteudo.hidden = true;
    elementos.popup.scrollTop = 0;
    elementos.popup.classList.remove('entrar');
    void elementos.popup.offsetWidth; // reinicia a animação
    elementos.popup.classList.add('entrar');
    atualizarCabecalho();
    const primeiro = form.querySelector('input[type="text"], .botao');
    if (primeiro) requestAnimationFrame(() => primeiro.focus());
  }

  function fecharPopup() {
    if (!popup) return;
    popup = null;
    elementos.popup.hidden = true;
    elementos.popup.replaceChildren();
    elementos.conteudo.hidden = false;
    atualizarCabecalho();
    desenhar();
  }

  function criarCampo(rotulo, campo, classe) {
    const label = criar('label', classe || 'rotulo-campo');
    label.append(criar('span', 'nome-campo', rotulo), campo);
    return label;
  }

  function criarEntrada(tipo, valor, extras = {}) {
    const campo = criar(tipo === 'textarea' ? 'textarea' : 'input', 'campo');
    if (tipo !== 'textarea') campo.type = tipo;
    if (valor !== undefined && valor !== null) campo.value = valor;
    Object.assign(campo, extras);
    campo.autocomplete = 'off';
    campo.spellcheck = false;
    return campo;
  }

  function criarSelecao(opcoes, escolhido) {
    const campo = criar('select', 'campo');
    for (const { valor, texto } of opcoes) {
      const opcao = criar('option', '', texto);
      opcao.value = valor;
      if (valor === escolhido) opcao.selected = true;
      campo.append(opcao);
    }
    return campo;
  }

  // Rodapé com Cancelar + botão principal; devolve o botão principal
  function criarRodapeDoPopup(form, rotuloSalvar, extras = []) {
    const linha = criar('div', 'linha-botoes linha-botoes-direita rodape-popup');
    const salvar = criar('button', 'botao', rotuloSalvar);
    salvar.type = 'submit';
    linha.append(...extras, criarBotao('botao botao-secundario', t('cancelar'), fecharPopup), salvar);
    form.append(linha);
    return salvar;
  }

  // Envia o formulário: trava os botões, mostra "Salvando…" e trata erros
  async function enviarFormulario(form, botao, rotulo, acao) {
    const erros = form.querySelector('.area-erro');
    erros.replaceChildren();
    for (const b of form.querySelectorAll('button')) b.disabled = true;
    botao.textContent = t('acao.salvando');
    const resposta = await acao();
    if (resposta && resposta.ok) {
      fecharPopup();
      return;
    }
    for (const b of form.querySelectorAll('button')) b.disabled = false;
    botao.textContent = rotulo;
    erros.append(criarErroDeAcao((resposta && resposta.erro) || 'geral'));
  }

  // Minutos desde a meia-noite <-> 'HH:MM'
  function paraHora(minutos) {
    return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
  }

  function paraMinutos(texto) {
    const [h, m] = String(texto).split(':').map(Number);
    return h * 60 + m;
  }

  // Próxima meia hora cheia, com 1 h de duração (passou das 23 h: amanhã às 9 h)
  function horarioSugerido() {
    const agora = new Date();
    const inicio = Math.ceil((agora.getHours() * 60 + agora.getMinutes() + 1) / 30) * 30;
    const hoje = dataNoFuso(agora);
    if (inicio > 23 * 60) return { data: adicionarDias(hoje, 1), inicio: 9 * 60, fim: 10 * 60 };
    return { data: hoje, inicio, fim: Math.min(inicio + 60, 23 * 60 + 59) };
  }

  function criarPopupEvento() {
    const form = criar('form', 'formulario popup-form');
    form.noValidate = true;

    if (!estado.podeEditar) {
      // Login antigo (só leitura): precisa autorizar de novo, uma vez
      form.append(criarErroDeAcao('escopo'));
      const linha = criar('div', 'linha-botoes linha-botoes-direita rodape-popup');
      linha.append(criarBotao('botao botao-secundario', t('cancelar'), fecharPopup));
      form.append(linha);
      return form;
    }

    const sugestao = horarioSugerido();
    const titulo = criarEntrada('text', '', { placeholder: t('campo.titulo-evento'), maxLength: 1000 });
    const data = criarEntrada('date', sugestao.data);
    const diaInteiro = criarEntrada('checkbox');
    const inicio = criarEntrada('time', paraHora(sugestao.inicio), { step: 300 });
    const fim = criarEntrada('time', paraHora(sugestao.fim), { step: 300 });
    const descricao = criarEntrada('textarea', '', { rows: 2, placeholder: t('campo.descricao'), maxLength: 8000 });

    form.append(criarCampo(t('campo.titulo'), titulo));

    const linhaData = criar('div', 'linha-campos');
    linhaData.append(criarCampo(t('campo.data'), data, 'rotulo-campo cresce'));
    const rotuloDiaInteiro = criar('label', 'caixa-marcar');
    rotuloDiaInteiro.append(diaInteiro, criar('span', '', t('dia-inteiro')));
    linhaData.append(rotuloDiaInteiro);
    form.append(linhaData);

    const linhaHoras = criar('div', 'linha-campos');
    linhaHoras.append(
      criarCampo(t('campo.inicio'), inicio, 'rotulo-campo cresce'),
      criarCampo(t('campo.fim'), fim, 'rotulo-campo cresce'),
    );
    form.append(linhaHoras);

    // Mudou o início para depois do fim? O fim acompanha (mantém 1 h)
    inicio.addEventListener('change', () => {
      if (!inicio.value) return;
      if (!fim.value || paraMinutos(fim.value) <= paraMinutos(inicio.value)) {
        fim.value = paraHora(Math.min(paraMinutos(inicio.value) + 60, 23 * 60 + 59));
      }
    });
    diaInteiro.addEventListener('change', () => { linhaHoras.hidden = diaInteiro.checked; });

    let calendario = null;
    const calendarios = estado.calendarios || [];
    if (calendarios.length > 1) {
      calendario = criarSelecao(calendarios.map((c) => ({ valor: c.id, texto: c.nome })), calendarios[0].id);
      form.append(criarCampo(t('campo.calendario'), calendario));
    }
    form.append(criarCampo(t('campo.descricao-rotulo'), descricao));
    form.append(criar('div', 'area-erro'));

    const rotulo = t('acao.criar-evento');
    const salvar = criarRodapeDoPopup(form, rotulo);
    form.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const erros = form.querySelector('.area-erro');
      erros.replaceChildren();
      if (!titulo.value.trim()) {
        erros.append(criarErroDeAcao('titulo'));
        titulo.focus();
        return;
      }
      if (!data.value || (!diaInteiro.checked && (!inicio.value || !fim.value))) {
        erros.append(criarErroDeAcao('invalido'));
        return;
      }
      if (!diaInteiro.checked && paraMinutos(fim.value) <= paraMinutos(inicio.value)) {
        erros.append(criarErroDeAcao('fim-antes'));
        fim.focus();
        return;
      }
      enviarFormulario(form, salvar, rotulo, () => window.agenda.criarEvento({
        titulo: titulo.value,
        data: data.value,
        diaInteiro: diaInteiro.checked,
        horaInicio: inicio.value,
        horaFim: fim.value,
        calendarioId: calendario ? calendario.value : undefined,
        descricao: descricao.value,
      }));
    });
    enviarComCtrlEnter(form);
    return form;
  }

  function criarPopupTarefa(tarefa) {
    const editando = Boolean(tarefa);
    const form = criar('form', 'formulario popup-form');
    form.noValidate = true;

    const titulo = criarEntrada('text', editando ? tarefa.titulo : '', { placeholder: t('campo.titulo-tarefa'), maxLength: 1024 });
    const notas = criarEntrada('textarea', editando ? tarefa.notas : '', { rows: 3, placeholder: t('campo.notas'), maxLength: 8000 });
    const prazo = criarEntrada('date', editando ? tarefa.prazo : '');

    form.append(criarCampo(t('campo.titulo'), titulo));
    form.append(criarCampo(t('campo.notas-rotulo'), notas));

    const linhaPrazo = criar('div', 'linha-campos');
    linhaPrazo.append(criarCampo(t('campo.prazo'), prazo, 'rotulo-campo cresce'));
    const limpar = criarBotao('chip chip-discreto', t('campo.sem-data'), () => {
      prazo.value = '';
      limpar.hidden = true;
    });
    limpar.hidden = !prazo.value;
    prazo.addEventListener('input', () => { limpar.hidden = !prazo.value; });
    linhaPrazo.append(limpar);
    form.append(linhaPrazo);

    const listas = estadoTarefas.listas || [];
    let lista = null;
    if (!editando && listas.length > 1) {
      lista = criarSelecao(listas.map((l) => ({ valor: l.id, texto: l.titulo })), listas[0].id);
      form.append(criarCampo(t('campo.lista'), lista));
    } else if (editando && listas.length > 1 && tarefa.lista) {
      form.append(criar('div', 'painel-nota', t('campo.na-lista', { lista: tarefa.lista })));
    }
    form.append(criar('div', 'area-erro'));

    const extras = [];
    if (editando && tarefa.link) {
      extras.push(criarBotao('link-guia link-esquerda', t('tarefas.abrir-google'), () => window.agenda.abrirTarefa(tarefa.id)));
    }
    const rotulo = editando ? t('acao.salvar') : t('acao.criar-tarefa');
    const salvar = criarRodapeDoPopup(form, rotulo, extras);
    form.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const erros = form.querySelector('.area-erro');
      erros.replaceChildren();
      if (!titulo.value.trim()) {
        erros.append(criarErroDeAcao('titulo'));
        titulo.focus();
        return;
      }
      const dados = { titulo: titulo.value, notas: notas.value, prazo: prazo.value || null };
      enviarFormulario(form, salvar, rotulo, () => (editando
        ? window.agenda.editarTarefa(tarefa.listaId, tarefa.id, dados)
        : window.agenda.criarTarefa(lista ? lista.value : (listas[0] && listas[0].id), dados)));
    });
    enviarComCtrlEnter(form);
    return form;
  }

  // Ctrl+Enter (⌘+Enter no Mac) salva, mesmo dentro de um campo de texto longo
  function enviarComCtrlEnter(form) {
    form.addEventListener('keydown', (evento) => {
      if (evento.key === 'Enter' && (evento.ctrlKey || evento.metaKey)) {
        evento.preventDefault();
        form.requestSubmit();
      }
    });
  }

  // Botão + : novo evento na agenda, nova tarefa na tela de tarefas
  function aoClicarMais() {
    if (popup) return;
    abrirPopup({ tipo: modo === 'tarefas' ? 'tarefa' : 'evento' });
  }

  // ---------- Tela de chaves (primeira configuração) ----------
  const PASSOS_GOOGLE = ['api', 'acesso', 'publicar', 'chaves'];

  function criarFormularioDeChaves() {
    const form = criar('form', 'formulario');
    form.append(criar('div', 'intro-chaves', t('config.intro')));

    const lista = criar('ol', 'passos');
    PASSOS_GOOGLE.forEach((passo, i) => {
      const n = i + 1;
      const item = criar('li', 'passo');
      const botao = criar('button', 'botao-passo');
      botao.type = 'button';
      botao.append(criar('span', 'numero-passo', String(i + 1)), criar('span', 'titulo-passo', t(`config.passo${n}`)), criar('span', 'seta-passo', '↗'));
      botao.title = t('config.abrir');
      botao.addEventListener('click', () => {
        window.agenda.abrirLink(passo);
        item.classList.add('feito');
      });
      item.append(botao, criar('div', 'dica-passo', t(`config.dica${n}`)));
      lista.append(item);
    });
    form.append(lista);

    const rotuloId = criar('label', '', t('config.id'));
    const campoId = criar('input', 'campo');
    campoId.type = 'text';
    campoId.placeholder = '…apps.googleusercontent.com';
    campoId.autocomplete = 'off';
    campoId.spellcheck = false;
    rotuloId.append(campoId);

    const rotuloSegredo = criar('label', '', t('config.segredo'));
    const campoSegredo = criar('input', 'campo');
    campoSegredo.type = 'password';
    campoSegredo.placeholder = 'GOCSPX-…';
    campoSegredo.autocomplete = 'off';
    rotuloSegredo.append(campoSegredo);

    const erro = criar('p', 'mensagem-erro');
    erro.hidden = true;

    const botao = criar('button', 'botao', t('config.salvar'));
    botao.type = 'submit';

    const guia = criarBotao('link-guia', t('config.guia'), () => window.agenda.abrirLink('guia'));

    form.append(rotuloId, rotuloSegredo, erro, botao, guia);
    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      botao.disabled = true;
      const resposta = await window.agenda.salvarChaves({
        clientId: campoId.value,
        clientSecret: campoSegredo.value,
      });
      botao.disabled = false;
      if (!resposta || !resposta.ok) {
        erro.textContent = (resposta && resposta.codigo && t(resposta.codigo)) || t('config.erro');
        erro.hidden = false;
      }
    });
    return form;
  }

  function desenharEstado() {
    if (estado.status === 'erro' && estado.erro === 'configuracao') return [criarFormularioDeChaves()];
    if (estado.status === 'autorizando') {
      return [criarAviso(
        t('msg.autorizando'),
        t('abrir-de-novo'),
        () => window.agenda.conectar(),
        [criarBotao('botao botao-secundario', t('cancelar'), () => window.agenda.cancelarLogin())],
      )];
    }
    if (estado.status === 'erro') {
      const lista = mensagens();
      const mensagem = lista[estado.erro] || lista.geral;
      const extras = [];
      let acao;
      if (estado.erro === 'api') {
        acao = () => window.agenda.abrirLink('api');
        extras.push(criarBotao('botao botao-secundario', t('tentar-de-novo'), () => window.agenda.atualizar()));
      } else if (['conectar', 'escopo'].includes(estado.erro)) {
        acao = () => window.agenda.conectar();
      } else {
        acao = () => window.agenda.atualizar();
        if (mensagem.link) extras.push(criarBotao('botao botao-secundario', mensagem.rotuloLink, () => window.agenda.abrirLink(mensagem.link)));
      }
      return [criarAviso(mensagem.texto, mensagem.botao, acao, extras)];
    }
    return [criarAviso(t('carregando.agenda'))];
  }

  // ---------- Desenho geral ----------
  function configurando() {
    return estado.status === 'erro' && estado.erro === 'configuracao';
  }

  function atualizarCabecalho() {
    if (popup && popup.tipo === 'evento') elementos.titulo.textContent = t('popup.novo-evento');
    else if (popup) elementos.titulo.textContent = t(popup.tarefa ? 'popup.editar-tarefa' : 'popup.nova-tarefa');
    else if (configurando()) elementos.titulo.textContent = t('titulo.configurar');
    else if (modo === 'tarefas') elementos.titulo.textContent = t('titulo.tarefas');
    else elementos.titulo.textContent = t('titulo.agenda');
    document.documentElement.lang = t.local;
    mostrarFixado();

    // + : novo evento (agenda) ou nova tarefa (tela de tarefas). Só aparece quando dá para usar.
    const dicaMais = modo === 'tarefas' ? t('botao.criar-tarefa') : t('botao.criar');
    elementos.criarEvento.title = dicaMais;
    elementos.criarEvento.setAttribute('aria-label', dicaMais);
    const prontoParaCriar = modo === 'tarefas' ? estadoTarefas.status === 'ok' : estado.status === 'ok';
    elementos.criarEvento.hidden = Boolean(popup) || configurando() || estado.status !== 'ok' || !prontoParaCriar;

    // Botão de tarefas: mostra para onde ele leva ("Tarefas" ou "Agenda")
    elementos.tarefas.hidden = Boolean(popup) || configurando();
    elementos.tarefas.setAttribute('aria-pressed', String(modo === 'tarefas'));
    const destino = modo === 'tarefas' ? 'agenda' : 'tarefas';
    if (elementos.tarefas.dataset.destino !== `${destino}|${t.idioma}`) {
      elementos.tarefas.dataset.destino = `${destino}|${t.idioma}`;
      elementos.tarefas.innerHTML = destino === 'tarefas' ? ICONE_TAREFAS : ICONE_AGENDA;
      elementos.tarefas.append(criar('span', 'rotulo-botao', t(destino === 'tarefas' ? 'botao.tarefas' : 'botao.agenda')));
    }
    const dicaTarefas = modo === 'tarefas' ? t('botao.voltar-agenda') : t('botao.ver-tarefas');
    elementos.tarefas.title = dicaTarefas;
    elementos.tarefas.setAttribute('aria-label', dicaTarefas);
  }

  function desenhar() {
    const agora = Date.now();
    atualizarCabecalho();

    // Só anima quando algo realmente mudou (troca de tela ou nova lista)
    const assinatura = JSON.stringify([
      modo, estado.status, estado.erro, estado.eventos, estadoTarefas, lembretes,
      lembreteAberto, [...concluindo], erroTarefa, dataNoFuso(new Date(agora)), t.idioma,
      confirmando, [...excluindo],
    ]);
    const mudou = assinatura !== assinaturaAnterior;
    assinaturaAnterior = assinatura;

    // Nas atualizações do relógio, só a agenda precisa ser refeita
    // (assim um formulário em preenchimento não é apagado)
    const agendaNaTela = modo === 'agenda' && estado.status === 'ok';
    if (!mudou && !agendaNaTela) return;
    if (!mudou && elementos.conteudo.contains(document.activeElement)
      && document.activeElement.matches('input')) return;

    let partes;
    if (configurando() || estado.status !== 'ok') partes = desenharEstado();
    else if (modo === 'tarefas') partes = desenharTarefas(agora);
    else partes = desenharProximos(agora);

    // Troca de tela (ou de estado) volta ao topo e anima; o resto mantém a rolagem
    const tela = [modo, estado.status, estado.erro].join('|');
    const telaNova = tela !== telaAnterior;
    telaAnterior = tela;
    const rolagem = elementos.conteudo.scrollTop;
    elementos.conteudo.replaceChildren(...partes);

    if (telaNova) {
      elementos.conteudo.scrollTop = 0;
      elementos.conteudo.classList.remove('entrar');
      void elementos.conteudo.offsetWidth; // reinicia a animação
      elementos.conteudo.classList.add('entrar');
    } else {
      elementos.conteudo.scrollTop = rolagem; // mantém a rolagem
    }
  }

  function alternarTarefas() {
    modo = modo === 'tarefas' ? 'agenda' : 'tarefas';
    lembreteAberto = null;
    confirmando = null;
    erroTarefa = null;
    if (modo === 'tarefas') window.agenda.atualizarTarefas();
    desenhar();
  }

  // ---------- Altura automática ----------
  new ResizeObserver(() => {
    window.agenda.ajustarAltura(Math.ceil(elementos.widget.getBoundingClientRect().height));
  }).observe(elementos.widget);

  // ---------- Arrastar a janela pelo fundo ----------
  // O arraste só começa depois que o mouse anda alguns pixels:
  // assim um clique simples num evento abre o evento.
  let toque = null;
  let arrastando = false;
  elementos.widget.addEventListener('pointerdown', (evento) => {
    if (evento.button !== 0) return;
    if (evento.target.closest('button, input, label, a, form, select, textarea, .confirmar')) return;
    const c = elementos.conteudo;
    if (evento.target === c && evento.offsetX >= c.clientWidth) return; // barra de rolagem
    toque = { x: evento.screenX, y: evento.screenY, id: evento.pointerId };
  });

  elementos.widget.addEventListener('pointermove', (evento) => {
    if (!toque || arrastando || evento.pointerId !== toque.id) return;
    if (Math.hypot(evento.screenX - toque.x, evento.screenY - toque.y) < 4) return;
    arrastando = true;
    elementos.widget.setPointerCapture(evento.pointerId);
    window.agenda.iniciarArraste();
  });

  function pararArraste() {
    toque = null;
    if (!arrastando) return;
    arrastando = false;
    acabouDeArrastar = true;
    setTimeout(() => { acabouDeArrastar = false; }, 0);
    window.agenda.finalizarArraste();
  }
  elementos.widget.addEventListener('pointerup', pararArraste);
  elementos.widget.addEventListener('pointercancel', pararArraste);
  elementos.widget.addEventListener('lostpointercapture', pararArraste);
  window.addEventListener('blur', pararArraste);

  // Depois de arrastar, o "clique" que vem junto não abre nada
  elementos.widget.addEventListener('click', (evento) => {
    if (acabouDeArrastar) {
      evento.stopPropagation();
      evento.preventDefault();
    }
  }, true);

  // ---------- Botões e atalhos ----------
  elementos.tarefas.addEventListener('click', alternarTarefas);
  elementos.criarEvento.addEventListener('click', aoClicarMais);
  // Ctrl+Alt+N (de qualquer lugar) ou "Novo evento" no menu da bandeja
  window.agenda.aoPedirNovoEvento(() => {
    if (popup && popup.tipo === 'evento') return;
    if (estado.status !== 'ok' || configurando()) return; // ainda não conectado
    fecharPopup();
    abrirPopup({ tipo: 'evento' });
  });

  // Esc fecha, nesta ordem: popup, confirmação de exclusão, painel do sininho
  window.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape') return;
    if (popup) {
      if (!elementos.popup.querySelector('button[type="submit"]:disabled')) fecharPopup();
    } else if (confirmando) {
      if (!excluindo.has(confirmando.id)) {
        confirmando = null;
        desenhar();
      }
    } else if (lembreteAberto) {
      lembreteAberto = null;
      desenhar();
    }
  });

  // Botão de fixar: mantém o widget na frente de todas as janelas
  let fixado = false;
  function mostrarFixado() {
    elementos.fixar.setAttribute('aria-pressed', String(fixado));
    const dica = fixado ? t('botao.desafixar') : t('botao.fixar');
    elementos.fixar.title = dica;
    elementos.fixar.setAttribute('aria-label', dica);
  }
  elementos.fixar.addEventListener('click', () => {
    fixado = !fixado;
    window.agenda.fixar(fixado);
    mostrarFixado();
  });
  window.agenda.obterFixado().then((valor) => {
    fixado = Boolean(valor);
    mostrarFixado();
  });

  // ---------- Dados vindos do processo principal ----------
  window.agenda.aoMudarEstado((novo) => {
    estado = novo;
    desenhar();
  });
  window.agenda.aoMudarTarefas((novo) => {
    estadoTarefas = novo;
    desenhar();
  });
  window.agenda.aoMudarLembretes((novo) => {
    lembretes = novo;
    desenhar();
  });
  window.agenda.aoMudarIdioma((idioma) => {
    definirIdioma(idioma);
    assinaturaAnterior = '';
    desenhar();
  });
  Promise.all([
    window.agenda.obterEstado(), window.agenda.obterTarefas(), window.agenda.obterLembretes(),
    window.agenda.obterIdioma(),
  ])
    .then(([inicial, tarefas, cfg, idioma]) => {
      definirIdioma(idioma);
      estado = inicial;
      estadoTarefas = tarefas;
      lembretes = cfg;
      desenhar();
    });

  // Atualiza o "Em 25 min" a cada 30 segundos
  setInterval(desenhar, 30 * 1000);
  desenhar();
}

// Exporta as funções para testes automáticos (fora do widget)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    definirIdioma, dataNoFuso, hora, adicionarDias, inicioDoDia, rotuloDoDia,
    textoDoHorario, textoDoTempoRestante, montarProximos,
    textoDuracao, intercalarLivres, minutosDoLembrete, textoMinutos, rotuloDoPrazo, organizarTarefas,
  };
}
