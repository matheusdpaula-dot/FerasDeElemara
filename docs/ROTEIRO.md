# Feras de Elemara — Roteiro (bíblia da história)

Jogo original de capturar e evoluir criaturas ("feras"), inspirado no gênero dos RPGs de monstros dos anos 90.
**Nada de nomes, personagens, lugares, músicas ou falas de Pokémon.** Tudo aqui é original.
Idioma: **português do Brasil**, leve, engraçado, carinhoso, para todas as idades. Público principal: jogador brasileiro
num iPhone. Falas curtas por página (a caixa mostra ~3 linhas, ~110 caracteres); use várias páginas.

Marcadores que o jogo troca nas falas: `{nome}` (nome do jogador), `{inicial}` (nome da fera inicial do jogador),
`{lia_inicial}` (nome da fera inicial da Lia).

## Personagens fixos

- **Jogador ({nome})**: mora em Vila Aurora com a **Mãe**. Não fala (escolhas aparecem como opções).
- **Mãe**: carinhosa, exagerada, faz piada com o quarto bagunçado; cura o time em casa.
- **Anciã Íris**: pesquisadora de feras, sábia mas esquecida, conversa com plantas, toma chá o dia todo, chama
  o jogador por nomes errados de vez em quando ("{nome}… Nome? Nomélio? Brincadeira!"). Dá a fera inicial, a
  **Carta** para o Curandeiro Tomé e o **Bestiário**. Foi mestra da Nyx no passado (segredo revelado no final).
- **Téo**: assistente da Íris, nerd, empolgado, fala de estatísticas. Dá prêmios pelo Bestiário.
- **Lia**: vizinha e rival amiga. Dramática, competitiva, vive atrasada, tem "planos" numerados ("Plano 47-B!"),
  quer completar o Bestiário antes do jogador. Escolhe sempre a inicial com vantagem sobre a do jogador.
  Perde com estilo e sempre volta mais forte. No fim, vira Campeã minutos antes do jogador e é a última batalha.
- **Ordem do Eclipse** (vilões): querem a energia dos seis Cristais Elementais (um em cada templo) para despertar
  as quatro feras lendárias (Solarion, Abismara, Terravox, Voltempest) e "libertar todas as feras dos domadores".
  - **Recrutas do Eclipse**: atrapalhados, engraçados, reclamam do uniforme, do salário em lanches, do chefe.
  - **Sargento Fumaça** (Ventania): se acha durão, tem medo de vento.
  - **Comandante Rasgo** (Porto e Forja): grandalhão, fala alto, coleciona lanches, ama sua fera pequena.
  - **Tenente Cinza** (Ruínas): nerd do mal, faz cálculos, cita porcentagens.
  - **Mestra Nyx** (líder, Forja de Brasa): calma, séria, acha que domadores tratam feras como ferramentas.
    Ex-aprendiz da Íris. Derrotada, percebe o laço verdadeiro do jogador com sua fera e desmancha a Ordem.
- **Guardiões** (dão os Selos; cada um tem um Cristal no templo):
  1. **Guardiã Brisa** (Ventania, vento): tranquila, fala "suave", "de boa", mestre do relaxamento. Selo do Vento.
  2. **Guardiã Marina** (Porto Maré, água): maternal, metáforas de mar e navegação. Selo da Maré.
  3. **Guardião Hélio** (Vila Geada, gelo): só fala rimando (todas as falas dele rimam!). Selo da Geada.
  4. **Guardiã Duna** (Oásis, rocha): arqueóloga aventureira, humor seco. Selo da Duna.
  5. **Guardião Morvan** (Vila Névoa, sombra/veneno): teatral, gótico, adora trocadilhos. Selo da Névoa.
  6. **Guardiã Ígnea** (Cidade Brasa, fogo): ferreira esquentada, GRITA, coração mole. Selo da Brasa.
- **Torre dos Mestres** (fim): Mestra Celeste (vento/luz), Mestre Ferro (metal), Mestra Umbra (sombra/veneno),
  **Grão-Mestre Aurélio** (misto, sereno e bem-humorado). Depois, no topo: **Lia** (Campeã por 5 minutos).

## Enredo por capítulo (bandeiras = flags em `state.flags`)

1. **Vila Aurora** — acorda no `quarto` (`acordou`). Mãe manda ir à Casa da Anciã Íris. Se tentar sair pela
   saída norte sem fera, a Lia aparece correndo e impede (`aurora_bloqueio`). No `aurora_lab`, Íris explica o
   mundo e manda escolher uma das 3 orbes na mesa (`inicial_mesa` com arg 0, 1, 2 = Fagulim, Gotinho, Brotim).
   Ao escolher: `inicial` = true, `vars.inicial` = espécie; Lia escolhe a de vantagem (`vars.lia_inicial`):
   fagulim→gotinho, gotinho→brotim, brotim→fagulim. Íris dá **Bestiário** (`bestiario`) e a **Carta** (item
   `carta`), missão `q_carta`. Ao sair, a Lia desafia (`lia_batalha1`, batalha `lia1`, pode perder). `lia1`.
2. **Rota 1 → Cidade Ventania** — entrega a Carta ao Curandeiro Tomé no Posto (`carta_entregue`, ganha 5 Orbes).
   A Guardiã Brisa não luta: "o vento parou". Um Recruta do Eclipse bloqueia a porta do Moinho (`moinho_porta`).
   Dentro, Recruta + **Sargento Fumaça**; ao vencer, Seu Zé é libertado (`moinho_livre`), missão `q_moinho`.
   Primeira menção à Mestra Nyx e aos Cristais. Brisa luta → **Selo do Vento** (`selo_vento`). O Guarda Bento
   libera a saída leste. Missão extra: **Nina** e a **Flor-da-Lua** no Bosque (`q_flor`; recompensa: Lumim nv 10
   e 3 Orbes Grandes). Bosque Sussurrante tem a Dona Corvina contando a lenda.
3. **Praia Coral** — Lia desafia (`lia_batalha2`, batalha `lia2`) → `lia2`.
4. **Porto Maré** — o farol está apagado e os navios não chegam; a Guardiã Marina fechou o templo até o farol
   voltar. O **Inventor Pistão** (no farol) perdeu a **Engrenagem Antiga**: o Eclipse roubou e guardou no
   **Armazém 3** (Recruta na porta: `armazem_porta`). Lá dentro, recrutas e o **Comandante Rasgo** (batalha
   `rasgo1`); ao vencer, ganha a `engrenagem` (`engrenagem_ok`). Devolve ao Pistão → farol aceso (`farol_ok`),
   ganha a **Vara de Pesca** (`vara`, permite pescar apertando A de frente para a água), missão `q_farol`.
   Marina luta → **Selo da Maré** (`selo_mare`); o Guarda Nogueira libera a Caverna Eco.
5. **Caverna Eco → Pico Granito** — geólogo, mineradores, recruta do Eclipse cavando "algo grande" (Terravox).
   No Pico há o **Cachecol de Lã** (item `cachecol`).
6. **Vila Geada** — ao chegar, Lia desafia (`lia_batalha3`, batalha `lia3`). O **Vô Bóris** perdeu o cachecol
   no Pico (`q_cachecol`; recompensa: a Nevasma nv 25 que vivia com ele, "ela gosta de frio, eu não"). Hélio
   (rimas) → **Selo da Geada** (`selo_geada`). Guarda Tobias libera o leste (Deserto).
7. **Deserto Âmbar → Oásis** — a Guardiã Duna não está: foi às **Ruínas de Âmbar** atrás do Eclipse. Nas ruínas,
   recrutas e o **Tenente Cinza** (batalha `cinza`) tentando abrir a câmara do Solarion → `ruinas_ok`. Duna aparece,
   agradece e volta ao templo (`duna_volta`). Duna → **Selo da Duna** (`selo_duna`). Missão extra: **Dra. Sálvia**
   procura o **Amuleto de Âmbar** (item `amuleto`, nas ruínas) → recompensa **Pena Partilha** (item `pena`,
   experiência dividida com o time todo), missão `q_amuleto`.
8. **Pântano Névoa → Vila Névoa** — clima de mistério. Ao chegar em Névoa, Lia desafia (`lia_batalha4`, batalha
   `lia4`) e conta que o Eclipse tomou a **Forja de Brasa**. Morvan (trocadilhos) → **Selo da Névoa** (`selo_nevoa`).
9. **Cidade Brasa** — a Guardiã Ígnea foi expulsa da própria forja. Recruta na porta (`forja_porta`). Dentro:
   recrutas, **Rasgo** de novo (`rasgo2`) e a **Mestra Nyx** (batalha `nyx`, música `boss`) → `eclipse_derrotado`,
   missão `q_eclipse` feita. Íris aparece e revela que Nyx foi sua aprendiz; Nyx desfaz a Ordem. Ígnea →
   **Selo da Brasa** (`selo_brasa`). Mineira Dalva dá a **Lanterna** (`lanterna`) para a Estrada Real escura.
   Com 6 selos o guarda da Estrada libera (`torre_liberada`).
10. **Estrada Real → Planalto → Torre dos Mestres** — Celeste (`m_celeste`, `torre1_ok`), Ferro (`m_ferro`,
    `torre2_ok`), Umbra (`m_umbra`, `torre3_ok`), Aurélio (`m_aurelio`, `torre4_ok`), e no topo a Lia (`lia_final`)
    → `campeao`. Íris, Mãe, Téo e Guardiões aparecem nos créditos; volta para casa.
11. **Depois do fim** (`campeao`): as quatro lendárias aparecem (nível 55): Terravox (Caverna Eco), Voltempest (Pico
    Granito), Solarion (Ruínas de Âmbar), Abismara (Pântano Névoa). Flags: `terravox`, `voltempest`, `solarion`,
    `abismara` (marcar depois da batalha, vencendo ou capturando). Missão `q_lendas`.

## Missões (ids de `js/data/quests.js`)
`q_carta`, `q_moinho`, `q_flor`, `q_farol`, `q_cachecol`, `q_amuleto`, `q_eclipse`, `q_selos` (juntar os 6 selos),
`q_torre`, `q_bestiario` (prêmios do Téo: 10, 25, 50 e 80 feras capturadas), `q_lendas`.

## Prêmios do Bestiário (Téo, em `aurora_lab`)
10 capturadas → 5 Orbes Grandes; 25 → 3 Poções Máximas; 50 → 3 Reviver + 3 Cura Total; 80 → Orbe Mestre (`orbemestre`).
Flags `bestiario_10`, `bestiario_25`, `bestiario_50`, `bestiario_80`.

## Ids já usados nos mapas das regiões 1 e 2 (scripts a escrever)
Região 1 (`js/world/story/region1.js`): `quarto_inicio` (ao entrar no quarto), `mae`, `aurora_menino`, `aurora_vizinha`,
`aurora_tonho`, `aurora_bloqueio` (gatilho), `mae_lia`, `vovo_juca`, `iris`, `lia_lab`, `teo`, `inicial_mesa` (ctx.arg 0..2),
`lia_batalha1` (gatilho), `rota1_amostra`, `guarda_ventania`, `ventania_ari`, `nina`, `moinho_porta`, `ventania_portao`
(gatilho: sem `selo_vento` o guarda impede e o jogador volta um passo), `ventania_benta`, `ventania_juju`, `seu_ze`,
`moinho_sargento`, `guardia_brisa`, `guia_templo` (dicas no templo; serve para qualquer templo, use `S.mapId`),
`posto_viajante1`, `otavio`, `corvina`.

Região 2 (`js/world/story/region2.js`): `lia_batalha2`, `porto_quim`, `porto_rita`, `porto_guarda`, `armazem_porta`,
`porto_caverna` (gatilho), `porto_marisa`, `porto_pipo`, `capita_iara`, `guardia_marina`, `posto_perola`,
`rasgo_armazem`, `pistao`, `caverna_fred`, `lenda_terravox`, `lenda_voltempest`, `geada_guarda`, `geada_tico`,
`geada_neve`, `geada_portao` (gatilho), `lia_batalha3`, `boris`, `guardiao_helio`, `posto_rene`, `geada_vicente`.

Genéricos (já feitos no núcleo, em `js/world/story/common.js`): `posto_cura`, `posto_loja`, `guarda_cristal`.

## Região 3 — mapas a criar (`js/world/maps/region3.js`) e ids

Ligação com o resto: a borda leste de `geada` (2 linhas abertas) liga na borda oeste de `deserto`.

| Mapa | Nome | Tipo / música | Ligações | Pessoas (id → script ou domador) |
|---|---|---|---|---|
| `deserto` | Deserto Âmbar | route / desert, bg `desert` | edges w:`geada`, e:`oasis`; links: `ruinas` (E num paredão) | domadores `ds_kaio` (Andarilho Kaio, hiker), `ds_samira` (Caçadora de Relíquias Samira, ranger), `ds_tuca` (Recruta do Eclipse, grunt, perto das ruínas); `miragem` → `deserto_miragem` (look mystic); itens superpocao, orbegrande×2 |
| `oasis` | Oásis Âmbar | town / desert | edges w:`deserto`, s:`pantano`; links `posto_oasis`, `templo_rocha`, `casa_salvia`, `casa_o2` | `oasis_guarda` (gatilho `oasis_portao` se `!selo_duna`), `oasis_mercador`, `oasis_crianca`; lago com pesca |
| `posto_oasis` | Posto de Cura | posto, loja `medio` | `oasis` | extra: `posto_oasis_visitante` |
| `templo_rocha` | Templo da Duna | temple | `oasis` | guardiã `duna` → `guardia_duna`; domadores `tr_areia`, `tr_seixo`, `tr_jaspe` |
| `casa_salvia` | Casa da Dra. Sálvia | house | `oasis` | `salvia` |
| `casa_o2` | Casa | house | `oasis` | `oasis_contador` (conta a lenda do Solarion) |
| `ruinas` | Ruínas de Âmbar | cave / spooky, bg `ruins` | `deserto` | domadores `ru_rec1`, `ru_rec2`; `cinza` → `cinza_ruinas` (se `!ruinas_ok`); `duna_ruinas` → `duna_ruinas` (se `ruinas_ok` e `!duna_volta`); `solarion` (look `mon:solarion`) → `lenda_solarion` (se `campeao` e `!solarion`); item `amuleto` (id `amuleto`) |
| `pantano` | Pântano Névoa | route / spooky, bg `swamp`, tint névoa | edges n:`oasis`, s:`nevoa` | domadores `pt_joana` (Herbalista Joana, mystic), `pt_lodo` (Pescador Lodo, fisher), `pt_rec` (Recruta, grunt), `pt_vitor` (Caçador de Fantasmas Vítor, boy); `sapo_homem` → `pantano_sapo`; `abismara` (look `mon:abismara`) → `lenda_abismara` (se `campeao` e `!abismara`) |
| `nevoa` | Vila Névoa | town / spooky | edges n:`pantano`, s:`brasa`; links `posto_nevoa`, `templo_sombra`, `casa_n1`, `casa_n2` | `nevoa_guarda` (gatilho `nevoa_portao` se `!selo_nevoa`), `nevoa_coveiro`, `nevoa_menina`; gatilho `lia_batalha4` (se `selo_duna` e `!lia4`) na entrada norte; túmulos `g` |
| `posto_nevoa` | Posto de Cura | posto `avancado` | `nevoa` | extra `posto_nevoa_visitante` |
| `templo_sombra` | Templo da Névoa | temple | `nevoa` | guardião `morvan` → `guardiao_morvan`; domadores `ts_corvo`, `ts_lua`, `ts_vela` |
| `casa_n1` | Casa da Madame Zuleica | house | `nevoa` | `nevoa_zuleica` (vidente com previsões engraçadas) |
| `casa_n2` | Casa | house | `nevoa` | `nevoa_irmaos` (dois irmãos: ids `irmao1`, `irmao2`, ambos `nevoa_irmaos`) |
| `brasa` | Cidade Brasa | town / volcano, bg `volcano` | edges n:`nevoa`; links `posto_brasa`, `templo_fogo`, `forja`, `casa_dalva`, `estrada` (E no paredão oeste) | `brasa_ferreiro`, `brasa_crianca`, `brasa_guarda` (gatilho `brasa_estrada` se `!torre_liberada`, na frente da entrada), `recruta_forja` → `forja_porta` (se `!forja_porta`, bloqueando a porta da forja); grama de cinzas `x` nas bordas |
| `posto_brasa` | Posto de Cura | posto `avancado` | `brasa` | — |
| `templo_fogo` | Templo da Brasa | temple | `brasa` | guardiã `ignea` → `guardia_ignea`; domadores `tf_brasa`, `tf_faisca`, `tf_carvao` |
| `casa_dalva` | Casa da Mineira Dalva | house | `brasa` | `dalva` |
| `forja` | Forja do Eclipse | inside / eclipse | `brasa` | domadores `fj_rec1`..`fj_rec4`; `rasgo_forja` (se `!rasgo2`) → `rasgo_forja`; `nyx` (look nyx) → `nyx_forja` (se `!eclipse_derrotado`); `iris_forja` (look elder) → `iris_forja` (se `eclipse_derrotado` e `!iris_forja_visto`) |
| `estrada` | Estrada Real | cave / cave, escura (`dark: true`) | links `brasa`, `planalto` | domadores `er_ana`, `er_leo`, `er_mia`, `er_davi` |
| `planalto` | Planalto dos Mestres | route / route | links `estrada`, `posto_planalto`, `torre1` | `planalto_veterano` |
| `posto_planalto` | Posto de Cura | posto `avancado` | `planalto` | — |
| `torre1`..`torre4` | Torre dos Mestres — 1º a 4º andar | inside / temple | `e` embaixo volta ao anterior; `^` em cima vai ao próximo (`torre5` depois do 4) | Mestre na frente da escada (bloqueando) com `if: '!torreN_ok'` e uma cópia ao lado com `if: 'torreN_ok'`; scripts `mestra_celeste` (torre1, look celeste), `mestre_ferro` (torre2, look ferro), `mestra_umbra` (torre3, look umbra), `grao_mestre` (torre4, look grao) |
| `torre5` | Topo da Torre | inside / boss | `e` volta ao `torre4` | `lia_topo` (look lia) → `lia_final` |

Convenção da Torre: em cada `torreN` o Mestre que bloqueia a escada tem id `mestre` (com `if: '!torreN_ok'`) e a cópia
dele ao lado da escada tem id `mestre_lado` (com `if: 'torreN_ok'`); os dois usam o mesmo script. O script luta se
`!torreN_ok` e, vencendo, faz `S.set('torreN_ok')` (o bloqueador some e a cópia aparece ao lado).
Introdução de jogo novo: script `intro` (em `story/region1.js`), chamado pelo núcleo com a tela preta: Íris se apresenta,
mostra uma fera (`S.showMon`), explica o mundo e chama `S.askName()`; depois o núcleo leva ao `quarto`.

Gatilhos (scripts) da região 3: `oasis_portao`, `nevoa_portao`, `lia_batalha4`, `brasa_estrada`.
Scripts de conversa da região 3: todos os ids acima + `deserto_miragem`, `oasis_guarda`, `oasis_mercador`, `oasis_crianca`,
`posto_oasis_visitante`, `guardia_duna`, `salvia`, `oasis_contador`, `cinza_ruinas`, `duna_ruinas`, `lenda_solarion`,
`pantano_sapo`, `lenda_abismara`, `nevoa_guarda`, `nevoa_coveiro`, `nevoa_menina`, `posto_nevoa_visitante`,
`guardiao_morvan`, `nevoa_zuleica`, `nevoa_irmaos`, `brasa_ferreiro`, `brasa_crianca`, `brasa_guarda`, `forja_porta`,
`guardia_ignea`, `dalva`, `rasgo_forja`, `nyx_forja`, `iris_forja`, `planalto_veterano`, `mestra_celeste`, `mestre_ferro`,
`mestra_umbra`, `grao_mestre`, `lia_final`.

## Domadores (ids de `js/world/trainers.js`)

Batalhas rodadas por scripts: `lia1`…`lia4`, `lia_final`; `g_brisa`, `g_marina`, `g_helio`, `g_duna`, `g_morvan`,
`g_ignea`; Eclipse: `mo_porta` (recruta da porta do moinho), `mo_sargento`, `ar_porta`, `rasgo1`, `cinza`, `forja_porta`
(recruta da porta da forja), `rasgo2`, `nyx`; Mestres: `m_celeste`, `m_ferro`, `m_umbra`, `m_aurelio`.

Domadores no mapa (o próprio jogo cuida: avista, fala `intro`, luta, depois fala `after`):
- Região 1: `r1_caio`, `r1_bruno`, `r1_lara`, `mo_recruta1`, `tv_kiko`, `tv_sol`, `bq_bia`, `bq_davi`, `bq_rui`.
- Região 2: `pr_ingrid`, `pr_lu`, `pr_zeca`, `pr_beto`, `ta_duda`, `ta_ondina`, `ta_caramujo`, `ar_rec1`..`ar_rec4`,
  `cv_gil`, `cv_nara`, `cv_recruta`, `pc_katia`, `pc_taiga`, `pc_bras`, `pc_lili`, `tg_inverno`, `tg_garoa`, `tg_floquio`.
- Região 3: `ds_kaio`, `ds_samira`, `ds_tuca`, `tr_areia`, `tr_seixo`, `tr_jaspe`, `ru_rec1`, `ru_rec2`, `pt_joana`,
  `pt_lodo`, `pt_rec`, `pt_vitor`, `ts_corvo`, `ts_lua`, `ts_vela`, `tf_brasa`, `tf_faisca`, `tf_carvao`,
  `fj_rec1`..`fj_rec4`, `er_ana`, `er_leo`, `er_mia`, `er_davi`.

Níveis-alvo (time do jogador mais ou menos neste nível ao chegar): Rota 1: 3–5 · Bosque: 6–8 · Templo do Vento: 10–12 ·
Brisa: 12–15 · Praia/Lia2: 11–15 · Armazém: 14–16, Rasgo1: 17–18 · Marina: 19–22 · Caverna: 15–18 · Pico: 18–22 ·
Lia3: 23–25 · Hélio: 25–28 · Deserto: 26–29 · Ruínas: 28–30, Cinza: 31 · Duna: 31–34 · Pântano: 31–34 · Lia4: 34–36 ·
Morvan: 36–39 · Forja: 37–39, Rasgo2: 40, Nyx: 42–44 · Ígnea: 43–46 · Estrada: 43–46 · Mestres: 47–52 ·
Aurélio: 52–55 · Lia final: 55–58 · Lendárias: 55.
