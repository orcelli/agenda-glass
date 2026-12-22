// =============================================================
// i18n.js — textos do Agenda Glass em português e inglês
// -------------------------------------------------------------
// Usado pela tela (renderer) e pelo processo principal (main.js).
// O idioma segue o do sistema; dá para trocar no menu da bandeja.
// Para adicionar um idioma, copie o bloco "en" e traduza.
// =============================================================
'use strict';

(function (raiz) {
  const TEXTOS = {
    pt: {
      // Datas
      'dias': ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
      'meses': ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
      'data.curta': '{dia}, {d} de {mes}',
      'hoje': 'Hoje',
      'amanha': 'Amanhã',
      'ontem': 'Ontem',
      'dia-inteiro': 'Dia inteiro',
      'horario.em-diante': '{h} em diante',
      'horario.ate': 'até {h}',
      'falta.agora': 'Agora',
      'falta.min': 'Em {m} min',
      'falta.h': 'Em {h} h',
      'falta.h-min': 'Em {h} h {m} min',
      'falta.dias': 'Em {n} dias',
      'duracao.min': '{m} min',
      'duracao.h': '{h} h',
      'duracao.h-min': '{h} h {m}',

      // Cabeçalho
      'titulo.agenda': 'Próximos compromissos',
      'titulo.tarefas': 'Tarefas',
      'titulo.configurar': 'Configurar o Agenda Glass',
      'botao.criar': 'Novo evento (Ctrl+Alt+N)',
      'botao.criar-tarefa': 'Nova tarefa',
      'botao.fixar': 'Fixar na frente de todas as janelas',
      'botao.desafixar': 'Desafixar (voltar ao normal)',
      'botao.ver-tarefas': 'Ver tarefas',
      'botao.voltar-agenda': 'Voltar para a agenda',
      'botao.tarefas': 'Tarefas',
      'botao.agenda': 'Agenda',

      // Popups (novo evento, nova tarefa, editar tarefa)
      'popup.novo-evento': 'Novo evento',
      'popup.nova-tarefa': 'Nova tarefa',
      'popup.editar-tarefa': 'Editar tarefa',
      'campo.titulo': 'Título',
      'campo.titulo-evento': 'Ex.: Reunião com o cliente',
      'campo.titulo-tarefa': 'O que precisa ser feito?',
      'campo.data': 'Data',
      'campo.inicio': 'Início',
      'campo.fim': 'Fim',
      'campo.calendario': 'Calendário',
      'campo.descricao-rotulo': 'Descrição',
      'campo.descricao': 'Opcional',
      'campo.notas-rotulo': 'Notas',
      'campo.notas': 'Opcional',
      'campo.prazo': 'Data (opcional)',
      'campo.sem-data': 'Sem data',
      'campo.lista': 'Lista',
      'campo.na-lista': 'Na lista {lista}',
      'acao.criar-evento': 'Criar evento',
      'acao.criar-tarefa': 'Criar tarefa',
      'acao.salvar': 'Salvar',
      'acao.salvando': 'Salvando…',
      'acao.excluir': 'Excluir',
      'acao.excluindo': 'Excluindo…',

      // Excluir
      'excluir.evento': 'Excluir este evento do Google Agenda?',
      'excluir.tarefa': 'Excluir esta tarefa?',
      'excluir.recorrente': 'Ele se repete: só esta ocorrência será excluída.',
      'excluir.subtarefas': 'As subtarefas dela também serão excluídas.',
      'excluir.dica-evento': 'Excluir “{titulo}”',
      'excluir.dica-tarefa': 'Excluir “{titulo}”',

      // Erros ao criar, editar ou excluir
      'erro.titulo': 'Dê um título.',
      'erro.fim-antes': 'O fim precisa ser depois do início.',
      'erro.invalido': 'Confira a data e os horários.',
      'erro.escopo': 'Para criar e excluir por aqui, o Agenda Glass precisa de permissão para editar sua agenda e suas tarefas. Conecte de novo uma vez e aceite.',
      'erro.sem-acesso': 'Você não tem permissão para alterar este calendário.',
      'erro.api': 'A API do Google está desativada no seu projeto do Google Cloud.',
      'erro.geral': 'Não deu certo. Tente de novo.',

      // Agenda
      'livre': 'Livre · {d}',
      'vazio.agenda': 'Nenhum compromisso por enquanto ✨',
      'carregando.agenda': 'Carregando sua agenda…',
      'cartao.dica': 'Clique para abrir no Google Agenda',
      'cartao.rotulo': '{titulo}, {horario}. Abrir no Google Agenda',
      'sem-titulo': '(Sem título)',

      // Lembretes
      'sino.ligado': 'Lembrete {m} antes. Clique para mudar.',
      'sino.desligado': 'Criar lembrete para este evento',
      'sino.e': ' e ',
      'lembrete.pergunta': 'Avisar quanto tempo antes?',
      'lembrete.outro': 'Outro',
      'lembrete.outro-rotulo': 'Outro tempo, em minutos',
      'lembrete.sem': 'Sem lembrete',
      'lembrete.padrao': 'Usar o padrão',
      'lembrete.regra.todos': 'Padrão: {m} min antes de todos',
      'lembrete.regra.marcados': 'Padrão: só os eventos marcados',
      'lembrete.regra.google': 'Padrão: os lembretes do Google Agenda',
      'lembrete.nota': '{regra} · mude no menu da bandeja',

      // Tarefas
      'tarefas.atrasadas': 'Atrasadas',
      'tarefas.proximas': 'Próximas',
      'tarefas.sem-data': 'Sem data',
      'tarefas.carregando': 'Carregando suas tarefas…',
      'tarefas.vazio': 'Nenhuma tarefa pendente ✨',
      'tarefas.permissao': 'Para ver suas tarefas aqui, o Agenda Glass precisa de mais uma permissão do Google. É só autorizar de novo.',
      'tarefas.autorizar': 'Autorizar as tarefas',
      'tarefas.api': 'A Google Tasks API ainda não está ativada no seu projeto. Ative e depois clique em Tentar de novo.',
      'tarefas.erro': 'Não foi possível carregar suas tarefas.',
      'tarefas.erro-concluir': 'Não foi possível concluir a tarefa. Tente de novo.',
      'tarefas.concluir': 'Concluir: {titulo}',
      'tarefas.marcar': 'Marcar como concluída',
      'tarefas.dica': 'Clique para editar',
      'tarefas.rotulo': '{titulo}. Editar',
      'tarefas.abrir-google': 'Abrir no Google Tasks',

      // Botões e mensagens gerais
      'ativar-api': 'Ativar a API',
      'tentar-de-novo': 'Tentar de novo',
      'conectar': 'Conectar',
      'conectar-de-novo': 'Conectar de novo',
      'cancelar': 'Cancelar',
      'abrir-de-novo': 'Abrir de novo',
      'sem-internet': 'Sem conexão com a internet no momento.',
      'msg.api': 'A Google Calendar API ainda não está ativada no seu projeto do Google Cloud.',
      'msg.conectar': 'Conecte sua conta do Google para ver seus compromissos.',
      'msg.acesso-negado': 'O Google ainda não liberou sua conta para o Agenda Glass. No Google Cloud, em Público-alvo, adicione seu e-mail em Usuários de teste. Depois, tente de novo.',
      'msg.abrir-publico': 'Abrir Público-alvo',
      'msg.escopo': 'A permissão para ver a agenda foi desmarcada na tela do Google. Conecte de novo e deixe a caixa da agenda marcada.',
      'msg.rede-login': 'Sem conexão com a internet para entrar na sua conta.',
      'msg.geral': 'Não foi possível carregar sua agenda.',
      'msg.autorizando': 'Abrimos o navegador para você entrar na sua conta Google e autorizar o acesso.',

      // Configuração (tela das chaves)
      'config.intro': 'Configuração única, leva uns 5 minutos. Clique em cada passo, faça o que ele diz e volte aqui.',
      'config.passo1': 'Criar o projeto e ativar Agenda e Tasks',
      'config.dica1': 'Escolha "Criar projeto", dê o nome Agenda Glass e clique em Avançar e Ativar.',
      'config.passo2': 'Configurar o acesso',
      'config.dica2': 'Clique em Primeiros passos. Nome: Agenda Glass, e-mail: o seu. Público: Externo. Depois, Criar.',
      'config.passo3': 'Liberar o seu e-mail',
      'config.dica3': 'Em Usuários de teste, clique em Add users e adicione o seu Gmail.',
      'config.passo4': 'Criar as chaves',
      'config.dica4': 'Clique em Criar cliente. Tipo: App para computador. Clique em Criar e copie os dois valores para cá.',
      'config.abrir': 'Abrir no navegador',
      'config.id': 'ID do cliente',
      'config.segredo': 'Chave secreta do cliente',
      'config.salvar': 'Salvar e conectar',
      'config.guia': 'Ver o guia completo',
      'config.erro': 'Não foi possível salvar. Confira as chaves.',
      'chaves.id-invalido': 'O ID do cliente deve terminar com .apps.googleusercontent.com',
      'chaves.segredo-invalido': 'Confira a chave secreta: ela parece incompleta.',
      'chaves.sem-cripto': 'O Windows não liberou a criptografia. Use o arquivo .env (veja o guia).',
      'chaves.erro': 'Não foi possível salvar as chaves.',

      // Página que abre no navegador depois do login
      'login.ok.titulo': 'Pronto! ✨',
      'login.ok.texto': 'O Agenda Glass já está conectado à sua agenda. Você pode fechar esta aba.',
      'login.erro.titulo': 'Não foi possível conectar',
      'login.erro.texto': 'A autorização não foi concluída. Volte ao widget e clique em "Conectar" para tentar de novo.',

      // Menu da bandeja
      'menu.mostrar': 'Mostrar/ocultar',
      'menu.criar': 'Novo evento',
      'menu.atualizar': 'Atualizar agora',
      'menu.lembretes': 'Lembretes',
      'menu.ativar-lembretes': 'Ativar lembretes',
      'menu.todos': 'Avisar todos os eventos',
      'menu.marcados': 'Só os que eu marcar (sininho)',
      'menu.google': 'Seguir os lembretes do Google Agenda',
      'menu.antecedencia': 'Antecedência padrão ({m} min)',
      'menu.minutos-antes': '{m} minutos antes',
      'menu.testar': 'Testar uma notificação',
      'menu.iniciar-windows': 'Iniciar com o Windows',
      'menu.idioma': 'Idioma / Language',
      'menu.idioma-auto': 'Automático (Windows)',
      'menu.conta': 'Conta do Google',
      'menu.trocar-chaves': 'Trocar as chaves do Google Cloud',
      'menu.sair': 'Sair',

      // Notificações
      'aviso.agora': 'Começa agora',
      'aviso.min': 'Começa em {m} min',
      'aviso.h': 'Começa em {h} h',
      'aviso.h-min': 'Começa em {h} h {m} min',
      'aviso.teste': 'Os lembretes estão funcionando. ✨',
    },

    en: {
      'dias': ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      'meses': ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      'data.curta': '{dia}, {mes} {d}',
      'hoje': 'Today',
      'amanha': 'Tomorrow',
      'ontem': 'Yesterday',
      'dia-inteiro': 'All day',
      'horario.em-diante': 'from {h}',
      'horario.ate': 'until {h}',
      'falta.agora': 'Now',
      'falta.min': 'In {m} min',
      'falta.h': 'In {h} h',
      'falta.h-min': 'In {h} h {m} min',
      'falta.dias': 'In {n} days',
      'duracao.min': '{m} min',
      'duracao.h': '{h} h',
      'duracao.h-min': '{h} h {m}',

      'titulo.agenda': 'Upcoming events',
      'titulo.tarefas': 'Tasks',
      'titulo.configurar': 'Set up Agenda Glass',
      'botao.criar': 'New event (Ctrl+Alt+N)',
      'botao.criar-tarefa': 'New task',
      'botao.fixar': 'Keep on top of all windows',
      'botao.desafixar': 'Unpin (back to normal)',
      'botao.ver-tarefas': 'Show tasks',
      'botao.voltar-agenda': 'Back to calendar',
      'botao.tarefas': 'Tasks',
      'botao.agenda': 'Calendar',

      'popup.novo-evento': 'New event',
      'popup.nova-tarefa': 'New task',
      'popup.editar-tarefa': 'Edit task',
      'campo.titulo': 'Title',
      'campo.titulo-evento': 'e.g. Client meeting',
      'campo.titulo-tarefa': 'What needs to be done?',
      'campo.data': 'Date',
      'campo.inicio': 'Start',
      'campo.fim': 'End',
      'campo.calendario': 'Calendar',
      'campo.descricao-rotulo': 'Description',
      'campo.descricao': 'Optional',
      'campo.notas-rotulo': 'Notes',
      'campo.notas': 'Optional',
      'campo.prazo': 'Date (optional)',
      'campo.sem-data': 'No date',
      'campo.lista': 'List',
      'campo.na-lista': 'In list {lista}',
      'acao.criar-evento': 'Create event',
      'acao.criar-tarefa': 'Create task',
      'acao.salvar': 'Save',
      'acao.salvando': 'Saving…',
      'acao.excluir': 'Delete',
      'acao.excluindo': 'Deleting…',

      'excluir.evento': 'Delete this event from Google Calendar?',
      'excluir.tarefa': 'Delete this task?',
      'excluir.recorrente': 'It repeats: only this occurrence will be deleted.',
      'excluir.subtarefas': 'Its subtasks will be deleted too.',
      'excluir.dica-evento': 'Delete “{titulo}”',
      'excluir.dica-tarefa': 'Delete “{titulo}”',

      'erro.titulo': 'Add a title.',
      'erro.fim-antes': 'The end must be after the start.',
      'erro.invalido': 'Check the date and times.',
      'erro.escopo': 'To create and delete from here, Agenda Glass needs permission to edit your calendar and tasks. Connect again once and allow it.',
      'erro.sem-acesso': 'You are not allowed to change this calendar.',
      'erro.api': 'The Google API is turned off in your Google Cloud project.',
      'erro.geral': 'That did not work. Please try again.',

      'livre': 'Free · {d}',
      'vazio.agenda': 'Nothing scheduled for now ✨',
      'carregando.agenda': 'Loading your calendar…',
      'cartao.dica': 'Click to open in Google Calendar',
      'cartao.rotulo': '{titulo}, {horario}. Open in Google Calendar',
      'sem-titulo': '(No title)',

      'sino.ligado': 'Reminder {m} before. Click to change.',
      'sino.desligado': 'Add a reminder for this event',
      'sino.e': ' and ',
      'lembrete.pergunta': 'Remind me how long before?',
      'lembrete.outro': 'Other',
      'lembrete.outro-rotulo': 'Other time, in minutes',
      'lembrete.sem': 'No reminder',
      'lembrete.padrao': 'Use default',
      'lembrete.regra.todos': 'Default: {m} min before every event',
      'lembrete.regra.marcados': 'Default: only events you mark',
      'lembrete.regra.google': 'Default: your Google Calendar reminders',
      'lembrete.nota': '{regra} · change it in the tray menu',

      'tarefas.atrasadas': 'Overdue',
      'tarefas.proximas': 'Upcoming',
      'tarefas.sem-data': 'No date',
      'tarefas.carregando': 'Loading your tasks…',
      'tarefas.vazio': 'No pending tasks ✨',
      'tarefas.permissao': 'To show your tasks here, Agenda Glass needs one more Google permission. Just authorize again.',
      'tarefas.autorizar': 'Authorize tasks',
      'tarefas.api': 'The Google Tasks API is not enabled in your project yet. Enable it, then click Try again.',
      'tarefas.erro': 'Could not load your tasks.',
      'tarefas.erro-concluir': 'Could not complete the task. Please try again.',
      'tarefas.concluir': 'Complete: {titulo}',
      'tarefas.marcar': 'Mark as completed',
      'tarefas.dica': 'Click to edit',
      'tarefas.rotulo': '{titulo}. Edit',
      'tarefas.abrir-google': 'Open in Google Tasks',

      'ativar-api': 'Enable the API',
      'tentar-de-novo': 'Try again',
      'conectar': 'Connect',
      'conectar-de-novo': 'Connect again',
      'cancelar': 'Cancel',
      'abrir-de-novo': 'Open again',
      'sem-internet': 'No internet connection right now.',
      'msg.api': 'The Google Calendar API is not enabled in your Google Cloud project yet.',
      'msg.conectar': 'Connect your Google account to see your events.',
      'msg.acesso-negado': 'Google has not allowed your account for Agenda Glass yet. In Google Cloud, under Audience, add your email to Test users. Then try again.',
      'msg.abrir-publico': 'Open Audience',
      'msg.escopo': 'The calendar permission was unchecked on the Google screen. Connect again and leave the calendar box checked.',
      'msg.rede-login': 'No internet connection to sign in to your account.',
      'msg.geral': 'Could not load your calendar.',
      'msg.autorizando': 'We opened your browser so you can sign in to Google and allow access.',

      'config.intro': 'One-time setup, about 5 minutes. Click each step, do what it says and come back here.',
      'config.passo1': 'Create the project and enable Calendar and Tasks',
      'config.dica1': 'Choose "Create project", name it Agenda Glass, then click Next and Enable.',
      'config.passo2': 'Set up access',
      'config.dica2': 'Click Get started. Name: Agenda Glass, email: yours. Audience: External. Then Create.',
      'config.passo3': 'Allow your email',
      'config.dica3': 'Under Test users, click Add users and add your Gmail address.',
      'config.passo4': 'Create the keys',
      'config.dica4': 'Click Create client. Type: Desktop app. Click Create and paste both values here.',
      'config.abrir': 'Open in browser',
      'config.id': 'Client ID',
      'config.segredo': 'Client secret',
      'config.salvar': 'Save and connect',
      'config.guia': 'Open the full guide',
      'config.erro': 'Could not save. Please check the keys.',
      'chaves.id-invalido': 'The Client ID must end with .apps.googleusercontent.com',
      'chaves.segredo-invalido': 'Check the client secret: it looks incomplete.',
      'chaves.sem-cripto': 'Windows did not allow encryption. Use the .env file (see the guide).',
      'chaves.erro': 'Could not save the keys.',

      'login.ok.titulo': 'All set! ✨',
      'login.ok.texto': 'Agenda Glass is now connected to your calendar. You can close this tab.',
      'login.erro.titulo': 'Could not connect',
      'login.erro.texto': 'Authorization was not completed. Go back to the widget and click "Connect" to try again.',

      'menu.mostrar': 'Show/hide',
      'menu.criar': 'New event',
      'menu.atualizar': 'Refresh now',
      'menu.lembretes': 'Reminders',
      'menu.ativar-lembretes': 'Turn on reminders',
      'menu.todos': 'Remind me of every event',
      'menu.marcados': 'Only events I mark (bell)',
      'menu.google': 'Follow Google Calendar reminders',
      'menu.antecedencia': 'Default time ({m} min)',
      'menu.minutos-antes': '{m} minutes before',
      'menu.testar': 'Send a test notification',
      'menu.iniciar-windows': 'Start with Windows',
      'menu.idioma': 'Language / Idioma',
      'menu.idioma-auto': 'Automatic (Windows)',
      'menu.conta': 'Google account',
      'menu.trocar-chaves': 'Change Google Cloud keys',
      'menu.sair': 'Quit',

      'aviso.agora': 'Starting now',
      'aviso.min': 'Starts in {m} min',
      'aviso.h': 'Starts in {h} h',
      'aviso.h-min': 'Starts in {h} h {m} min',
      'aviso.teste': 'Reminders are working. ✨',
    },
  };

  // 'auto' segue o idioma do sistema: português se começar com "pt", senão inglês
  function resolverIdioma(escolha, localDoSistema) {
    if (escolha === 'pt' || escolha === 'en') return escolha;
    return /^pt\b/i.test(String(localDoSistema || '')) ? 'pt' : 'en';
  }

  // No Mac, alguns textos mudam: barra de menus em vez de bandeja, ⌘ em vez de Ctrl
  const NO_MAC = {
    pt: {
      'botao.criar': 'Novo evento (⌘⌥N)',
      'lembrete.nota': '{regra} · mude no ícone da barra de menus',
      'chaves.sem-cripto': 'O macOS não liberou o Chaveiro. Use o arquivo .env (veja o guia).',
      'menu.iniciar-windows': 'Abrir ao iniciar sessão',
      'menu.idioma-auto': 'Automático (macOS)',
    },
    en: {
      'botao.criar': 'New event (⌘⌥N)',
      'lembrete.nota': '{regra} · change it in the menu bar icon',
      'chaves.sem-cripto': 'macOS did not allow Keychain access. Use the .env file (see the guide).',
      'menu.iniciar-windows': 'Open at login',
      'menu.idioma-auto': 'Automatic (macOS)',
    },
  };
  const ehMac = typeof process !== 'undefined' && process.platform
    ? process.platform === 'darwin'
    : typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform || navigator.userAgent || '');
  if (ehMac) for (const idioma of Object.keys(NO_MAC)) Object.assign(TEXTOS[idioma], NO_MAC[idioma]);

  function tradutor(idioma) {
    const tabela = TEXTOS[idioma] || TEXTOS.en;
    const t = (chave, valores) => {
      let texto = chave in tabela ? tabela[chave] : (TEXTOS.en[chave] !== undefined ? TEXTOS.en[chave] : chave);
      if (typeof texto !== 'string' || !valores) return texto;
      for (const [nome, valor] of Object.entries(valores)) texto = texto.split(`{${nome}}`).join(String(valor));
      return texto;
    };
    t.idioma = idioma in TEXTOS ? idioma : 'en';
    t.local = t.idioma === 'pt' ? 'pt-BR' : 'en-US';
    return t;
  }

  const api = { TEXTOS, resolverIdioma, tradutor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.I18N = api;
}(typeof window !== 'undefined' ? window : globalThis));
