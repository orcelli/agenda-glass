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

  const elementos = {
    widget: document.getElementById('widget'),
    titulo: document.getElementById('titulo'),
    fixar: document.getElementById('botao-fixar'),
    criarEvento: document.getElementById('botao-criar'),
    tarefas: document.getElementById('botao-tarefas'),
    conteudo: document.getElementById('conteudo'),
  };

  let modo = 'agenda'; // 'agenda' ou 'tarefas'
  let estado = { status: 'carregando', erro: null, eventos: [] };
  let estadoTarefas = { status: 'carregando', erro: null, tarefas: [] };
  let lembretes = { ativo: false, modo: 'marcados', padrao: 10, porEvento: {}, presets: [5, 10, 15, 30, 60] };
  let lembreteAberto = null; // id do evento com o painel do sininho aberto
  const concluindo = new Set(); // tarefas sendo concluídas agora
  let erroTarefa = null;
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
      for (const t of grupo.itens) bloco.append(criarTarefa(t, hoje, variasListas));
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
    if (tf.link) {
      item.title = t('tarefas.dica');
      tornarClicavel(texto, t('tarefas.rotulo', { titulo: tf.titulo }), () => window.agenda.abrirTarefa(tf.id));
    }

    item.append(marcar, texto);
    return item;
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
    if (configurando()) elementos.titulo.textContent = t('titulo.configurar');
    else if (modo === 'tarefas') elementos.titulo.textContent = t('titulo.tarefas');
    else elementos.titulo.textContent = t('titulo.agenda');
    document.documentElement.lang = t.local;
    elementos.criarEvento.title = t('botao.criar');
    elementos.criarEvento.setAttribute('aria-label', t('botao.criar'));
    mostrarFixado();

    elementos.tarefas.hidden = configurando();
    elementos.tarefas.setAttribute('aria-pressed', String(modo === 'tarefas'));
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
    if (evento.target.closest('button, input, label, a, form')) return;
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
  elementos.criarEvento.addEventListener('click', () => window.agenda.abrirLink('criar-evento'));

  window.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && lembreteAberto) {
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
