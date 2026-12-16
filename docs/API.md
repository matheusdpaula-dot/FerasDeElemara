# Feras de Elemara — contratos entre as partes do código

JavaScript puro em módulos ES, sem build, sem dependências. Roda no navegador (iPhone Safari incluso). Textos de tela em
português do Brasil. **Não use nomes, personagens ou falas de Pokémon.**

## Estrutura e donos dos arquivos

| Arquivo | Conteúdo | Dono |
|---|---|---|
| `js/data/species.js`, `moves.js`, `elements.js`, `items.js` | dados das 108 feras, golpes, elementos, itens | pronto |
| `js/battle/mon.js`, `engine.js` | fera (atributos, XP, evolução) e motor de batalha sem desenho | pronto |
| `js/art/creatures.js` | `creatureSVG(speciesId, {back, shiny, cls})` → texto `<svg>` da fera | pronto |
| `js/art/tiles.js`, `sprites.js` | ladrilhos e personagens em pixel art; `LEGEND` dos mapas; `LOOKS` dos personagens | pronto |
| `js/world/maps.js` + `js/world/maps/region1.js`, `region2.js` | mapas e ligações | pronto |
| `js/world/maps/region3.js` | mapas da região 3 | agente de mapas |
| `js/world/trainers.js`, `js/data/quests.js` | domadores e missões | agente de dados/menus |
| `js/ui/menus.js`, `css/menus.css` | menus (Feras, Bolsa, Bestiário, Missões, Cartão, Opções, Loja, Guarda-Cristal) | agente de dados/menus |
| `js/ui/battle.js`, `css/battle.css` | tela de batalha | agente de batalha |
| `js/world/story/region1.js`, `region2.js` | falas e eventos das regiões 1 e 2 | agente de história 1 |
| `js/world/story/region3.js` | falas e eventos da região 3 e do final | agente de história 2 |
| `js/main.js`, `js/world/script.js`, `js/world/world.js`, `js/world/story/index.js`, `common.js`, `js/ui/ui.js`, `index.html`, `css/style.css`, PWA | núcleo | coordenador |

Regras: cada um mexe **só nos seus arquivos** (se precisar de algo em arquivo alheio, descreva no relatório final).
**Não rode git add/commit/push.** Não instale dependências. Teste com `node` (módulos importam no Node, exceto o que usa `document`).

## Estado do jogo (`game.state`, salvo em localStorage)

```js
{ name, map, x, y, dir, money, party: [mon], box: [mon], bag: { itemId: quantidade },
  flags: { nome: true }, vars: { inicial, lia_inicial, ... }, seen: { speciesId: true }, caught: { speciesId: true },
  selos: ['vento', ...], defeated: { trainerId: true }, taken: { itemBallId: true }, quests: { questId: 'ativa'|'feita' },
  heal: { map, x, y }, repel, time /* segundos */, steps, options: { textSpeed: 1..3, music: bool, sfx: bool } }
```

Fera (`mon`): `{ uid, species, nick, level, xp, iv:{hp,atk,def,esp,vel}, hp, status: null|'qmd'|'env'|'par'|'son'|'cng', moves:[{id,pp}] }`.
Funções em `js/battle/mon.js`: `createMon(speciesId, level)`, `calcStats(mon)`, `maxHp(mon)`, `monName(mon)`, `healMon(mon)`,
`gainXp`, `xpForLevel(level)`, `learnMove(mon, moveId, replaceIndex)`, `canEvolve(mon)`, `evolve(mon)`,
`STATUS_NAMES`, `STATUS_SHORT`, `STAT_NAMES`, `MAX_LEVEL`.

## Objeto `game` (núcleo)

```js
game.state                 // acima
game.world                 // mundo (mapa atual: game.world.map)
game.check(cond)           // cond: undefined | 'flag' | '!flag' | ['a', '!b'] → boolean
game.save()                // grava
game.healParty()
game.addMon(mon)           // → 'party' | 'box' (time cheio vai para a caixa)
game.markSeen(id); game.markCaught(id)
game.giveItem(id, n=1); game.takeItem(id, n=1) → bool; game.hasItem(id, n=1) → bool
game.leadLevel()           // nível da primeira fera viva
```

## Interface comum (`js/ui/ui.js`, pronto)

`say(text|[texts], who?, opts?)` · `ask(text, who?) → bool` · `askChoice(text, options, who?) → index|null` ·
`choose(items, {title, cls, start, cancel, keep, footer, columns, onMove, parent}) → value|null` (lista navegável por
direcional/A/B e toque; items: strings ou `{label, value, sub, right, disabled}`) · `banner(text)` · `toast(text)` ·
`fade(out, ms)` · `wait(ms)` · `promptText(title, value, max)` · `esc(text)`.
Controles: `Input.push(handler)` devolve uma função que remove o handler; o handler recebe `'up'|'down'|'left'|'right'|'a'|'b'|'start'`.
Som: `Audio.sfx('blip'|'select'|'back'|'bump'|'hit'|'super'|'weak'|'faint'|'shake'|'throw'|'heal'|'stat'|'statdown'|'level'|'alert'|'save'|'run'|'buy'|'door'|'jump')`,
`Audio.play(trackName)`, `Audio.jingle('victory'|'heal'|'item'|'selo'|'evolve'|'caught') → ms`.
Faixas: `title, town, route, cave, snow, desert, spooky, volcano, temple, battle, trainer, eclipse, boss, ending`.

HTML (em `index.html`): `#screen` (tela 15×11 ladrilhos, proporção 240:176, `container-type: inline-size`, use `cqw`
para tamanhos) contém `canvas#world`, `div#battle` (tela de batalha, oculta), `div#overlay` (painéis/menus),
`div#dialog` (`.name`, `.text`, `.arrow`), `div#fade`, `div#banner`. Fora da tela: `#controls` (direcional, A, B, Menu).
Classes base em `css/style.css`: `.panel` (caixa clara com borda escura arredondada), `.panel-title`, `.items`,
`.item` (botão de lista; `.sel` destacado; `.disabled`), `.right`, `.sub`, `.btn`, `.el-badge` (elemento com `--el`).

## Contratos das telas

**Batalha** — `js/ui/battle.js`:
```js
export async function runBattle(game, { kind: 'wild'|'trainer', enemy: [mon], trainer: null|trainerDef,
  canLose = false, canRun = true, bg = 'grass' }) → 'win'|'lose'|'run'|'caught'
```
Usa `Battle` de `js/battle/engine.js` (com `xpShare: game.hasItem('pena')`). Mostra `#battle`, toca a música (selvagem:
`battle`; domador: `trainer.music || 'trainer'`), reproduz os eventos do motor com animações e textos, menus Lutar /
Bolsa (usa `openBag(game, {inBattle:true, wild})` de `menus.js`) / Feras (usa `openParty(game, {mode:'battle'})`) /
Fugir, troca obrigatória (`needs==='switch'`), golpe novo com 4 já aprendidos (pergunta qual esquecer),
evoluções no fim (animação, B cancela), marca vistas/capturadas, entrega a fera capturada com `game.addMon` (pergunta
apelido com `promptText`), soma o prêmio do domador em `game.state.money`. Derrota: só devolve `'lose'` (o núcleo cuida).
Fundos (`bg`): `grass, forest, beach, cave, mountain, snow, desert, ruins, swamp, volcano, inside, temple`.

**Menus** — `js/ui/menus.js`:
```js
openStartMenu(game)                         // Feras, Bolsa, Bestiário, Missões, Cartão ({nome}), Salvar, Opções
openParty(game, { mode: 'view'|'battle'|'select'|'item', title, item }) → index|null
openSummary(game, mon)                      // ficha: arte, elementos, atributos, golpes (elemento, poder, PP)
openBag(game, { inBattle = false, wild = false }) → null | { item, target }  // fora da batalha, usa o item ali mesmo
openBestiario(game)                         // 108 feras: vistas (silhueta se só vista?) / capturadas, ficha com arte e descrição
openQuests(game)                            // QUESTS de js/data/quests.js + game.state.quests
openCard(game)                              // nome, dinheiro (◎), 6 selos, tempo de jogo, feras vistas/capturadas
openOptions(game)                           // velocidade do texto, música, efeitos (aplica na hora)
openShop(game, tier)                        // comprar/vender, quantidade; SHOP_STOCK e ITEMS de js/data/items.js
openStorage(game)                           // Guarda-Cristal: depositar/retirar entre time e caixa (time nunca fica vazio)
showMonCard(speciesId, { caption }) ; hideMonCard()   // arte grande da fera por cima (escolha da inicial, presentes)
```

**Missões** — `js/data/quests.js`: `export const QUESTS = { id: { title, desc, done } }` (`desc` = o que fazer;
`done` = texto quando concluída).

**Domadores** — `js/world/trainers.js`:
```js
export const TRAINERS = { id: { name, look, team: [[speciesId | '@lia', level], ...], prize, intro, lose, after,
  music /* opcional: 'trainer'|'boss'|'eclipse' */, bg /* opcional */ } }
```
`intro` e `after`: texto ou lista de textos (ditos pelo domador); `lose`: frase curta dita na derrota.
`'@lia'` = a inicial da Lia, já evoluída conforme o nível. `look` precisa existir em `LOOKS` (`js/art/sprites.js`):
player, lia, elder, healer, clerk, guard, boy, girl, man, woman, oldman, hiker, fisher, scientist, ranger, sailor,
mystic, miner, kid, noble, brisa, marina, helio, duna, morvan, ignea, grao, grunt, rasgo, cinza, nyx, celeste, ferro, umbra.

## Scripts de história (`js/world/story/*.js`)

Cada arquivo: `export const SCRIPTS = { id: async (S, ctx) => { ... } }`. `ctx = { npc, arg, mapId }` (npc = pessoa
com quem se fala, ou null em gatilhos). Um script pode ser chamado de novo: use flags para saber o que já aconteceu.

API `S` (núcleo, `js/world/script.js`):
```js
S.name, S.mapId, S.selos /* número */, S.caughtCount, S.seenCount
await S.say(textOrList, who?)        // who = nome mostrado na caixa ('Anciã Íris'). {nome} {inicial} {lia_inicial}
await S.ask(text, who?) → boolean    // Sim/Não
await S.choose(text, options, who?) → index | null
S.flag(name) → bool ; S.set(name, value = true) ; S.unset(name) ; S.vars (objeto)   // set/unset atualiza quem aparece no mapa
S.has(item, n = 1) ; await S.give(item, n = 1) /* mostra “Você recebeu…” */ ; S.take(item, n = 1) → bool
await S.giveMon(speciesId, level, { nick }) → mon   // mostra mensagem, vai ao time ou à caixa
await S.money(n)                     // soma (ou subtrai) e mostra mensagem
await S.heal()                       // cura o time (sem mensagem)
await S.healCenter()                 // sequência completa de cura do Posto
await S.battle(trainerId, { canLose = false }) → 'win' | 'lose'   // derrota sem canLose: o núcleo leva ao Posto
await S.wild(speciesId, level, { canRun = true }) → 'win'|'lose'|'run'|'caught'
S.npc(id) ; S.facePlayer(id) ; S.face(id | 'player', dir) ; await S.walk(id | 'player', 'UULLDR')
await S.emote(id | 'player', '!'|'?'|'♥'|'…')
S.hideNpc(id) ; S.pushBack()        // pushBack: o jogador volta um passo (portões)
await S.warp(mapId, x, y, dir) ; await S.fade(true|false) ; await S.wait(ms)
S.music(track) ; S.sfx(name) ; await S.jingle(name)
await S.shop(tier) ; await S.storage()
await S.selo(id)                     // 'vento','mare','geada','duna','nevoa','brasa' — mensagem + música
S.quest(id, 'ativa' | 'feita')
await S.showMon(speciesId, caption?) ; S.hideMon()
await S.credits()                    // créditos finais
await S.askName()                    // pede o nome do jogador (intro) e grava em state.name
S.player                             // {x, y, dir} do jogador
```
Exemplo:
```js
export const SCRIPTS = {
  aurora_vizinha: async (S) => {
    if (!S.flag('inicial')) return S.say(['Bom dia, {nome}! Hoje é o grande dia, né?', 'Escolha bem. Minha prima escolheu uma fera que comia meias.'], 'Dona Cida');
    await S.say('Que fera linda! O {inicial} tem a sua cara. Bem, mais ou menos. Tem mais dentes.', 'Dona Cida');
  },
};
```
