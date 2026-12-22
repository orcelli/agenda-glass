# Histórico do projeto

Resumo do que aconteceu com o Agenda Glass até aqui. O histórico de versões, item por item, está no [CHANGELOG](../CHANGELOG.md).

## 3 de dezembro de 2026: o visual e a versão 1.6.0

- **Exploração visual no Claude (Design).** Dez variações de Liquid Glass para o mesmo widget, com os mesmos compromissos: Clássico claro, Clássico escuro, Gelo fosco, Cristal, Aurora, Âmbar, Grafite (estilo Mica), Neon, Bolha líquida e Minimal compacto. Na época, o código usava a variação 01 (Clássico).
- **Rodada 2: Montserrat.** As duas favoritas, Gelo fosco e Neon, lado a lado em Segoe UI e em Montserrat, mais dez variações novas em Montserrat, mais transparentes (Gelo líquido, Gelo neon, Neon líquido, Neon violeta, Água, Vidro duplo, Prisma, Neon fosco, Gota e Gelo cromado).
- **Design completo do app.** As telas e estados (próximos compromissos e agenda da semana nos temas claro e escuro, estado vazio, erro, primeiro acesso, conta desconectada, menu da bandeja, página "Pronto!" do navegador) e a especificação de cores, tipografia e medidas.
- **Versão 1.6.0 publicada no GitHub** (`Orcelli/agenda-glass`), num único commit com o app inteiro. Ela saiu com o visual **Grafite**, sempre no modo escuro, e a escolha de temas foi retirada. O app ficou instalado em `C:\dev\Agenda Glass`.

## 15 de dezembro de 2026: migração para o código e versão 1.7.0

- **Tudo numa pasta só.** O projeto foi trazido para o Claude Code. A pasta instalada (`C:\dev\Agenda Glass`) era só o app pronto; o código veio do GitHub e foi conferido: era idêntico ao que estava instalado. Agora tudo fica em `C:\dev\agenda-glass`: o código na raiz, o programa em `app/` e os designs em `design/`. A instalação antiga e o zip antigo foram para a Lixeira.
- **Versão 1.7.0.** Criar e excluir eventos e criar, editar e excluir tarefas pelo próprio widget, sem abrir o navegador. Cabeçalho reorganizado, com o botão de tarefas em destaque.
- **Versões marcadas no git** (`v1.6.0` e `v1.7.0`) e uma página de download não listada, para compartilhar só com quem recebe o link.
- **GitHub como vitrine.** O README ganhou prints novos da 1.7.0 (português e inglês) e botão de download; a 1.6.0 e a 1.7.0 foram publicadas nas Releases, que também servem os downloads da página não listada.

## 22 de dezembro de 2026: versão 1.8.0, para Mac

- **macOS.** O mesmo app agora roda no Mac (Intel e Apple Silicon), na barra de menus, com atalhos de ⌘ e ícone próprio. Como o desenvolvimento é feito num PC com Windows, o .dmg é compilado pelo GitHub Actions num Mac do GitHub e anexado à Release.
