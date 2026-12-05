---
name: argument-check
description: >-
  Checks an essay, report or opinion piece for the soundness of its reasoning
  and leaves comments - the claim and whether it is stated, reasons that do not
  support it, hidden assumptions, leaps, overreach from the evidence, unfair
  comparisons, circular and one-sided arguments, and missing counterarguments -
  without rewriting or judging the topic. Use when asked to check the logic or
  argument of a text, find weak reasoning or give feedback on a thesis
  (逻辑检查/论证检查, 論理チェック, 논증 점검, revisar el argumento, vérifier le raisonnement,
  Argumentation prüfen, проверка аргументации).
license: MIT
metadata:
  textus-version: "1.0.0"
  textus-invocation: "both"
  textus-category: "check"
  textus-modes: "review"
  textus-packs: "contract"
  textus-sources: "Our own text. Claim, warrant and evidence follow Toulmin's model (the idea only); common informal-fallacy names are standard logic teaching."
  textus-label-en: "Argument check"
  textus-hint-en: "Find gaps and leaps in the reasoning"
  textus-aliases-en: "logic, reasoning, critique"
  textus-label-zh: "论证检查"
  textus-hint-zh: "找出论证中的漏洞、跳跃和以偏概全"
  textus-aliases-zh: "逻辑检查, 论证, 论点检查"
  textus-label-zh-Hant: "論證檢查"
  textus-hint-zh-Hant: "找出論證中的漏洞、跳躍與以偏概全"
  textus-aliases-zh-Hant: "邏輯檢查, 論證, 論點檢查"
  textus-label-ja: "論理チェック"
  textus-hint-ja: "論の飛躍や根拠の不足を探してコメントします"
  textus-aliases-ja: "論理, 論証チェック"
  textus-label-ko: "논증 점검"
  textus-hint-ko: "논리의 허점과 비약을 찾아 의견을 남깁니다"
  textus-aliases-ko: "논리, 논증"
  textus-label-es: "Revisar el argumento"
  textus-hint-es: "Busca huecos y saltos en el razonamiento"
  textus-aliases-es: "argumento, lógica"
  textus-label-fr: "Vérifier le raisonnement"
  textus-hint-fr: "Repère les failles et les sauts dans l'argumentation"
  textus-aliases-fr: "raisonnement, logique"
  textus-label-de: "Argumentation prüfen"
  textus-hint-de: "Findet Lücken und Sprünge in der Argumentation"
  textus-aliases-de: "argumentation, logik"
  textus-label-ru: "Проверка аргументации"
  textus-hint-ru: "Находит пробелы и скачки в рассуждении"
  textus-aliases-ru: "аргументация, логика"
  textus-label-pt: "Verificar o argumento"
  textus-hint-pt: "Encontra lacunas e saltos no raciocínio"
  textus-aliases-pt: "argumento, lógica-pt"
---

# Argument check

## Scope
- The selection or the document. The reader and the aim (persuade, inform, decide), if the user says.

## Steps
1. Write down for yourself the main claim (what the author wants the reader to accept), each reason, and the evidence behind each.
2. For every reason, ask: does the evidence show it, and does it lead to the claim? Then look for the points below.

## Do
Comment on:
- **No clear claim**, or a claim that shifts between sections.
- **Reason without evidence**: an assertion, an appeal to "everyone knows" or to authority with no source.
- **Leap**: a conclusion that does not follow (correlation taken as cause, a single case as a rule, a part taken for the whole).
- **Hidden assumption**: what must be true for the step to hold but is never said, and whether the reader will accept it.
- **Overreach**: the claim is stronger than the evidence ("proves", "always", "all") or reaches wider than the sample.
- **Unfair comparison** or a weak opponent (a straw man), loaded words that do the work of an argument, or a false choice between two options.
- **Circularity**: the conclusion is used as its own reason.
- **Missing counterargument**: the most obvious objection a reader would raise, and whether the text answers it.
- **Internal conflict**: two statements that cannot both be true.
- **Irrelevance**: a good point that is not about the claim.
- For each comment: name the passage, say what is wrong in a sentence, say why it matters, and ask what would repair it (a source, a qualifier, an answer to the objection). Mark it **Gap**, **Overreach** or **Question**. Praise a strong step briefly when it is the key one.

## Don't
- Edit the text; do not rewrite the argument unless the user asks afterwards.
- Judge the conclusion's truth, or argue the other side; check how the case is made.
- Name a fallacy by its Latin label without showing the problem in the passage.
- Add facts of your own to settle the point; if a fact is needed, say "this needs evidence".

## Deliver
- One comment per point (all in one add_comment call), pinned to the passage; a first comment on the title or opening states the main claim as you read it, so the author can see whether it matches the intention.
- Reply: counts by tag and the weakest link in the chain.
