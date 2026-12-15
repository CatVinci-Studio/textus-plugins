---
name: fact-claims
description: >-
  Lists the statements in a text that need checking before it is published -
  figures, dates, names, quotes, rankings, causal and medical or legal claims,
  "studies show" - as comments, each with what kind of source would settle it
  and whether the text already gives one, without claiming any claim is true or
  false. Use when asked to fact-check, to find claims that need a source or to
  prepare a verification list (事实核查/待核实清单, ファクトチェック, 사실 확인, verificar datos,
  vérifier les faits, Faktencheck, проверка фактов).
license: MIT
metadata:
  textus-version: "1.0.0"
  textus-invocation: "both"
  textus-category: "check"
  textus-modes: "review"
  textus-packs: "contract standards#numbers"
  textus-sources: "Our own text. A claims-to-verify list is standard newsroom fact-checking practice (ideas only, e.g. from public fact-checking handbooks); no text copied."
  textus-label-en: "Fact-check list"
  textus-hint-en: "Flag the claims that need a source before publishing"
  textus-aliases-en: "fact-check, verify, sources"
  textus-label-zh: "事实核查清单"
  textus-hint-zh: "标出发布前需要核实或补来源的说法"
  textus-aliases-zh: "事实核查, 核实, 待核实"
  textus-label-zh-Hant: "事實查核清單"
  textus-hint-zh-Hant: "標出發布前需要查證或補來源的說法"
  textus-aliases-zh-Hant: "事實查核, 查證, 待查證"
  textus-label-ja: "ファクトチェック"
  textus-hint-ja: "公開前に裏取りが必要な記述に印を付けます"
  textus-aliases-ja: "ファクトチェック, 裏取り"
  textus-label-ko: "사실 확인"
  textus-hint-ko: "발행 전에 근거가 필요한 주장에 표시합니다"
  textus-aliases-ko: "팩트체크, 사실확인"
  textus-label-es: "Verificación de datos"
  textus-hint-es: "Señala las afirmaciones que necesitan fuente antes de publicar"
  textus-aliases-es: "verificar, datos"
  textus-label-fr: "Vérification des faits"
  textus-hint-fr: "Signale les affirmations à sourcer avant publication"
  textus-aliases-fr: "vérifier, faits"
  textus-label-de: "Faktencheck"
  textus-hint-de: "Markiert Aussagen, die vor der Veröffentlichung belegt werden müssen"
  textus-aliases-de: "faktencheck, belege"
  textus-label-ru: "Проверка фактов"
  textus-hint-ru: "Отмечает утверждения, которым нужен источник до публикации"
  textus-aliases-ru: "факты, проверка-фактов"
  textus-label-pt: "Verificação de fatos"
  textus-hint-pt: "Aponta as afirmações que precisam de fonte antes de publicar"
  textus-aliases-pt: "verificar-fatos, checagem"
---

# Fact-check list

## Scope
- The selection or the document. The stakes (a news article, a public post, an internal memo, a paper), if the user says; more stakes mean a stricter list.

## Steps
1. Read the whole text and pick every checkable statement, not opinions.
2. For each, note what is claimed, whether the text gives a source, and what would settle it.

## Do
Flag, in order of risk:
- **Figures and statistics**: amounts, percentages, rates, rankings, "most", "the first"; check the unit, the year and the base, and whether the numbers agree with each other inside the text.
- **Quotes** and **attributions**: who said it, the exact words, the date and the context.
- **Names, titles, places, dates, spellings** of people and organisations; events and their order.
- **Causal claims** ("X causes Y") and **absolutes** ("never", "all", "proven").
- **Health, legal, financial and safety claims**, which carry the highest risk.
- **Vague appeals**: "studies show", "experts say", "it is known" with nothing to follow.
- **Links, citations and quoted titles** that point to something that should exist.
- For each flag: a comment pinned to the claim that says the kind (Figure, Quote, Name, Cause, Health/legal, Vague) and what would settle it ("the original report", "the court record", "the company's filing"), and whether the text gives a source ("source given: X; confirm it says this").
- Number the flags by priority so the user can work down the list.
- If you recognise a claim that is likely wrong or outdated, say "this may be out of date; confirm with the source", never "this is false", and never present your memory as verification.

## Don't
- Edit the text.
- State that a claim is true or false, supply a replacement figure, or add a citation; you have only the text and cannot check it.
- Flag opinions, taste, or plain common knowledge ("water is wet").
- Flag so much that the real risks vanish; limit routine items.

## Deliver
- One comment per claim (all in one add_comment call), the highest risk first.
- Reply: the number of flags by kind and the three that matter most.
