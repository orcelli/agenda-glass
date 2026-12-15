// =============================================================
// demo-dados.js — faz a tela do widget funcionar na página, sem Google
// -------------------------------------------------------------
// Substitui o window.agenda (que no app vem do preload.js) por uma
// versão de mentira, com compromissos e tarefas de exemplo. Tudo o que
// a pessoa cria ou exclui na demonstração fica só na memória da página.
// =============================================================
'use strict';

(function () {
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
      { id: 'pessoal', nome: 'Pessoal', principal: true },
      { id: 'trabalho', nome: 'Trabalho' },
    ],
    eventos: [
      { id: 'e1', titulo: 'Revisão do projeto com o cliente', inicio: hora(0, h, 0), fim: hora(0, h + 1, 30), cor: '#7ae7bf', editavel: true, link: null },
      { id: 'e2', titulo: 'Academia', inicio: hora(0, h + 3, 0), fim: hora(0, h + 4, 0), cor: '#ffb878', editavel: true, recorrente: true },
      { id: 'e3', titulo: 'Reunião de planejamento', inicio: hora(1, 9, 0), fim: hora(1, 10, 0), cor: '#a4bdfc', editavel: true },
      { id: 'e4', titulo: 'Almoço com a equipe', inicio: hora(1, 12, 30), fim: hora(1, 13, 30), cor: '#a4bdfc', editavel: true },
      { id: 'e5', titulo: 'Dentista', inicio: hora(2, 16, 0), fim: hora(2, 17, 0), cor: '#ff887c', editavel: true },
      { id: 'e6', titulo: 'Aniversário da Ana', inicio: dia(3), fim: dia(4), diaInteiro: true, cor: '#dbadff', editavel: false },
    ],
  };
  let tarefas = {
    status: 'ok',
    erro: null,
    listas: [{ id: 'l1', titulo: 'Minhas tarefas' }, { id: 'l2', titulo: 'Trabalho' }],
    tarefas: [
      { id: 't1', listaId: 'l2', lista: 'Trabalho', titulo: 'Enviar o relatório do mês', notas: '', prazo: dia(-1), posicao: '1' },
      { id: 't2', listaId: 'l1', lista: 'Minhas tarefas', titulo: 'Pagar a conta de luz', notas: '', prazo: dia(0), posicao: '1' },
      { id: 't3', listaId: 'l2', lista: 'Trabalho', titulo: 'Preparar a apresentação', notas: 'Usar os números do trimestre', prazo: dia(2), posicao: '2' },
      { id: 't4', listaId: 'l1', lista: 'Minhas tarefas', titulo: 'Comprar presente', notas: '', prazo: null, posicao: '2' },
    ],
  };
  let lembretes = { ativo: true, modo: 'marcados', padrao: 10, porEvento: { e1: 10 }, presets: [5, 10, 15, 30, 60] };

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
    obterIdioma: async () => 'pt',
    aoMudarIdioma() {},
    salvarChaves: async () => ({ ok: true }),
    abrirLink() {},
  };
}());
