# Changelog

As versões seguem o [versionamento semântico](https://semver.org/lang/pt-BR/). Enquanto o pacote estiver em `0.x`, uma versão menor (`0.2.0`) pode mudar a API; as correções saem como `0.1.1`.

## 0.1.1

Só documentação, sem mudança no código.

- README com o que vem pronto no board, um exemplo de abrir e salvar arquivos `.whiteboard.json` pela própria interface, o arquivo de exemplo para o Next.js e links para o CHANGELOG, o código e as issues.
- Primeira versão publicada pelo workflow da tag, com proveniência.

## 0.1.0

Primeira versão publicada.

- Componente `Whiteboard`, não controlado: `initialData`, `onChange(scene, info)` uma vez por passo do histórico e um ref (`WhiteboardApi`) com `getScene`, `updateScene`, `undo`, `redo`, `resetHistory` e `exportPng`.
- Formas com traço de esboço (retângulo, losango, elipse, lápis, texto), setas ligadas às formas (retas, curvas e ortogonais, com pontas UML e ER), rótulos, tabelas com células mescladas, grupos e uma biblioteca com formas básicas, anotações, contêineres, fluxograma, entidade-relacionamento, UML, BPMN, arquitetura e wireframe.
- Configuração por `config` (partes ligáveis, somente leitura, amostras de cor, níveis de zoom e tema), interface em inglês (padrão) e português do Brasil, com sobreposição dos textos por `messages`.
- Formato salvo com versão (`FORMAT_VERSION` 1): `.whiteboard.json`, `toBoardData`/`fromBoardData` e área de transferência, com migração das versões anteriores.
- Exportação em PNG e SVG (com as fontes embutidas), também fora do componente (`renderToCanvas`, `renderToSvg`).
