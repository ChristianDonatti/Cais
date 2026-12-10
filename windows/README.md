# Cais para Windows

App de links com notch no topo da tela, feito em Electron.

## Como usar

- **Instalar:** baixe `Cais-Setup-X.Y.Z.exe` na [página de versões](https://github.com/ChristianDonatti/cais/releases/latest) e abra. Ele se atualiza sozinho pelo GitHub. Quem não quer instalar pode usar `Cais-X.Y.Z-portatil.exe`, que só avisa quando sai versão nova.
- **Notch:** passe o mouse na pílula preta (por padrão no topo da tela, no centro). Ele tem as abas Links, Copiados, Prateleira, Tarefas e Foco.
- **Posição e tamanho:** clique com o botão direito no notch, ou vá em Configurações. Dá para fixar em 8 lugares (topo ou embaixo, à esquerda, no centro ou à direita, e nas laterais da tela, como uma aba em pé), escolher o monitor, o tamanho da pílula (inclusive uma versão fina, só uma linha) e o tamanho do painel. Nas posições à esquerda e à direita, ajuste a distância da borda para não cobrir os botões das janelas.
- **Quando atrapalhar** (para não cobrir as abas do navegador):
  - **Discreto:** vira uma linha fina que deixa os cliques passarem. Pare o mouse em cima para abrir.
  - **Escondido:** some de vez. Encoste o mouse na borda, no lugar dele, para abrir.
  - **Reservar espaço:** o Windows separa uma faixa só para o notch, como faz com a barra de tarefas. Janelas maximizadas ficam abaixo dele.
  - Discreto e escondido podem valer sempre, só com uma janela maximizada ou só nos apps da lista (já vem com os navegadores).
- **Estilo:** tema escuro, claro, do sistema ou translúcido; formato colado na borda ou flutuante; pílula completa, só com a hora ou vazia; abrir passando o mouse ou com clique; espera para abrir e transparência da pílula parada.
- **Tela cheia:** o notch some sozinho enquanto um jogo, vídeo ou apresentação ocupa a tela dele. Dá para desligar em Configurações.
- **Janela completa:** botão de expandir no notch, clique no ícone da bandeja ou `Ctrl + Alt + L`.
- **Fechar a janela:** o app continua rodando na bandeja. Para sair de vez, clique com o botão direito no ícone da bandeja e escolha Sair.

## Notas adesivas

- Aba **Notas** no notch, ou `Ctrl + Alt + N` em qualquer lugar para criar uma nota direto na área de trabalho.
- Cada nota pode ficar solta na tela, mudar de cor e ficar por cima das outras janelas (ícone de alfinete).
- **Formatação:** negrito (`Ctrl + B`), checklist (`Ctrl + Shift + L`) e lista com bolinhas (`Ctrl + Shift + 8`), também pelos botões da nota. Clique na caixinha para marcar um item como feito.
- Atalhos ao digitar no começo da linha: `- ` vira bolinha e `[] ` vira checklist. `Enter` continua a lista; `Enter` num item vazio sai dela.
- As notas sincronizam com os outros PCs e com o app Android.

## Controle de mídia

A aba **Mídia** do notch mostra o que está tocando no PC (Spotify, YouTube e outros sites no navegador, players do Windows) com capa, progresso e botões de tocar, pausar, anterior, próxima e volume. Clique na barra para pular para outro trecho. Enquanto toca, a pílula mostra a capa e o nome da música. Dá para desligar em Configurações.

## Ler o site ao salvar

Ao salvar um link, o app abre a página e pega o nome e a descrição do próprio site (para repositórios do GitHub, usa a descrição e a linguagem do projeto). A IA usa isso para escolher a coleção e as tags. Links salvos no celular sem coleção são organizados pelo PC na próxima sincronização.

## Sincronizar entre aparelhos

1. No primeiro PC, abra **Configurações > Sincronização** e clique em **Entrar com o GitHub**. O app mostra um código: digite no site do GitHub que abre e aprove.
2. Para ligar outro aparelho, clique em **Conectar outro aparelho** nesse PC:
   - **Celular:** no Cais para Android, toque em **Ler QR code do PC** e aponte para a tela.
   - **Outro PC:** clique em **Copiar código**, e no outro PC use **Tenho um código** e cole.
3. Links, coleções, notas, tarefas e copiados ficam iguais em todos.

Os dados ficam num gist secreto da sua conta do GitHub, criptografados. A chave fica só nos seus aparelhos e passa de um para o outro pelo QR code, por isso não mande esse código para ninguém. Cada aparelho grava o próprio arquivo e lê os dos outros, juntando as mudanças item por item. Se você editar a mesma coisa em dois lugares, fica a edição mais recente. Lembretes de tarefas só aparecem nos PCs.

## Atalhos

| Atalho | O que faz |
|---|---|
| `Ctrl + Alt + Espaço` | Abre o notch com a busca |
| `Ctrl + Alt + V` | Abre o histórico da área de transferência |
| `Ctrl + Alt + L` | Abre a janela completa |
| `Ctrl + Alt + N` | Cria uma nota adesiva na tela |
| `/` e `N` (na janela) | Buscar e novo link |

## IA (Gemini)

1. Gere uma chave gratuita em https://aistudio.google.com/apikey
2. No app, abra Configurações, cole a chave e clique em Testar e salvar.

A chave fica guardada criptografada pelo Windows no seu usuário.

## Onde ficam os dados

`%APPDATA%\Links Uteis\dados.json`. Também dá para abrir pela tela de Configurações.

## Primeira vez no Windows

O .exe não é assinado digitalmente. Por isso o Windows pode mostrar "O Windows protegeu o computador". Para abrir mesmo assim, clique em **Mais informações** e depois em **Executar assim mesmo**.

## Para mexer no código

Requisitos: Node.js 20 ou mais novo.

```
npm install
npm start          # roda o app em modo de desenvolvimento
npm run dist       # gera o .exe portátil em dist/
```

Estrutura:

- `src/main.js`: processo principal (janelas, notch, bandeja, atalhos, dados, Gemini, área de transferência, prateleira, tarefas e Pomodoro)
- `src/preload.js`: ponte segura entre as janelas e o processo principal
- `src/shared.js`: funções usadas pelos dois lados (links, GitHub, IA, calculadora)
- `src/manager/`: janela completa
- `src/notch/`: o notch
- `src/seed.json`: links que vêm na primeira abertura
