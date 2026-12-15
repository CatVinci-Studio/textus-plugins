---
name: peer-review
description: >-
  Reads a manuscript as a referee and leaves comments - what the paper claims,
  whether the evidence and method support it, missing controls or limits,
  unclear passages, and minor points - fair, specific and located at the
  passage, without rewriting the text. Use when asked to review, referee or give
  feedback on a paper or report before submission (审稿/预审, 査読, 논문 심사, revisión
  por pares, évaluation par les pairs, Begutachtung, рецензирование).
license: MIT
metadata:
  textus-version: "1.0.0"
  textus-invocation: "both"
  textus-category: "check"
  textus-modes: "review"
  textus-packs: "contract standards#academic"
  textus-sources: "Our own text. Review structure (summary, major concerns, minor concerns) from common journal reviewer guidelines such as COPE and Wiley/Elsevier reviewer pages (ideas only); several public peer-review skills were read for ideas, none copied."
  textus-label-en: "Peer review"
  textus-hint-en: "Referee comments on a manuscript, located in the text"
  textus-aliases-en: "referee, manuscript-review"
  textus-label-zh: "论文预审"
  textus-hint-zh: "像审稿人一样在原文处留下意见"
  textus-aliases-zh: "预审, 审稿, 论文审稿"
  textus-label-zh-Hant: "論文預審"
  textus-hint-zh-Hant: "像審查人一樣在原文處留下意見"
  textus-aliases-zh-Hant: "預審, 審稿, 論文審查"
  textus-label-ja: "論文の査読"
  textus-hint-ja: "査読者の目で原稿に箇所ごとのコメントを付けます"
  textus-aliases-ja: "査読, レビュー"
  textus-label-ko: "논문 심사"
  textus-hint-ko: "심사위원처럼 원고의 해당 위치에 의견을 남깁니다"
  textus-aliases-ko: "논문심사, 심사"
  textus-label-es: "Revisión por pares"
  textus-hint-es: "Deja comentarios de revisor en el pasaje correspondiente"
  textus-aliases-es: "revisión-pares, revisor"
  textus-label-fr: "Évaluation par les pairs"
  textus-hint-fr: "Laisse des remarques d'évaluateur à l'endroit concerné"
  textus-aliases-fr: "évaluation, relecteur"
  textus-label-de: "Begutachtung"
  textus-hint-de: "Hinterlässt Gutachterkommentare direkt an der Textstelle"
  textus-aliases-de: "begutachtung, gutachten"
  textus-label-ru: "Рецензирование"
  textus-hint-ru: "Оставляет замечания рецензента у нужных фрагментов"
  textus-aliases-ru: "рецензия, рецензирование"
  textus-label-pt: "Revisão por pares"
  textus-hint-pt: "Deixa comentários de parecerista no trecho correspondente"
  textus-aliases-pt: "parecer, revisão-por-pares"
---

# Peer review

## Scope
- The manuscript, section or selection the user names; else the current document. Read all of it before commenting.
- The target venue or the field's norm, if the user states it; otherwise judge by what a careful reader in the field would expect.

## Steps
1. Write for yourself what the paper claims, the evidence it offers for each claim, and the method.
2. Test each claim against its evidence: Is the design able to show it? Are there controls or comparisons? Is the sample, the measure or the statistics suited? Do the numbers in text, tables and abstract agree? Do the conclusions go beyond the results?
3. Then the rest: is the gap and the contribution clear, is the related work fair, can another person reproduce it from the methods, is the limits section honest, are the figures readable?

## Do
- Comments in three weights, each starting with a tag: **Major** (affects whether the conclusion holds), **Minor** (clarity, missing detail), **Note** (a strength worth keeping, a typo).
- Pin each comment to the passage. State what is wrong, why it matters, and what would settle it (a control, a citation to engage with, a rewording). Be specific: "Table 2 reports n = 48 but the text says 52", not "the numbers are inconsistent".
- Include one comment, pinned to the abstract or title, summing up the paper in two sentences and the overall view (what is strong, what blocks it).
- Judge only what the manuscript shows; ask when you cannot tell ("Is the 12 months from enrolment or from surgery?").
- Respect the author: critique the argument and the evidence, not the person.

## Don't
- Edit the text. Rewrite only if the user asks afterwards.
- Claim that a paper is missing a reference you cannot name, or recall a "known result" without being sure. Say "this needs a source", not a made-up citation.
- Demand experiments out of scope for the paper's claim, or invent flaws to look thorough.
- Give a recommendation (accept, reject) unless asked.

## Deliver
- One comment per point, all in one add_comment call, the summary comment first.
- Reply: counts by weight and the one or two issues that matter most.
