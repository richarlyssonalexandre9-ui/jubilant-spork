# CLAUDE.md

Guia do projeto para o Claude (e para humanos). Leia antes de mexer no código.

## O jogo

**RPG narrativo pós-apocalíptico em primeira pessoa**, feito com [three.js](https://threejs.org/) + TypeScript + Vite.
O foco é exploração e narrativa ambiental: o jogador anda pelos cenários e **examina objetos** que contam a história
pela voz do protagonista. Tom: silêncio, escassez, luto, luz de vela e luar entrando por frestas de tábuas.

**Escopo atual (não expandir sem pedido explícito):**

- Um único cenário: **a casa do protagonista**, com dois andares (`src/data/levels/house.ts`).
- Só o protagonista. **Não há NPCs, inimigos, combate, inventário, diálogos ou save** por enquanto.
- Interações: andar, correr, pular, lanterna e examinar objetos inspecionáveis.

## Comandos

```bash
npm install          # instala as dependências (three, vite, vitest, typescript)
npm run dev          # servidor de desenvolvimento → http://localhost:5173
npm test             # testes (Vitest, em Node, sem navegador)
npm run typecheck    # tsc --noEmit
npm run build        # typecheck + build de produção em dist/
```

Antes de considerar uma tarefa pronta: `npm run typecheck && npm test` precisam passar.
Se a mudança for visual, rode `npm run dev` e olhe o resultado (ver "Depuração").

Controles: `WASD`/setas andar · `Shift` correr · `Espaço` pular · `E` ou clique examinar/fechar · `F` lanterna · `Esc` pausar.

## Arquitetura

A regra central: **a lógica do jogo (física, colisão, interação, estado) é separada da renderização 3D.**
A lógica não sabe que o three.js existe; a renderização não toma decisões de jogo.

```
src/
├── core/       Base pura e sem dependências: Vec3, AABB, raio×AABB, EventBus, tipos utilitários
├── data/       Dados puros: materiais (só nomes), conteúdo dos inspecionáveis, formato e montagem de cenários
│   └── levels/ Cenários (house.ts = a casa)
├── logic/      Simulação: estado, jogador, física/colisão, inspecionáveis, interação, eventos
│   └── physics/  Mundo de colisão (AABBs) e controlador de personagem
├── render/     three.js: cena, materiais/texturas, câmera, luzes, efeitos visuais
├── ui/         HUD em DOM: mira, prompt, painel de inspeção, tela de pausa
├── platform/   Navegador: teclado/mouse + pointer lock, laço de passo fixo
└── main.ts     Raiz de composição: o ÚNICO arquivo que conecta todas as camadas
```

### Quem pode importar quem

| Camada     | Pode importar                | Pacotes externos | Roda sem navegador? |
| ---------- | ---------------------------- | ---------------- | ------------------- |
| `core`     | —                            | —                | sim                 |
| `data`     | `core`                       | —                | sim                 |
| `logic`    | `core`, `data`               | —                | sim                 |
| `render`   | `core`, `data`, `logic`      | `three`          | não                 |
| `ui`       | `core`, `data`, `logic`      | —                | não                 |
| `platform` | `core`, `logic`              | —                | não                 |

Isso é **verificado automaticamente** por `src/architecture.test.ts` (imports entre camadas, pacotes externos e uso de
`window`/`document`/etc. em `core`/`data`/`logic`). Se o teste falhar, mova o código para a camada certa — **nunca
afrouxe o teste** para fazer passar.

### Regras invioláveis

1. **`three` só é importado em `src/render/`.** A lógica usa `Vec3`/`AABB` de `src/core/`, nunca `THREE.Vector3`.
2. **Só a lógica escreve no estado.** `GameLogic.state` é exposto como `DeepReadonly`; render e UI apenas leem.
   Para mudar algo no jogo, adicione um método em `GameLogic` (ou uma entrada em `InputFrame`).
3. **Lógica → apresentação por eventos.** A lógica emite (`src/logic/events.ts`); render/UI/áudio escutam.
   A lógica nunca chama render/UI.
4. **Colisão, raycast de interação e regras ficam na lógica**, com AABBs próprias. Não use `THREE.Raycaster`
   para gameplay (só seria aceitável para efeitos puramente visuais).
5. **O cenário é uma fonte única de verdade** (`LevelDef` em `src/data/`): a lógica tira dele os colisores e a
   renderização tira dele as malhas. Não crie geometria "só no render" que deveria colidir, nem colisor que
   deveria aparecer e não aparece (exceto colisores invisíveis declarados com `visible: false`).
6. **`core`, `data` e `logic` não usam APIs do navegador** — precisam rodar em Node (testes) e, no futuro, num Web Worker.
7. O estado (`GameState`) deve continuar **serializável** (dados simples, sem objetos do three/DOM), pensando em save.

### Fluxo de um quadro

```
platform/KeyboardMouseInput ──InputFrame──▶ logic/GameLogic.tick(dt fixo)   ← 0..N vezes por quadro
          │ (movimento do mouse)                  │ muta GameState, emite eventos
          └────────▶ GameLogic.look(dx, dy)       ▼
                                   render/GameRenderer.render(state, alpha)   ← 1 vez por quadro
                                   ui/Hud.update(state)
```

- **Passo fixo de 60 Hz** (`SIM.dt` em `src/logic/config.ts`) com acumulador (`src/platform/FixedStepLoop.ts`).
- A renderização **interpola** a posição entre `player.prevPosition` e `player.position` usando `alpha`.
- A visão (yaw/pitch) é aplicada **por quadro** via `GameLogic.look()` para a mira ficar responsiva.
- Sem pointer lock = **pausado**: a simulação não avança (isso é decisão do `main.ts`, não da lógica).
- `InputFrame` tem campos contínuos (`moveX`, `moveZ`, `sprint`) e **bordas** (`jump`, `interact`, `cancel`,
  `toggleFlashlight`), verdadeiras só no passo em que a tecla foi apertada. As bordas se acumulam até serem
  consumidas, então nada se perde em quadros sem passo de lógica.

## Convenções

- **Unidades:** metros, segundos, radianos. Pé-direito de ~2,8 m; jogador com 1,75 m (olhos a 1,62 m).
- **Eixos (iguais ao three.js):** `+X` = leste, `+Y` = cima, `+Z` = sul. `yaw = 0` olha para `-Z` (norte);
  yaw positivo gira para a esquerda. Use `lookDirection(yaw, pitch)` e `yawTowards(de, para)` de `src/core/math.ts`.
- **Posição do jogador = pés** (centro da base da caixa de colisão), não os olhos. Olhos: `eyePosition(player)`.
- **Idioma:** identificadores de código em **inglês**; comentários, textos do jogo e IDs de conteúdo em **português (pt-BR)**.
- TypeScript estrito (`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax` → use `import type` para tipos).
- Parâmetros ajustáveis (velocidades, gravidade, alcance de interação) ficam em `src/logic/config.ts`,
  não espalhados como números mágicos.
- Aparência (cores, rugosidade, texturas) fica em `src/render/materials.ts`; os dados só citam a `MaterialKey`.

## Física e colisão (`src/logic/physics/`)

- Tudo é **AABB** (caixa alinhada aos eixos). Mundo estático em `CollisionWorld` (busca linear — se um cenário
  ficar grande, troque por grade uniforme *dentro* da classe, mantendo a interface `overlapping/isFree/raycast`).
- O jogador é uma AABB de `0.5 × 1.75 × 0.5`. `moveCharacter()` faz *move-and-slide* eixo a eixo (X, Z, Y):
  - **sobe degraus** de até `stepHeight` (0,35 m) automaticamente — a escada é feita de degraus maciços, sem rampa;
  - **gruda no chão** ao descer degraus (snap), para não "voar" escada abaixo;
  - divide deslocamentos grandes em **sub-passos** de ≤ 0,1 m (não atravessa paredes de 0,2 m).
- Toda `BoxDef` com `solid !== false` vira colisor. `visible: false` + sólido = colisor invisível
  (usado para fechar janelas tapadas com tábuas).
- Superfícies apenas encostadas **não** contam como sobreposição (tolerância `EPSILON` em `src/core/aabb.ts`).

## Sistema de inspecionáveis (objetos com ID próprio)

Cada objeto examinável tem um **ID único, estável e legível**. O ID liga três coisas:

| O quê        | Onde                                       |
| ------------ | ------------------------------------------ |
| Conteúdo     | `src/data/inspectables.ts` (`INSPECTABLES`) — nome + parágrafos de texto |
| Posição/forma| `src/data/levels/<cenario>.ts` — `b.inspectable(id, ...partes)` |
| Estado       | `GameState.progress.inspected` (já examinados), eventos `inspect:*`, `interaction:focus` |

**Formato do ID:** `<cenario>.<local>.<objeto>` — minúsculas, dígitos e `_`, exatamente três partes.
Ex.: `casa.sala.foto_familia`, `casa.cozinha.radio`. Regex: `INSPECTABLE_ID_PATTERN`.

**Garantias:**

- `InspectableId` é um tipo derivado das chaves de `INSPECTABLES`: **ID digitado errado = erro de compilação**.
- Ao carregar o cenário, `InspectableRegistry` **falha** se um ID estiver fora do formato, sem conteúdo ou duplicado.
- `src/logic/house.test.ts` garante que todo conteúdo `casa.*` está colocado **exatamente uma vez** na casa.

**Regras:**

- **Nunca renomeie nem reutilize um ID** que já foi usado (saves e flags de narrativa dependem dele).
  Se o objeto mudar de significado, crie um ID novo.
- O texto é sempre na **voz do protagonista, em primeira pessoa**, curto (1–3 parágrafos). Os textos atuais são
  provisórios e podem ser reescritos.
- A área de interação é a **união das partes** do objeto. Paredes e móveis comuns bloqueiam a mira; as partes do
  próprio objeto, não. Alcance: `INTERACTION.maxDistance` (2,2 m a partir dos olhos).

**Como adicionar um inspecionável:**

1. Em `src/data/inspectables.ts`, adicione `'casa.<local>.<objeto>': { name, text: [...] }` na seção do cômodo.
2. No cenário, coloque-o: `b.inspectable('casa.<local>.<objeto>', box([...min], [...max], 'material'), ...)`.
3. `npm test` — os testes acusam ID duplicado, sem conteúdo ou não colocado.

**Para reagir a um inspecionável** (narrativa, som, conquistas), escute os eventos com o ID em vez de criar lógica
dentro do render/UI:

```ts
logic.events.on('inspect:open', ({ id, firstTime }) => { if (id === 'casa.cozinha.radio' && firstTime) { /* ... */ } });
```

API útil em `GameLogic`: `inspect(id)`, `closeInspection()`, `inspectables.get(id)`, `state.progress.inspected`.

## Cenário 1 — a casa (`src/data/levels/house.ts`)

Casa de 12 m (X) × 10 m (Z), paredes de 0,2 m. A fachada fica em `z = 0` (norte); a planta em ASCII está no topo do
arquivo. Alturas: térreo `y = 0`, forro do térreo `2.8`, andar de cima `3.0`, forro de cima `5.8`, telhado `6.0`.

| Andar   | Cômodo    | Região (x, z)         | Inspecionáveis |
| ------- | --------- | --------------------- | -------------- |
| Térreo  | Sala      | [0.2, 6.9] × [0.2, 5.9] | `casa.sala.foto_familia`, `casa.sala.tv`, `casa.sala.porta_frente` |
| Térreo  | Cozinha   | [7.1, 11.8] × [0.2, 5.9] | `casa.cozinha.radio`, `casa.cozinha.geladeira`, `casa.cozinha.enlatados` |
| Térreo  | Corredor  | [0.2, 11.8] × [6.1, 9.8] | `casa.corredor.mascara_gas`, `casa.corredor.porta_fundos` |
| Cima    | Quarto    | [0.2, 6.9] × [0.2, 5.9] | `casa.quarto.cama`, `casa.quarto.diario`, `casa.quarto.mapa` |
| Cima    | Quarto 2  | [7.1, 11.8] × [0.2, 5.9] | `casa.quarto2.urso_pelucia` |
| Cima    | Banheiro  | [9.1, 11.8] × [6.1, 9.8] | `casa.banheiro.espelho` |
| Cima    | Corredor  | [0.2, 8.9] × [6.1, 9.8] | — (mureta em volta do vão da escada) |

- O jogador **começa no quarto**, no andar de cima, olhando para a escrivaninha com a vela.
- **Escada:** 15 degraus de 0,2 × 0,3 m ao longo da parede dos fundos (`z ∈ [8.8, 9.8]`), subindo para oeste de
  `x = 6.5` (térreo) até `x = 2.0` (patamar). A laje de cima tem um vão em `x ∈ [2.0, 6.5]` sobre ela.
- Portas da frente e dos fundos estão **bloqueadas** (barricada/estante) — não dá para sair da casa.
- Janelas tapadas com tábuas (`b.boardUp`); o luar (luz direcional com sombra) entra pelas frestas.
- Luzes: hemisférica fraca, luar vindo do noroeste, vela no quarto e lampião na cozinha (oscilam).

### Ferramentas de montagem (`src/data/builder.ts`)

Coordenadas sempre **absolutas** em metros.

- `b.box(min, max, material, { top?, solid?, visible?, castShadow? })` — caixa genérica. `top` muda só a face de
  cima (ex.: laje com forro embaixo e assoalho em cima).
- `b.wall(axis, span, thick, y, material, openings)` — parede com vãos de porta/janela (`{ span, y }`), cortada em caixas.
  Vãos não podem se sobrepor no eixo da parede: por isso as paredes externas são montadas **um andar por vez**.
- `b.boardUp(axis, opening, face, wallThick, n)` — tábuas com frestas + colisor invisível fechando o vão.
- `b.stairs({...})` — escada reta de degraus maciços.
- `tableParts(min, max, material)` — tampo + 4 pés (mesas, cadeiras, bancos).
- `b.inspectable(id, ...partes)` — objeto examinável (as partes também colidem, salvo `solid: false`).

Evite faces coplanares sobrepostas (z-fighting): encoste caixas, não as sobreponha na mesma face visível.

## Testes

Vitest em ambiente **Node** (`src/**/*.test.ts`). Como a lógica não depende de three/DOM, dá para simular o jogo
inteiro em teste: `new GameLogic(HOUSE_LEVEL)`, `teleport(...)` e `tick(input)` em laço.

- `src/architecture.test.ts` — fronteiras entre camadas.
- `src/logic/physics/character.test.ts` — colisão, deslizamento, degraus, snap.
- `src/logic/inspectables.test.ts` — validação de IDs, foco por raio, bloqueio por parede, abrir/fechar, eventos.
- `src/logic/house.test.ts` — integração na casa: spawn livre, subir/descer a escada, mureta, portas, examinar a TV.

Ao mudar a geometria da casa, rode os testes: eles pegam escada quebrada, spawn dentro de parede, etc.

## Depuração

Em `npm run dev`, o objeto `window.__game` expõe `{ logic, renderer, input, loop }`:

```js
__game.logic.teleport(2.05, 0, 2.0, 0, -0.5)   // x, y(pés), z, yaw, pitch
__game.logic.inspect('casa.sala.tv')
__game.logic.state                              // estado atual (somente leitura)
```

Para verificar visualmente sem mouse (ex.: Playwright headless), esconda `#overlay`, use `teleport` e chame
`logic.tick(...)` manualmente — sem pointer lock o laço não avança a simulação, mas continua renderizando.

## Próximos passos prováveis (só quando pedidos)

Áudio reagindo aos eventos (`player:footstep`, `inspect:open`), save/load de `GameState` (já serializável, exceto
`Set` → converter para array), flags de narrativa por ID, novos cenários (`src/data/levels/<nome>.ts` + IDs
`<nome>.<local>.<objeto>`), modelos glTF substituindo caixas (no render — o colisor continua vindo do `LevelDef`),
e mover a lógica para um Web Worker se necessário.
