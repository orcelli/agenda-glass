// =============================================================
// preload.js — a "ponte segura" entre a tela e o processo principal
// -------------------------------------------------------------
// A tela (renderer) não tem acesso direto ao computador, por
// segurança. Este arquivo libera só algumas funções simples e
// controladas, disponíveis na tela como "window.agenda".
// =============================================================
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('agenda', {
  // ---------- Agenda ----------
  obterEstado: () => ipcRenderer.invoke('agenda:obter'),
  aoMudarEstado: (funcao) => {
    ipcRenderer.on('agenda:estado', (_evento, estado) => funcao(estado));
  },
  atualizar: () => ipcRenderer.send('agenda:atualizar'),
  conectar: () => ipcRenderer.send('agenda:conectar'),
  cancelarLogin: () => ipcRenderer.send('agenda:cancelar'),
  abrirEvento: (id) => ipcRenderer.send('evento:abrir', id),
  // dados: { titulo, calendarioId, diaInteiro, data, dataFim, horaInicio, horaFim, descricao }
  criarEvento: (dados) => ipcRenderer.invoke('evento:criar', dados),
  excluirEvento: (id) => ipcRenderer.invoke('evento:excluir', id),
  // Atalho Ctrl+Alt+N ou menu da bandeja: abrir o formulário de novo evento
  aoPedirNovoEvento: (funcao) => {
    ipcRenderer.on('popup:novo-evento', () => funcao());
  },

  // ---------- Tarefas (Google Tasks) ----------
  obterTarefas: () => ipcRenderer.invoke('tarefas:obter'),
  aoMudarTarefas: (funcao) => {
    ipcRenderer.on('tarefas:estado', (_evento, estado) => funcao(estado));
  },
  atualizarTarefas: () => ipcRenderer.send('tarefas:atualizar'),
  concluirTarefa: (listaId, tarefaId) => ipcRenderer.invoke('tarefa:concluir', listaId, tarefaId),
  abrirTarefa: (id) => ipcRenderer.send('tarefa:abrir', id),
  // dados: { titulo, notas, prazo ('AAAA-MM-DD' ou null) }
  criarTarefa: (listaId, dados) => ipcRenderer.invoke('tarefa:criar', listaId, dados),
  editarTarefa: (listaId, tarefaId, dados) => ipcRenderer.invoke('tarefa:editar', listaId, tarefaId, dados),
  excluirTarefa: (listaId, tarefaId) => ipcRenderer.invoke('tarefa:excluir', listaId, tarefaId),

  // ---------- Lembretes ----------
  obterLembretes: () => ipcRenderer.invoke('lembretes:obter'),
  aoMudarLembretes: (funcao) => {
    ipcRenderer.on('lembretes:estado', (_evento, dados) => funcao(dados));
  },
  // minutos: número; 0 = desligar para este evento; null = voltar ao padrão
  definirLembrete: (id, minutos) => ipcRenderer.send('lembrete:definir', id, minutos),

  // ---------- Janela ----------
  ajustarAltura: (altura) => ipcRenderer.send('janela:altura', altura),
  obterFixado: () => ipcRenderer.invoke('janela:obterFixado'),
  fixar: (valor) => ipcRenderer.send('janela:fixar', valor),
  iniciarArraste: () => ipcRenderer.send('arraste:inicio'),
  finalizarArraste: () => ipcRenderer.send('arraste:fim'),

  // ---------- Idioma ('pt' ou 'en') ----------
  obterIdioma: () => ipcRenderer.invoke('idioma:obter'),
  aoMudarIdioma: (funcao) => {
    ipcRenderer.on('idioma:mudou', (_evento, idioma) => funcao(idioma));
  },

  // ---------- Configuração ----------
  salvarChaves: (chaves) => ipcRenderer.invoke('chaves:salvar', chaves),
  // Abre uma página da lista fechada (Google Cloud, criar evento, guia)
  abrirLink: (id) => ipcRenderer.send('link:abrir', id),
});
