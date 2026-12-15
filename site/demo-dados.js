// =============================================================
// demo-dados.js — faz a tela do widget funcionar na página, sem Google
// -------------------------------------------------------------
// Substitui o window.agenda (que no app vem do preload.js) por uma
// versão de mentira, com compromissos e tarefas de exemplo. Tudo o que
// a pessoa cria ou exclui na demonstração fica só na memória da página.
// =============================================================
'use strict';

(function () {
  // ?lang=en mostra a demonstração em inglês; ?cena=... abre direto numa tela
  // (usado para tirar os prints do README): agenda, novo, tarefas, excluir,
  // editar, lembrete, config
  const parametros = new URLSearchParams(location.search);
  const idioma = parametros.get('lang') === 'en' ? 'en' : 'pt';
  const cena = parametros.get('cena') || '';
  const en = idioma === 'en';
  const txt = (pt, ing) => (en ? ing : pt);
  const agora = new Date();
  const hora = (dias, h, m) => {
    const x = new Date(agora);
    x.setDate(x.getDate() + dias);
    x.setHours(h, m, 0, 0);
    return x.toISOString();
  };
  const dia = (dias) => {
    const x = new Date(agora);
    x.setDate(x.getDate() + dias);
    return x.toLocaleDateString('en-CA');
  };
  const h = agora.getHours();
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  let proximoId = 1;

  let estado = {
    status: 'ok',
    erro: null,
    podeEditar: true,
    calendarios: [
      { id: 'pessoal', nome: txt('Pessoal', 'Personal'), principal: true },
      { id: 'trabalho', nome: txt('Trabalho', 'Work') },
    ],
    eventos: [
      { id: 'e1', titulo: txt('Revisão do projeto com o cliente', 'Project review with the client'), inicio: hora(0, h, 0), fim: hora(0, h + 1, 30), cor: '#7ae7bf', editavel: true, link: null },
      { id: 'e2', titulo: txt('Academia', 'Gym'), inicio: hora(0, h + 3, 0), fim: hora(0, h + 4, 0), cor: '#ffb878', editavel: true, recorrente: true },
      { id: 'e3', titulo: txt('Reunião de planejamento', 'Planning meeting'), inicio: hora(1, 9, 0), fim: hora(1, 10, 0), cor: '#a4bdfc', editavel: true },
      { id: 'e4', titulo: txt('Almoço com a equipe', 'Team lunch'), inicio: hora(1, 12, 30), fim: hora(1, 13, 30), cor: '#a4bdfc', editavel: true },
      { id: 'e5', titulo: txt('Dentista', 'Dentist'), inicio: hora(2, 16, 0), fim: hora(2, 17, 0), cor: '#ff887c', editavel: true },
      { id: 'e6', titulo: txt('Aniversário da Ana', 'Ana’s birthday'), inicio: dia(3), fim: dia(4), diaInteiro: true, cor: '#dbadff', editavel: false },
    ],
  };
  let tarefas = {
    status: 'ok',
    erro: null,
    listas: [{ id: 'l1', titulo: txt('Minhas tarefas', 'My Tasks') }, { id: 'l2', titulo: txt('Trabalho', 'Work') }],
    tarefas: [
      { id: 't1', listaId: 'l2', lista: txt('Trabalho', 'Work'), titulo: txt('Enviar o relatório do mês', 'Send the monthly report'), notas: '', prazo: dia(-1), posicao: '1' },
      { id: 't2', listaId: 'l1', lista: txt('Minhas tarefas', 'My Tasks'), titulo: txt('Pagar a conta de luz', 'Pay the electricity bill'), notas: '', prazo: dia(0), posicao: '1' },
      { id: 't3', listaId: 'l2', lista: txt('Trabalho', 'Work'), titulo: txt('Preparar a apresentação', 'Prepare the presentation'), notas: txt('Usar os números do trimestre', 'Use the quarterly numbers'), prazo: dia(2), posicao: '2' },
      { id: 't4', listaId: 'l1', lista: txt('Minhas tarefas', 'My Tasks'), titulo: txt('Comprar presente', 'Buy a gift'), notas: '', prazo: null, posicao: '2' },
    ],
  };
  let lembretes = { ativo: true, modo: 'marcados', padrao: 10, porEvento: { e1: 10 }, presets: [5, 10, 15, 30, 60] };

  if (cena === 'config') estado = { ...estado, status: 'erro', erro: 'configuracao' };

  const ouvintes = { agenda: [], tarefas: [], lembretes: [], novo: [] };
  const avisar = (canal, valor) => ouvintes[canal].forEach((f) => f(valor));
  const mudarAgenda = (m) => { estado = { ...estado, ...m }; avisar('agenda', estado); };
  const mudarTarefas = (m) => { tarefas = { ...tarefas, ...m }; avisar('tarefas', tarefas); };

  window.agenda = {
    obterEstado: async () => estado,
    aoMudarEstado: (f) => ouvintes.agenda.push(f),
    atualizar() {},
    conectar() {},
    cancelarLogin() {},
    abrirEvento() {},
    async criarEvento(d) {
      await esperar(350);
      const inicio = d.diaInteiro ? d.data : new Date(`${d.data}T${d.horaInicio}`).toISOString();
      const fim = d.diaInteiro ? dia(Math.round((Date.parse(d.data) - Date.parse(dia(0))) / 864e5) + 1) : new Date(`${d.data}T${d.horaFim}`).toISOString();
      mudarAgenda({ eventos: [...estado.eventos, { id: `n${proximoId++}`, titulo: d.titulo, inicio, fim, diaInteiro: d.diaInteiro, cor: d.calendarioId === 'trabalho' ? '#a4bdfc' : '#7ae7bf', editavel: true }] });
      return { ok: true };
    },
    async excluirEvento(id) {
      await esperar(350);
      mudarAgenda({ eventos: estado.eventos.filter((e) => e.id !== id) });
      return { ok: true };
    },
    aoPedirNovoEvento: (f) => ouvintes.novo.push(f),

    obterTarefas: async () => tarefas,
    aoMudarTarefas: (f) => ouvintes.tarefas.push(f),
    atualizarTarefas() {},
    async concluirTarefa(_l, id) {
      await esperar(350);
      mudarTarefas({ tarefas: tarefas.tarefas.filter((t) => t.id !== id) });
      return { ok: true };
    },
    abrirTarefa() {},
    async criarTarefa(listaId, d) {
      await esperar(350);
      const lista = tarefas.listas.find((l) => l.id === listaId) || tarefas.listas[0];
      mudarTarefas({ tarefas: [...tarefas.tarefas, { id: `n${proximoId++}`, listaId: lista.id, lista: lista.titulo, posicao: '9', ...d }] });
      return { ok: true };
    },
    async editarTarefa(_l, id, d) {
      await esperar(350);
      mudarTarefas({ tarefas: tarefas.tarefas.map((t) => (t.id === id ? { ...t, ...d } : t)) });
      return { ok: true };
    },
    async excluirTarefa(_l, id) {
      await esperar(350);
      mudarTarefas({ tarefas: tarefas.tarefas.filter((t) => t.id !== id) });
      return { ok: true };
    },

    obterLembretes: async () => lembretes,
    aoMudarLembretes: (f) => ouvintes.lembretes.push(f),
    definirLembrete(id, valor) {
      const porEvento = { ...lembretes.porEvento };
      if (valor === null) delete porEvento[id];
      else porEvento[id] = valor;
      lembretes = { ...lembretes, porEvento };
      avisar('lembretes', lembretes);
    },

    ajustarAltura() {},
    obterFixado: async () => false,
    fixar() {},
    iniciarArraste() {},
    finalizarArraste() {},
    obterIdioma: async () => idioma,
    aoMudarIdioma() {},
    salvarChaves: async () => ({ ok: true }),
    abrirLink() {},
  };

  // Abre a tela pedida em ?cena=, clicando como uma pessoa faria
  if (cena && cena !== 'agenda' && cena !== 'config') {
    const passo = (ms) => new Promise((r) => setTimeout(r, ms));
    const clicar = (sel, i = 0) => { const el = document.querySelectorAll(sel)[i]; if (el) el.click(); return el; };
    window.addEventListener('load', async () => {
      await passo(400);
      if (cena === 'novo') {
        clicar('#botao-criar');
        await passo(100);
        const campo = document.querySelector('#popup input[type="text"]');
        if (campo) campo.value = txt('Café com a Marina', 'Coffee with Marina');
      } else if (cena === 'excluir') {
        clicar('.cartao .lixeira', 2);
      } else if (cena === 'lembrete') {
        clicar('.cartao .sino', 0);
      } else if (cena === 'tarefas' || cena === 'editar') {
        clicar('#botao-tarefas');
        await passo(150);
        if (cena === 'editar') clicar('.tarefa-texto', 2);
      }
      await passo(100);
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    });
  }
}());
