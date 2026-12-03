# Whiteboard

Um quadro branco no navegador que mistura o desenho livre e o traço de esboço do [Excalidraw](https://excalidraw.com) com os diagramas estruturados do [draw.io](https://www.drawio.com): formas ligadas por setas que acompanham quando as formas se movem, pontos de conexão e setas retas, curvas ou ortogonais.

Tudo roda no navegador, sem servidor. Os boards ficam salvos no próprio navegador e podem ser levados para outro lugar como arquivo.

## Funcionalidades

- **Desenho:** retângulo, losango, elipse, seta, lápis e texto, com traço de esboço ([roughjs](https://roughjs.com)) ou limpo. Selecionar por clique ou por caixa, mover (também pelas setas do teclado), redimensionar, girar, apagar, duplicar, copiar, recortar e colar (inclusive entre boards e abas), agrupar e desagrupar (com duplo clique para entrar no grupo), mudar a ordem de desenho (trazer para a frente, levar para o fundo ou um passo, `Ctrl+]` e `Ctrl+[`), desfazer e refazer.
- **Diagramas:** setas ligadas às formas por pontos de conexão. A ponta presa a um ponto fica nele; a ponta solta no corpo da forma escolhe sozinha o lado virado para a outra ponta. A seta pode ser reta, curva (com pontos ajustáveis) ou ortogonal (rota automática que contorna as formas), e tem 16 formatos de ponta, incluindo UML e pé de galinha. Uma biblioteca de formas prontas (`Shift+L`) traz formas básicas (triângulo, pentágono, hexágono, octógono, trapézio, estrela, cruz, setas grossas e cubo), anotações (balão de fala, nuvem, nuvem de pensamento, post-it e chave), contêineres (raia horizontal, com o título girado, raia vertical e grupo com título), as formas do fluxograma (início/fim, entrada/saída, documento, banco de dados, subprocesso, nota, preparação, multidocumento, atraso, entrada manual, conector fora de página e exibição), do diagrama entidade-relacionamento (entidade como tabela de chave, nome e tipo, com setas ligadas a cada atributo, entidade fraca, relacionamentos e atributos) e da UML (classe, interface, ator, caso de uso, fronteira do sistema, pacote, nota, participante com linha de vida, ativação, componente e nó), dos diagramas de estados e de atividades (estado ou ação, início, fim, fim de fluxo, decisão e barra de bifurcação), do BPMN (tarefa, eventos de início, intermediário e fim, gateways exclusivo, paralelo e inclusivo, piscina com raias (inserir e apagar raias pela barra de estilo, com o conteúdo das raias de baixo acompanhando), objeto e depósito de dados, fluxo de mensagem e associação), de arquitetura e C4 (servidor, fila, monitor, celular, pessoa e sistema) e de wireframe (janela do navegador, botão, campo de texto, checkbox, celular, cartão e imagem), com busca, para arrastar ou clicar e pôr no quadro.
- **Texto:** texto solto, rótulos dentro das formas e texto no meio das setas, com fonte manuscrita, sem serifa ou monoespaçada, tamanho, negrito, itálico, sublinhado, cor e alinhamento.
- **Tabelas:** tabela com título opcional, cabeçalho, edição célula a célula com `Tab`, inserir e apagar linhas e colunas, largura das colunas por arraste, alinhamento por coluna, células mescladas, estilo de texto por célula (negrito, itálico, sublinhado, cor e alinhamento), cores do cabeçalho, do corpo e de cada célula, e setas ligadas a cada linha (que acompanham a linha quando a tabela muda). Colar dados de uma planilha cria uma tabela.
- **Estilo:** barra flutuante acima da seleção com cor, espessura e tipo do contorno, preenchimento (hachura, hachura cruzada ou sólido), opacidade, intensidade do esboço e cantos retos ou arredondados (no retângulo e no losango).
- **Navegação:** pan e zoom pela roda, pelo trackpad ou pelo indicador de zoom, e grade de fundo em pontos ou linhas.
- **Tema:** claro, escuro ou seguindo o sistema, pelo botão no canto inferior direito (`Alt+Shift+D` alterna). No escuro, as cores dos desenhos são adaptadas para continuar legíveis, sem mudar o que fica salvo.
- **Vários boards:** a página inicial lista os boards salvos, com miniatura, e permite criar, renomear, duplicar e apagar. Cada board tem um endereço próprio (`/board/:id`).
- **Arquivos:** salvar e abrir o board como `.whiteboard.json` pelo menu ao lado do nome do board (`Ctrl+S` e `Ctrl+O`, ou arrastando o arquivo para o quadro).
- **Exportar imagem:** PNG ou SVG, do board inteiro ou só da seleção, com fundo branco, escuro (com as cores do tema escuro) ou transparente (`Ctrl+Shift+E`). O PNG também pode ser copiado para a área de transferência. O SVG leva as fontes embutidas e abre igual em qualquer lugar.
- **Ajuda:** o botão `?` no canto inferior direito (ou a tecla `?`) explica as ferramentas e lista todos os atalhos.

## Como rodar

É preciso ter o Node.js 20.19 ou 22.12 (ou mais novo), que o Vite 8 exige.

```bash
npm install
npm run dev
```

O endereço aparece no terminal (por padrão, `http://localhost:5173`).

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento com recarga automática |
| `npm run build` | Checagem de tipos (`tsc -b`) e build de produção do app em `apps/web/dist/` |
| `npm run preview` | Serve o build de produção |
| `npm run lint` | ESLint |
| `npm test` | Testes (Vitest) do formato salvo, no pacote e no app |

## Onde os dados ficam

- Os boards são salvos sozinhos no `localStorage` do navegador, cada um numa chave própria, mais um índice com a lista. São uns 5 MB por site, divididos entre todos os boards.
- Limpar os dados do site no navegador apaga os boards. Para guardar uma cópia, salve em arquivo.
- O formato salvo tem versão. Boards e arquivos de versões anteriores são migrados ao abrir, e um arquivo salvo por uma versão mais nova do quadro é recusado com um aviso.
- Duas abas abertas no mesmo board não se sincronizam: vale a última gravação.

O arquivo `.whiteboard.json` tem o formato:

```json
{
  "type": "whiteboard",
  "version": 1,
  "name": "Fluxo de autenticação",
  "elements": [],
  "viewport": { "offsetX": 0, "offsetY": 0, "zoom": 1 }
}
```

## Stack

React 19, TypeScript, Vite, React Router (data router), Zustand para o estado, roughjs para o traço de esboço, SCSS modules e ícones Lucide (`react-icons`). O desenho é feito num único `<canvas>` 2D, e a lógica fica em TypeScript puro, separada dos componentes.

As fontes são a [Caveat](https://fonts.google.com/specimen/Caveat), a [IBM Plex Sans](https://fonts.google.com/specimen/IBM+Plex+Sans) e a [IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono), todas com a SIL Open Font License, carregadas do Google Fonts.

## Estrutura

Um monorepo com workspaces do npm (os comandos acima rodam da raiz):

```
packages/
  react/        o board, publicado no npm como @sketchboard/react: lógica sem React (modelo,
                formas, geometria, renderização, formato salvo, exportação, tema),
                store, textos da interface e componentes; a API pública sai do
                src/index.ts
  ui/           componentes visuais reutilizáveis (botões, tooltip, popover, modal,
                aviso), usados pelo board e pelo app; não é publicado à parte
apps/
  web/          este app: a lista de boards, as rotas e o salvamento no navegador,
                usando o board só pela API pública
```

Os detalhes da arquitetura e as convenções do código estão no [CLAUDE.md](CLAUDE.md).

## Roadmap

O que falta fazer e as decisões que orientam o projeto ficam no [ROADMAP.md](ROADMAP.md). O board é publicado como [@sketchboard/react](packages/react/README.md) (sem persistência própria; o README dele explica o uso), e a sincronização entre abas é só do app e fica para depois.

## Licença

[MIT](LICENSE). As fontes têm licença própria, a SIL Open Font License.
