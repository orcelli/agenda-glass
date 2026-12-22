# Agenda Glass

[English](README.md) · **Português**

Um widget pequeno, com visual de vidro, para a área de trabalho do **Windows** e do **macOS**. Ele mostra seus próximos compromissos do **Google Agenda** e suas tarefas do **Google Tasks**, avisa antes dos eventos e se atualiza sozinho.

<!-- download -->
<p>
  <a href="https://github.com/Orcelli/agenda-glass/releases/latest/download/Agenda-Glass-Windows-x64.zip"><img alt="Baixar para Windows" src="https://img.shields.io/badge/Baixar_para_Windows-x64_·_zip-2b6fd6?style=for-the-badge&logo=windows&logoColor=white"></a>
  <a href="https://github.com/Orcelli/agenda-glass/releases/latest/download/Agenda-Glass-macOS.dmg"><img alt="Baixar para Mac" src="https://img.shields.io/badge/Baixar_para_Mac-Intel_+_Apple_Silicon_·_dmg-2b6fd6?style=for-the-badge&logo=apple&logoColor=white"></a>
  <a href="https://github.com/Orcelli/agenda-glass/releases/latest"><img alt="Versão mais recente" src="https://img.shields.io/github/v/release/Orcelli/agenda-glass?style=for-the-badge&label=vers%C3%A3o&color=1b2233"></a>
</p>

**Download:** clique num botão acima ou pegue o zip (Windows) ou o dmg (Mac) mais recente na página de [Releases](https://github.com/Orcelli/agenda-glass/releases) (todas as versões ficam lá, com o que mudou em cada uma). Depois siga a [Instalação](#instalação) aqui embaixo. Gratuito e de código aberto.
<!-- /download -->

<!-- telas -->
![Agenda Glass: próximos compromissos, criar evento e tarefas](docs/images/screens-pt.png)

![Excluir um evento com confirmação, editar uma tarefa e escolher um lembrete](docs/images/acoes-pt.png)
<!-- /telas -->

## O que ele faz

- **Próximos compromissos** de hoje e dos próximos 14 dias. O próximo aparece em destaque ("Em 25 min", "Agora").
- **Tempo livre** entre os compromissos ("Livre · 1 h 30"), para intervalos de 15 minutos ou mais.
- **Clique num compromisso** para abri-lo no Google Agenda.
- **Crie um evento** no próprio widget: o botão **+** ou **Ctrl+Alt+N** (**⌘⌥N** no Mac, de qualquer lugar) abre um formulário pequeno (título, data, horário, calendário). Sem abrir o navegador.
- **Exclua um evento**: passe o mouse, clique na lixeira e confirme. Num evento que se repete, só aquela ocorrência é excluída.
- **Lembretes**: clique no **sininho** de um compromisso e escolha 5, 10, 15, 30 min, 1 h ou outro tempo. O aviso chega como notificação do sistema.
- **Tarefas**: o botão **Tarefas** mostra suas tarefas do Google Tasks (atrasadas, hoje, próximas, sem data). Clique no círculo para concluir, na tarefa para editar (título, notas, data), no **+** para criar ou na lixeira para excluir.
- **Fixe** o widget na frente de todas as janelas, ou deixe-o na área de trabalho. Arraste para onde quiser; ele lembra a posição.
- Fica na **bandeja do sistema** no Windows ou na **barra de menus** no Mac (sem ícone na barra de tarefas nem no Dock), **abre sozinho ao ligar o computador** e se atualiza a cada 3 minutos e quando ele volta da suspensão.
- **Português e inglês**, conforme o idioma do sistema (dá para trocar no menu da bandeja).
- **Privado**: ele só muda sua agenda e suas tarefas quando você pede (criar, editar, excluir), e suas chaves e seu login ficam criptografados no seu PC. Nada vai para lugar nenhum além do Google.

## Instalação

Você precisa de Windows 10 ou 11 (64 bits) ou macOS 12 ou mais novo (Intel ou Apple Silicon), e de uma conta Google. A primeira configuração leva uns 15 minutos e só é feita uma vez.

### 1. Baixar e abrir

**No Windows:**

1. Baixe o **[Agenda-Glass-Windows-x64.zip](https://github.com/Orcelli/agenda-glass/releases/latest/download/Agenda-Glass-Windows-x64.zip)** (na página de [Releases](https://github.com/Orcelli/agenda-glass/releases)).
2. Clique com o botão direito no zip › **Extrair tudo…** e escolha uma pasta fixa, por exemplo `C:\Apps`. Não deixe na pasta Downloads.
3. Abra a pasta **Agenda Glass** e dê dois cliques em **`Agenda Glass.exe`**.
4. Se o Windows mostrar **"O Windows protegeu o computador"**, clique em **Mais informações** › **Executar assim mesmo**. Isso aparece porque o app não tem assinatura digital (que é paga). Só acontece na primeira vez.

**No Mac:**

1. Baixe o **[Agenda-Glass-macOS.dmg](https://github.com/Orcelli/agenda-glass/releases/latest/download/Agenda-Glass-macOS.dmg)**. O mesmo arquivo serve para Mac Intel e Apple Silicon (M1, M2, M3…).
2. Abra o dmg e arraste o **Agenda Glass** para **Aplicativos**.
3. Abra o **Agenda Glass** em Aplicativos. O macOS avisa que *não pode abrir* porque o desenvolvedor não foi identificado (o app não é autenticado pela Apple, o que exige uma conta paga). Clique em **OK**, abra **Ajustes do Sistema › Privacidade e Segurança**, role até o fim e clique em **Abrir Mesmo Assim** ao lado do Agenda Glass. Só acontece na primeira vez.
4. O widget não tem ícone no Dock: procure o **ícone de calendário na barra de menus**, no alto da tela. Clique nele para mostrar ou esconder o widget; clique com o botão direito (ou Control + clique) para abrir o menu.

> No Mac, ele é um widget flutuante na área de trabalho mais um ícone na barra de menus, e não um widget da Central de Notificações (esses só existem em apps nativos feitos em Swift).

O widget abre no canto superior direito da tela e mostra uma **tela de configuração com 4 passos**.

### 2. Criar suas chaves gratuitas no Google

O Google só deixa um app ler sua agenda se ele tiver chaves próprias. Você mesmo cria essas chaves, de graça, na sua conta Google. Ninguém mais usa.

No widget, cada passo é um botão que abre a página certa do Google Cloud. Faça na ordem, entrando com a **mesma conta Google da sua agenda**:

<!-- tela-config -->
<img src="docs/images/setup-pt.png" alt="Tela de configuração" width="300" align="right">
<!-- /tela-config -->

1. **Criar o projeto e ativar Agenda e Tasks.** Escolha **Criar projeto**, dê o nome `Agenda Glass` e clique em **Avançar** e **Ativar**. (Primeira vez no Google Cloud? Aceite os termos. Não precisa de cartão de crédito.)
2. **Configurar o acesso.** Clique em **Primeiros passos** e preencha: Nome do app `Agenda Glass` · E-mail de suporte: o seu · Público-alvo: **Externo** · E-mail de contato: o seu. Aceite a política e clique em **Criar**.
3. **Liberar o seu e-mail.** Na página **Público-alvo**, em **Usuários de teste**, clique em **+ Add users**, digite o seu Gmail e **Salve**. Sem isso, o login dá *"Erro 403: access_denied"*.
4. **Criar as chaves.** Clique em **+ Criar cliente** › Tipo de aplicativo **App para computador** › **Criar**. Copie o **ID do cliente** e a **Chave secreta do cliente** para o widget e clique em **Salvar e conectar**.

> ⚠️ O Google mostra a chave secreta só uma vez. Clique em **Baixar JSON** para guardar uma cópia.

<br clear="right">

### 3. Autorizar o acesso

1. O navegador abre a página de login do Google. Escolha a mesma conta.
2. Vai aparecer **"O Google não verificou este app"**. Isso é normal, porque o app é seu. Clique em **Avançado** › **Acessar Agenda Glass (não seguro)**.
3. Deixe **todas as caixas marcadas** (ver a agenda, criar e excluir eventos, ver e editar as tarefas) e clique em **Continuar**.
4. Quando aparecer **"Pronto!"**, feche a aba. Seus compromissos aparecem no widget em poucos segundos.

> Enquanto o projeto do Google estiver no modo **Em teste**, o Google pede um novo login **a cada 7 dias**. O widget mostra o botão **Conectar**; é só clicar.

## Como usar

| Para… | Faça isto |
|---|---|
| Mover o widget | Arraste por qualquer área vazia. |
| Abrir um compromisso | Clique nele. |
| Criar um compromisso | Botão **+** ou **Ctrl+Alt+N**, preencha e clique em **Criar evento**. |
| Excluir um compromisso | Passe o mouse, clique na **lixeira** e depois em **Excluir**. |
| Criar um lembrete | Clique no **sininho** do compromisso e escolha o tempo. |
| Ver as tarefas | Clique em **Tarefas**. Clique em **Agenda** para voltar. |
| Concluir uma tarefa | Clique no círculo ao lado dela. |
| Criar, editar ou excluir uma tarefa | Na tela de tarefas: **+** para criar, clique na tarefa para editar, **lixeira** para excluir. |
| Deixar na frente | Clique no **percevejo**. |
| Mostrar ou esconder | Clique no ícone da bandeja (Windows: perto do relógio, talvez na setinha **^**; Mac: na barra de menus). |
| Mais opções | Botão direito no ícone da bandeja: atualizar, lembretes, iniciar com o Windows / abrir ao iniciar sessão, idioma, conta do Google, sair. |

**Modos de lembrete** (ícone da bandeja › **Lembretes**): todos os eventos, só os que você marcar no sininho (padrão), ou seguir os lembretes do Google Agenda. O tempo escolhido no sininho de um compromisso sempre vale mais.

## Problemas comuns

| Problema | Solução |
|---|---|
| *"Erro 403: access_denied"* no navegador | Adicione seu Gmail em **Usuários de teste** (passo 3 da configuração) e clique em **Tentar de novo**. |
| *"Erro 401: invalid_client"* | A chave secreta foi colada errada. Ícone da bandeja › **Conta do Google** › **Trocar as chaves do Google Cloud** e cole de novo. |
| *"A Google Calendar/Tasks API ainda não está ativada"* | Clique em **Ativar a API** no widget e depois em **Ativar** no Google Cloud. Espere um minuto e clique em **Tentar de novo**. |
| Os lembretes não aparecem | Ícone da bandeja › **Lembretes** › **Testar uma notificação**. Se nada aparecer, ligue as notificações do Agenda Glass em **Configurações do Windows › Sistema › Notificações** e confira o **Não perturbe**. |
| Um calendário não aparece | No Google Agenda, confira se ele está marcado em **Minhas agendas**. |
| O widget sumiu | Clique no ícone dele na bandeja, perto do relógio. |
| Ctrl+Alt+N não faz nada | Outro programa usa esse atalho. Use o botão **+**. |
| Mac: *"Agenda Glass está danificado"* ou não abre | Use **Ajustes do Sistema › Privacidade e Segurança › Abrir Mesmo Assim** (passo 3 do Mac). Se ainda recusar, rode `xattr -cr "/Applications/Agenda Glass.app"` no Terminal e abra de novo. |
| Mac: o Chaveiro pede uma senha | O macOS pede uma vez para o Agenda Glass usar o Chaveiro, onde o login fica criptografado. Digite a senha do Mac e clique em **Sempre Permitir**. |

**Começar do zero:** saia pela bandeja, apague a pasta `%APPDATA%\Agenda Glass` (Windows: cole na barra de endereço do Explorador de Arquivos; Mac: `~/Library/Application Support/Agenda Glass`) e abra o app de novo.

**Atualizar:** saia pela bandeja, baixe o zip novo e extraia por cima da pasta antiga, substituindo os arquivos. Suas chaves, o login e as configurações continuam.

**Desinstalar:** desmarque **Iniciar com o Windows** (Mac: **Abrir ao iniciar sessão**) no menu da bandeja, saia, e apague o app (a pasta no Windows, o `Agenda Glass.app` no Mac) e a pasta de configurações acima.

## Privacidade e segurança

- O app conversa **só com o Google**, usando as suas próprias chaves. Não há servidor, rastreamento nem estatísticas.
- O app só muda sua agenda ou suas tarefas quando você faz isso no widget (criar, editar, concluir, excluir). Excluir sempre pede confirmação.
- Conectou antes da versão 1.7? Ao criar ou excluir, ele pede para **Conectar de novo** uma vez, para liberar a edição.
- Suas chaves e seu login ficam criptografados pelo Windows (Electron `safeStorage`) em `%APPDATA%\Agenda Glass`.
- O login usa OAuth 2.0 com PKCE pelo seu navegador. O app nunca vê a sua senha.

## Rodar pelo código-fonte

Precisa do [Node.js](https://nodejs.org) LTS.

```bash
git clone https://github.com/Orcelli/agenda-glass.git
cd agenda-glass
npm install
npm start          # abre o widget
npm run build      # gera o app do Windows em dist/win-unpacked
npm run build:mac  # gera o dmg do Mac (rode num Mac; o GitHub Actions faz isso a cada versão)
npm run instalar   # gera e instala o app em app/ (feche o widget antes)
npm run atualizar  # copia só o código para app/; o widget aberto reinicia sozinho
```

Em vez de colar as chaves no widget, você pode copiar `.env.example` com o nome `.env` e preencher `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`.

| Arquivo | Para que serve |
|---|---|
| `main.js` | Janela, menu da bandeja, lembretes, iniciar com o Windows, atalho. |
| `calendar.js` | Login no Google (OAuth + PKCE), cofre criptografado, chamadas às APIs do Agenda e do Tasks. |
| `preload.js` | Ponte segura entre a tela do widget e o app. |
| `renderer/` | A tela do widget: `index.html`, `styles.css`, `app.js` e os textos em `i18n.js`. |

Feito com [Electron](https://www.electronjs.org).

## Licença

[MIT](LICENSE). Sem vínculo com o Google. Google Agenda e Google Tasks são marcas da Google LLC.
