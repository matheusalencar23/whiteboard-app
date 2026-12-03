# Roadmap

O que falta fazer no quadro branco que mistura **Excalidraw** (desenho livre, visual de esboço) com **draw.io** (diagramas estruturados, formas conectadas, fluxogramas).

Os itens concluídos saem deste arquivo: o que o app já faz está no [README.md](README.md), a arquitetura no [CLAUDE.md](CLAUDE.md), e os detalhes de implementação de cada item feito ficam no histórico do git (as versões anteriores deste arquivo e as mensagens de commit).

## Ordem sugerida

1. Até 5/12/2026: [validar a publicação pela tag](#validar-a-publicação-pela-tag) com a `0.1.1` (só o README, já preparada).
2. [Automatizar o lançamento de versões](#automatizar-o-lançamento-de-versões).
3. [Demonstração no GitHub Pages](#demonstração-no-github-pages).
4. [Histórico por alterações](#histórico-por-alterações), e com ele o modo controlado.
5. Sem prazo: [pré-visualização ao vivo](#pré-visualização-ao-vivo-onchangelive), [acessibilidade do canvas](#acessibilidade-do-canvas) e, só do app, [sincronizar abas](#sincronizar-duas-abas-abertas-no-mesmo-board).

## Decisões tomadas

Valem para todo item novo.

- O traço de esboço do `roughjs` é o padrão. Cada elemento guarda um `seed` para o traço não mudar a cada redesenho, e o traço limpo é `roughness: 0`.
- O lápis não usa o `roughjs`: desenha uma curva suave direto no canvas, porque o roughjs duplicaria e tremeria o traço da mão.
- Formas sem preenchimento só são clicáveis pela borda, como no Excalidraw. Para mover uma forma vazia já selecionada, dá para arrastar pelo meio da caixa de seleção.
- As funcionalidades seguem o Excalidraw e o draw.io, mas o visual da interface é próprio ("caderno técnico"): toolbar, painéis, cores, seleção e alças não copiam o Excalidraw. Todos os valores visuais ficam em `src/lib/theme.ts`.
- Depois de criar uma forma, uma seta ou um texto, a ferramenta volta para a seleção com o elemento novo selecionado. O lápis continua ativo.
- A grade de fundo é só visual. O encaixe na grade e as guias de alinhamento foram testados e descartados.
- O formato salvo (o `.whiteboard.json`, o board no navegador e a área de transferência) tem um número de versão (`FORMAT_VERSION`, em `src/lib/migrations.ts`), e o que vem sem versão é a versão 0. Toda mudança no modelo que um board antigo não passaria na validação sobe a versão, ganha uma migração (a função que leva da versão anterior para a nova, sobre o JSON cru, antes da validação) e um arquivo de exemplo da versão nova em `src/lib/fixtures/`, que os testes abrem junto com os anteriores. Campos opcionais novos, que um board antigo já atende, não precisam de versão. Um arquivo de versão mais nova que a do código é recusado com um aviso próprio, sem tentar adivinhar.
- Os contêineres (raias e grupo com título) não têm vínculo com o conteúdo, como os frames do Excalidraw ou os contêineres do draw.io. Para mover o contêiner junto com o que está dentro, agrupa-se tudo com os grupos que já existem (`Ctrl+G`).
- As preferências da grade, do tema e do painel da biblioteca (aberto e grupos recolhidos) valem para todos os boards e não vão no arquivo do board.
- A persistência continua no `localStorage`. A troca pelo IndexedDB foi avaliada e descartada: o limite de uns 5 MB não incomoda com os boards de hoje, e a persistência vai ficar só neste app (veja a decisão abaixo), então não vale a complexidade de uma API assíncrona.
- A biblioteca npm não persiste nada. Ela recebe os dados e as preferências (board, viewport, nome, grade, tema, grupos recolhidos da biblioteca) e avisa das mudanças por callbacks; guardar é responsabilidade de quem usa. O `storage.ts`, a lista de boards e o salvamento com debounce ficam só no app (`apps/web`), que é um usuário da biblioteca. Código novo não deve ler nem gravar o `localStorage` fora do `storage.ts`, do `appBoardSaving.ts` e do `appPreferences.ts`.
- Os elementos guardam as cores do tema claro. O tema escuro só muda o desenho (`adaptColor`), e o canvas não é invertido por filtro CSS, porque isso inverteria também a seleção e a grade e faria a cor desenhada não bater com a escolhida.
- O board é uma biblioteca npm (`@sketchboard/react`, veja [Pacote](#pacote-sketchboardreact)). Código novo do board não deve depender das rotas, do `localStorage`, do `document` inteiro ou do tamanho da janela: navegação e persistência entram por funções e callbacks, os eventos de teclado ficam presos ao board e as medidas vêm do contêiner, não de `100vw`/`100vh`. Cada funcionalidade nova deve poder ser desligada pela configuração da biblioteca: botão, atalho e entrada na ajuda saem de um mesmo lugar (como `tools.ts` e `shortcuts.ts`), para serem escondidos juntos.
- O repositório é um monorepo com workspaces do npm: `packages/react` (o pacote publicado), `packages/ui` (os primitivos de interface, privado e embutido no build do pacote) e `apps/web` (o app). O app só importa o board pelo nome do pacote, nunca por caminho relativo. O pacote sai como `@sketchboard/react`, na organização `sketchboard` do npm (o `@sketchboard/ui` é privado, nunca publicado), e as versões saem de tags (`v0.1.0`), sem Changesets, enquanto houver um mantenedor só.
- A biblioteca npm é não controlada com ref imperativo: `initialData`, `onChange(scene, info)` uma vez por passo do histórico e `ref.updateScene(patch, { history: "clear" | "record" })`. O modo controlado (prop `elements`) foi avaliado e adiado: só funciona direito com o histórico por alterações e custaria o dobro sem atender um caso que o `updateScene` não atenda. Ele pode entrar depois como acréscimo, sem quebrar a API. Mudanças vindas de fora nunca são aplicadas no meio de uma interação: esperam o contador de interações da store voltar a zero.
- O atalho de exportar imagem é `Ctrl+Shift+E`, como no Excalidraw, mesmo abrindo o monitor de rede no Firefox (a página não consegue impedir). Lá, vale o botão.

## Diagramas

### Biblioteca de formas prontas

O painel, o catálogo, o tipo genérico `shape`, a forma de compartimentos (`compartments`) e os grupos de formas básicas, anotações, contêineres (raias e grupo com título, sem vínculo com o conteúdo), fluxograma, entidade-relacionamento, UML, BPMN, arquitetura e wireframe já existem (veja o [CLAUDE.md](CLAUDE.md)). Um formato novo entra em `SHAPE_KINDS` e em `SHAPE_KIND_DEFINITIONS`, e o item, em `LIBRARY_ITEMS`. Pacotes novos não precisam seguir o draw.io; ele é só inspiração. Silhuetas simples combinam com o traço de esboço; ícones detalhados (como os da AWS) não.

#### A avaliar

- Acrescentar e remover seções dos `compartments` pela interface. Hoje o número de seções vem do item da biblioteca: duas na interface, três na classe.
- Ligar a linha de vida do participante ao retângulo. Hoje os dois só estão agrupados, porque a folga das pontas ligadas (`BINDING_GAP`) deixaria a linha descolada da caixa; redimensionar o retângulo dentro do grupo não leva a linha junto.
- BPMN: marcadores dentro dos eventos (mensagem, temporizador, erro) e dos tipos de tarefa (usuário, serviço), subprocesso recolhido (com o `+`) e o nome do evento e do gateway fora da forma, embaixo, como na notação. Hoje o rótulo fica dentro, e nas formas pequenas cabe pouco.

## App (`apps/web`)

Itens só do app, que não mudam o pacote.

### Sincronizar duas abas abertas no mesmo board

- [ ] **A decidir.** Proposta:
  - **Problema:** hoje cada aba guarda o board na própria store e grava a versão inteira dela. Com duas abas no mesmo board, vale a última gravação, e as edições da outra aba se perdem sem aviso.
  - **Nível 1, recarregar quando a outra aba salvar (pequeno):** ouvir o evento `storage` do `window`, que o navegador dispara nas outras abas quando uma chave do `localStorage` muda. Se a chave for a do board aberto, recarregar o conteúdo pelo `updateScene` do `Whiteboard` e zerar o histórico, senão o desfazer voltaria ao estado anterior à edição da outra aba. Não aplicar enquanto a aba estiver no meio de um arraste ou editando texto: guardar e aplicar no fim da interação. Limitação: troca o board inteiro, então edições simultâneas nas duas abas ainda se perdem.
  - **Nível 2, mesclar por elemento ao vivo (médio, recomendado):**
    - Cada elemento tem um contador `version`, que sobe a cada alteração, e a posição na ordem de desenho por índice fracionário (os dois já existem; na mesclagem, a ordem final sai do `index`, não da posição no array de cada aba), e apagar vira a marcação `isDeleted` (os elementos marcados ficam fora da renderização, do clique e da exportação, e podem ser limpos ao salvar depois de um tempo). É o modelo do Excalidraw. O `isDeleted` é opcional (ausente vale falso), então não sobe a versão do formato.
    - As mudanças vão pelo `BroadcastChannel` assim que acontecem, sem esperar o debounce do salvamento, com o `boardId` e só os elementos alterados. Cada aba mescla elemento a elemento, ficando com a `version` maior (empate decidido por um número aleatório guardado no elemento, para as duas abas chegarem ao mesmo resultado). Editar elementos diferentes nas duas abas não perde nada, e o conflito só existe quando as duas mexem no mesmo elemento ao mesmo tempo.
    - Uma aba que abre o board pede o estado atual às outras, para não começar de uma versão salva atrasada.
    - O histórico precisa mudar: em vez de fotos inteiras de `elements`, cada passo guarda as alterações daquele passo (o antes e o depois de cada elemento). O desfazer aplica o inverso sobre o estado atual, e assim desfaz só as alterações da própria aba, sem apagar as que vieram da outra. É a parte mais trabalhosa, e é um item próprio do pacote ([Histórico por alterações](#histórico-por-alterações)).
    - As interações em andamento (arraste, texto em edição) não são interrompidas: as mudanças remotas nos elementos que a aba está mexendo esperam o fim da interação.
    - O `BroadcastChannel` e a mesclagem ficam no app, junto da persistência. A biblioteca npm só precisa aceitar elementos vindos de fora sem perder o histórico local (o histórico por alterações acima), o que vale para qualquer sincronização que quem usa quiser montar.
  - **Nível 3, CRDT (grande):** usar uma estrutura que mescla edições simultâneas sem conflito, como o Yjs, que também traz o desfazer por usuário. Só compensa se houver colaboração em tempo real entre pessoas, com servidor; nesse caso a sincronização entre abas vem junto. Só para abas, é exagero.
  - **Em todos os níveis:** o viewport (zoom e posição), a seleção e a ferramenta ativa continuam separados em cada aba. O nível 1 pode ser um primeiro passo e ser trocado pelo 2 depois, sem retrabalho fora da store.

## Pacote `@sketchboard/react`

A `0.1.0` está publicada no npm. O build, as checagens e a publicação por tag estão no CLAUDE.md ("Monorepo" e "Publicação"). Enquanto o pacote estiver em `0.x`, uma versão menor pode mudar a API, e cada mudança entra no `CHANGELOG.md` do pacote.

### Validar a publicação pela tag

- [ ] **O quê:** o trusted publisher do pacote está cadastrado no npm, mas fica pendente até o `release.yml` publicar uma vez, e o prazo é 5/12/2026, 14:29 UTC. A `0.1.1` (só melhorias no README) já está com a versão no `package.json` e a entrada no `CHANGELOG.md`. A primeira tentativa (`v0.1.1`) falhou nos testes, antes de publicar: o teste do app não achava o pacote sem o `dist` compilado, porque a condição `@sketchboard/source` não valia no ambiente de servidor do Vite, onde o Vitest roda. A segunda falhou nas checagens do pacote: o workflow instalava o `npm@latest`, que virou o npm 12, e o `npm pack --json` dele devolve um objeto em vez de uma lista, o que quebrava o `check-pack.mjs`. Corrigidos o script (aceita os dois formatos) e os workflows (npm fixo em `^11.5.1`, e a CI no mesmo Node 24 e npm da publicação), falta mover a tag de novo para o commit da correção e acompanhar o workflow. O cadastro está com a permissão "npm stage publish": confirmar se a versão publicada pelo workflow sai direto ou fica esperando aprovação no npmjs.com, e trocar a permissão se a ideia for publicar sem passo manual.

### Automatizar o lançamento de versões

- [ ] **O quê:** tirar os passos à mão do lançamento (subir a versão, mover a entrada do `CHANGELOG.md`, commitar, criar e enviar a tag) e deixar só a escolha do tipo de versão.
- **Recomendado, um workflow "Lançar versão" disparado à mão (`workflow_dispatch`):** no GitHub, Actions, "Lançar versão", escolhe-se `patch`, `minor`, `major` ou uma versão de teste (`prerelease`). O workflow roda as checagens, sobe a versão do pacote com `npm version` (sem tag do npm, porque é um workspace), troca o título `## Não lançado` do `CHANGELOG.md` pelo número da versão (e falha se essa seção estiver vazia), commita no `master`, cria a tag `v*`, publica com proveniência e abre um GitHub Release com o texto da entrada. O `CHANGELOG` continua escrito à mão, durante o desenvolvimento, numa seção `## Não lançado` no topo. Encaixa num mantenedor só, que commita direto no `master` com mensagens livres em pt-BR. O `release.yml` atual vira esse workflow (ou o "Lançar versão" passa a publicar, e o disparo por tag sai). Cuidados: o workflow precisa de `contents: write` para commitar e criar a tag, e uma proteção do `master` que exija PR barraria o commit (aí o caminho é um PR de versão, como o das alternativas).
- **Alternativas avaliadas:**
  - **release-please:** um bot mantém um PR de versão aberto, com a versão e o `CHANGELOG` gerados das mensagens de commit, e o merge do PR cria a tag e publica. Exige mensagens no formato Conventional Commits (`feat: ...`, `fix: ...`; o texto pode continuar em pt-BR) e troca o `CHANGELOG` escrito à mão pelo gerado.
  - **Changesets:** cada mudança traz um arquivo descrevendo o efeito e o tipo de versão, e uma action abre o PR de versão e publica no merge. É o padrão de monorepos com vários pacotes publicados, mais cerimônia do que este projeto precisa com um pacote só.



- [ ] **O quê:** publicar o app (`apps/web`) no GitHub Pages, com um workflow que faz o build no push para o `master`, e pôr o link no README do pacote e no do repositório. O app usa o `createBrowserRouter`: no Pages, ele precisa do `base` do Vite e do `basename` do router com o nome do repositório, e de um `404.html` igual ao `index.html` para as rotas `/board/:id` abrirem direto (ou trocar para o `createHashRouter` só na demonstração).

### Histórico por alterações

- [ ] **O quê:** trocar o histórico de fotos inteiras de `elements` por alterações (`{ id, before?, after? }` por passo), como refatoração interna do `boardStore.ts`. Os `pushPast` passam a guardar a diferença entre o antes e o depois (por referência, barato), e os chamadores de `commitHistory` não mudam. O desfazer aplica o inverso só onde o elemento ainda tem a `version` do `after`, e assim desfaz só as alterações locais, sem apagar as que vieram de fora.
- **Com isso entram:** a opção `history: "preserve"` do `updateScene` (aplicar uma cena de fora mantendo o histórico local) e, se houver demanda, a prop `elements` (modo controlado), reservada para isso. Os dois entram numa versão menor, sem quebrar a API.
- **Testes:** Vitest para `diffElements`, `applyDiff` e `invert`, mais um roteiro manual de desfazer e refazer de cada ação.
- **Por quê:** é o que falta para quem usa o pacote sincronizar o board com outra fonte (outra aba, um servidor) sem perder o desfazer. Também é a base da sincronização de abas do app (nível 2).

### Pré-visualização ao vivo (`onChangeLive`)

- [ ] **O quê:** uma prop opcional `onChangeLive(elements)`, chamada no máximo uma vez por quadro (`requestAnimationFrame`) durante os arrastes, para quem quer mostrar o board ao vivo em outro lugar. O `onChange` continua avisando só uma vez por passo do histórico. Entra sem quebrar nada.

### Acessibilidade do canvas

- [ ] **O quê:** anunciar por uma região `aria-live` o que acontece no canvas (seleção, criação, exclusão e o texto em edição), já que o `<canvas>` não é lido por leitores de tela. Os textos entram no dicionário.
