---
name: plot-check
description: >-
  Reads a story or outline for plot problems and leaves comments - holes in
  cause and effect, motives that do not hold, coincidences that solve problems,
  setups with no payoff, payoffs with no setup, stakes that vanish, and pacing
  stalls - without rewriting or choosing the fix. Use when asked to check a
  plot, find plot holes or give structural feedback on fiction (情节漏洞/剧情检查,
  筋の矛盾チェック, 줄거리 점검, agujeros de guion, trous de scénario, Plotlöcher, сюжетные
  дыры).
license: MIT
metadata:
  textus-version: "1.0.0"
  textus-invocation: "both"
  textus-category: "check"
  textus-modes: "review"
  textus-packs: "contract craft#fiction"
  textus-sources: "Our own text. Setup-and-payoff and cause-and-effect checks are common story-editing practice (ideas only); the continuity skill in this collection covers facts and names, so this one covers story logic."
  textus-label-en: "Plot check"
  textus-hint-en: "Find plot holes, weak motives and loose threads"
  textus-aliases-en: "plot-holes, story-check"
  textus-label-zh: "情节检查"
  textus-hint-zh: "找出剧情漏洞、动机不足和没收的伏笔"
  textus-aliases-zh: "剧情检查, 情节漏洞, 逻辑漏洞"
  textus-label-zh-Hant: "劇情檢查"
  textus-hint-zh-Hant: "找出劇情漏洞、動機不足與沒收的伏筆"
  textus-aliases-zh-Hant: "劇情檢查, 情節漏洞, 邏輯漏洞"
  textus-label-ja: "筋の矛盾チェック"
  textus-hint-ja: "筋の穴、動機の弱さ、回収されない伏線を探します"
  textus-aliases-ja: "筋チェック, プロット確認"
  textus-label-ko: "줄거리 점검"
  textus-hint-ko: "줄거리의 허점, 약한 동기, 회수되지 않은 복선을 찾습니다"
  textus-aliases-ko: "줄거리점검, 플롯점검"
  textus-label-es: "Revisión de trama"
  textus-hint-es: "Busca agujeros de guion, motivos débiles y hilos sueltos"
  textus-aliases-es: "trama, agujeros-de-guion"
  textus-label-fr: "Contrôle de l'intrigue"
  textus-hint-fr: "Repère trous d'intrigue, motivations faibles et fils laissés en suspens"
  textus-aliases-fr: "intrigue, trous-d-intrigue"
  textus-label-de: "Plot-Check"
  textus-hint-de: "Findet Plotlöcher, schwache Motive und lose Fäden"
  textus-aliases-de: "plotlöcher, handlungsprüfung"
  textus-label-ru: "Проверка сюжета"
  textus-hint-ru: "Ищет сюжетные дыры, слабые мотивы и незакрытые линии"
  textus-aliases-ru: "сюжет, сюжетные-дыры"
  textus-label-pt: "Revisão de enredo"
  textus-hint-pt: "Procura furos de roteiro, motivos fracos e pontas soltas"
  textus-aliases-pt: "enredo, furos-de-roteiro"
---

# Plot check

## Scope
- The selection, chapter, outline or whole manuscript the user names; else the current document. With a project folder, other chapters may be read (at most three) to confirm what was set up or paid off elsewhere. Facts and name slips belong to the continuity skill; this one is about story logic.

## Steps
1. Write for yourself the chain of events and why each follows from the last, who wants what, and what the reader has been promised.
2. Test the chain against the points below, then comment on each real problem.

## Do
Look for:
- **Cause and effect**: a step that does not follow, an event with no cause, a character acting only because the plot needs it.
- **Motive**: a choice that does not fit what the character wants or knows; an obvious easier option they ignore, with no reason given.
- **Coincidence**: luck that solves the hero's problem (it is allowed to cause trouble); a rescue or answer that arrives from outside.
- **Knowledge**: a character acting on what they could not know; a secret that everyone should have found.
- **Setup and payoff**: a gun shown and never fired; a solution that nothing earlier prepared; a thread dropped.
- **Stakes and pressure**: a threat that fades with no reason; consequences that are forgotten; the clock that stops.
- **Pacing**: a stretch where nothing changes, or where the turn is repeated.
- **Rules**: a magic, technology or social rule used inconsistently to suit a scene.
- Comment on what would settle it as a question ("Why doesn't she simply call the police here?"), or as a few options, and let the writer choose. Mark each: **Hole** (breaks the logic), **Weak** (works but strains belief), **Loose** (dangling thread, may be planned).
- Recognise what is deliberate: mystery, an unreliable narrator, a mystery explained later. Mark it "check" if you cannot tell.

## Don't
- Edit the text or write the fix; do not invent backstory to patch a hole.
- Treat genre conventions as errors, or call a hole what the text explains later.
- Judge style, taste or the ending's mood.

## Deliver
- One comment per problem (all in one add_comment call), pinned to the passage, naming the earlier or later passage it relates to.
- Reply: a count by tag and the one hole that most undermines the story.
