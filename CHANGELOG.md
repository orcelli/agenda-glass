# Histórico de versões

Todas as versões do Agenda Glass, da mais nova para a mais antiga.
Cada versão tem uma marca (tag) no git: `git checkout v1.7.0`, por exemplo.

## 1.8.0 — 22 de dezembro de 2026

Agora tem versão para Mac.

**Novidades**
- **Agenda Glass para macOS.** Um único .dmg funciona em Mac Intel e Apple Silicon. O widget flutua na área de trabalho, aparece em todas as mesas (Spaces) e mora na **barra de menus**, sem ícone no Dock: clique no ícone para mostrar ou esconder, clique direito para o menu.
- No Mac, os atalhos usam ⌘: **⌘⌥N** cria um evento e **⌘+Enter** salva um formulário. Os textos falam em barra de menus, macOS e "Abrir ao iniciar sessão".
- A versão do Mac é compilada pelo GitHub Actions num Mac de verdade e anexada à Release de cada versão.

**Para quem já usa no Windows**
- Nada muda no uso. O menu da bandeja foi reorganizado por dentro para servir aos dois sistemas.

## 1.7.0 — 15 de dezembro de 2026

Agora dá para mexer na agenda e nas tarefas sem sair do widget.

**Novidades**
- **Criar evento no próprio widget.** O botão **+** abre um formulário (título, data, dia inteiro, início e fim, calendário e descrição). O **Ctrl+Alt+N** e o item **Novo evento** da bandeja abrem o mesmo formulário. Antes, eles abriam o Google Agenda no navegador.
- **Excluir evento com confirmação.** Passe o mouse no cartão, clique na lixeira e confirme. Num evento que se repete, só aquela ocorrência é excluída. Eventos de calendários em que você não pode editar não mostram a lixeira.
- **Tarefas completas.** Na tela de tarefas: **+** cria uma tarefa (escolhendo a lista), clicar na tarefa abre a edição (título, notas, data ou sem data) e a lixeira exclui, com confirmação. Excluir uma tarefa avisa quando ela tem subtarefas.

**Mudanças**
- Cabeçalho reorganizado: **+** · **Tarefas** · fixar. O botão de tarefas virou uma pílula azul com ícone e nome ("Tarefas" ou "Agenda", para voltar) e o fixar ficou discreto, na ponta direita.
- Nova permissão do Google para editar eventos (`calendar.events`). Quem conectou antes da 1.7.0 vê **Conectar de novo** uma única vez, na primeira vez que criar ou excluir.
- Esc fecha, nesta ordem: formulário, confirmação de exclusão, painel do sininho. Ctrl+Enter salva os formulários.
- `npm run instalar` gera o app e o instala na pasta `app/` do projeto. `npm run atualizar` copia só o código, e o widget aberto reinicia sozinho.
- Os arquivos de design (10 variações de Liquid Glass, rodada em Montserrat e telas do app) agora ficam no projeto, em `design/`.

## 1.6.0 — 3 de dezembro de 2026

Primeira versão com histórico no git: o widget completo de Google Agenda e Google Tasks para Windows.

- **Próximos compromissos** de hoje e dos próximos 14 dias, com o próximo em destaque ("Em 25 min", "Agora").
- **Tempo livre** entre os compromissos ("Livre · 1 h 30"), a partir de 15 minutos.
- Clique num compromisso para abri-lo no Google Agenda.
- **Lembretes** pelo sininho (5, 10, 15, 30 min, 1 h ou outro tempo), como notificação do Windows. Três modos: todos os eventos, só os marcados ou os lembretes do próprio Google Agenda.
- **Tarefas do Google Tasks**: atrasadas, hoje, próximas e sem data, com o círculo para concluir.
- **Fixar** na frente de todas as janelas, arrastar para qualquer lugar (ele lembra a posição) e voltar sozinho para a tela se um monitor for desconectado.
- Fica na bandeja do sistema, inicia com o Windows, atualiza a cada 3 minutos e quando o PC volta da suspensão.
- Português e inglês, conforme o Windows (dá para trocar na bandeja).
- Configuração guiada em 4 passos, com as chaves do Google Cloud coladas no próprio widget e guardadas criptografadas.
- Visual Grafite (estilo Mica), sempre no modo escuro.
