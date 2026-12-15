---
name: checklist
description: >-
  Turns instructions, a procedure or a policy into a checklist - one action per
  item, starting with a verb, in the order of use, grouped into before, during
  and after when that helps - with warnings kept and nothing added to the
  procedure. Use when asked to make a checklist, a to-do list or a step list
  from a text (清单/检查表, チェックリスト, 체크리스트, lista de comprobación, liste de contrôle,
  Checkliste, чек-лист).
license: MIT
metadata:
  textus-version: "1.0.0"
  textus-invocation: "both"
  textus-category: "format"
  textus-modes: "write"
  textus-packs: "contract craft#plain"
  textus-sources: "Our own text. Checklist design after common practice in aviation and surgical safety checklists (ideas only); task-list syntax from GitHub Flavored Markdown (facts only)."
  textus-label-en: "Checklist"
  textus-hint-en: "Turn a procedure into tickable steps"
  textus-aliases-en: "checklist, to-do, steps"
  textus-label-zh: "检查清单"
  textus-hint-zh: "把步骤或规定整理成可打勾的清单"
  textus-aliases-zh: "清单, 检查表, 待办清单"
  textus-label-zh-Hant: "檢查清單"
  textus-hint-zh-Hant: "把步驟或規定整理成可勾選的清單"
  textus-aliases-zh-Hant: "清單, 檢查表, 待辦清單"
  textus-label-ja: "チェックリスト"
  textus-hint-ja: "手順や規則を確認できるチェックリストにします"
  textus-aliases-ja: "チェックリスト, 確認表"
  textus-label-ko: "체크리스트"
  textus-hint-ko: "절차나 규정을 체크할 수 있는 목록으로 만듭니다"
  textus-aliases-ko: "체크리스트, 점검표"
  textus-label-es: "Lista de comprobación"
  textus-hint-es: "Convierte un procedimiento en pasos que se pueden marcar"
  textus-aliases-es: "lista-de-comprobación, checklist"
  textus-label-fr: "Liste de contrôle"
  textus-hint-fr: "Transforme une procédure en étapes à cocher"
  textus-aliases-fr: "liste-de-contrôle, checklist"
  textus-label-de: "Checkliste"
  textus-hint-de: "Macht aus einem Ablauf abhakbare Schritte"
  textus-aliases-de: "checkliste, abhaklisten"
  textus-label-ru: "Чек-лист"
  textus-hint-ru: "Превращает инструкцию в пункты, которые можно отмечать"
  textus-aliases-ru: "чек-лист, список-дел"
  textus-label-pt: "Lista de verificação"
  textus-hint-pt: "Transforma um procedimento em etapas marcáveis"
  textus-aliases-pt: "lista-de-verificação, checklist"
---

# Checklist

## Scope
- The selection, else the section or the document, holding instructions, a policy or a process.

## Do
- One action or check per item, each starting with a verb ("Back up the database"), short enough to read at a glance; a condition goes in the item ("If the result is above 5, call…").
- Keep the order in which things must be done; when order does not matter, group by area. Use headings such as Before, During and After only when the source has those phases.
- Write each item as a Markdown task item: `- [ ] item`. Sub-steps nest under their step.
- Keep every requirement, number, limit, name and warning of the source. A warning that applies to the whole stops goes above the list as a quoted note, not as an item.
- Mark steps that must not be skipped as **critical** only when the source says so.
- Split an item that holds two actions; merge two items that always go together.
- Keep to the source's language and terms.
- Where the source is vague ("check that it works"), keep the wording and add "[what counts as working?]" so the user can fill it in.

## Don't
- Add steps, tools, checks or safety advice the source does not give.
- Turn explanations, background or reasons into items; keep them as a one-line note or leave them out, and say so.
- Use `[x]` for anything; the user ticks.

## Deliver
- Write mode: one proposal that replaces the selected text with the checklist, or adds it after the source if the user wants both.
- Reply in one sentence: the number of items and any item that stays vague.
