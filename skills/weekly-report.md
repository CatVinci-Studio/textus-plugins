---
name: weekly-report
description: >-
  Turns a week's scattered notes, commit lines or task lists into a short report
  for a manager or team - done, in progress, blocked with what is needed, next,
  and numbers kept exactly - without padding or invented progress. Use when
  asked for a weekly or daily report, a status update or a progress summary
  (周报/日报/工作汇报, 週報・日報, 주간 보고, informe semanal, rapport hebdomadaire,
  Wochenbericht, недельный отчёт).
license: MIT
metadata:
  textus-version: "1.0.0"
  textus-invocation: "both"
  textus-category: "write"
  textus-modes: "write"
  textus-packs: "contract craft#plain"
  textus-sources: "Our own text. Report shape from the common done / doing / blocked / next status pattern and BLUF in AR 25-50 (public domain); no text taken from any collection."
  textus-label-en: "Weekly report"
  textus-hint-en: "Turn this week's notes into a clear status report"
  textus-aliases-en: "status, progress-report, standup"
  textus-label-zh: "周报"
  textus-hint-zh: "把本周记录整理成清晰的工作汇报"
  textus-aliases-zh: "周报, 日报, 工作汇报"
  textus-label-zh-Hant: "週報"
  textus-hint-zh-Hant: "把本週紀錄整理成清楚的工作報告"
  textus-aliases-zh-Hant: "週報, 日報, 工作報告"
  textus-label-ja: "週報・日報"
  textus-hint-ja: "今週のメモを分かりやすい進捗報告にまとめます"
  textus-aliases-ja: "週報, 日報, 進捗報告"
  textus-label-ko: "주간 보고"
  textus-hint-ko: "이번 주 메모를 알기 쉬운 업무 보고로 정리합니다"
  textus-aliases-ko: "주간보고, 일일보고"
  textus-label-es: "Informe semanal"
  textus-hint-es: "Convierte las notas de la semana en un informe de estado claro"
  textus-aliases-es: "informe-semanal, estado"
  textus-label-fr: "Rapport hebdomadaire"
  textus-hint-fr: "Transforme les notes de la semaine en point d'avancement clair"
  textus-aliases-fr: "rapport-hebdo, point-avancement"
  textus-label-de: "Wochenbericht"
  textus-hint-de: "Macht aus den Notizen der Woche einen klaren Statusbericht"
  textus-aliases-de: "wochenbericht, statusbericht"
  textus-label-ru: "Недельный отчёт"
  textus-hint-ru: "Превращает заметки за неделю в понятный отчёт о статусе"
  textus-aliases-ru: "отчёт, статус"
  textus-label-pt: "Relatório semanal"
  textus-hint-pt: "Transforma as notas da semana num relatório de status claro"
  textus-aliases-pt: "relatório-semanal, status"
---

# Weekly report

## Scope
- The notes, task list, commit log or chat paste in the selection or the document. The period is the one the notes cover; ask only if no date appears anywhere and the report needs one.

## Do
- Lead with one or two sentences of overall status: on track, at risk or blocked, and the main reason, as the notes support it.
- Sections, leaving out one the notes give nothing for: **Done** (outcomes, not activities: "shipped the export fix", not "worked on export"), **In progress** (with the state: percent only if the notes give it), **Blocked or at risk** (what blocks it, who can unblock it, by when), **Next week** (the few items that matter, in priority order), **Numbers** (metrics, dates, versions exactly as given).
- Combine duplicate lines; group by project or goal when there are several, otherwise by section.
- Put the decision or help you need from the reader first when there is one ("Need: approval for X by Thursday").
- Report in the first person plural or singular as the notes do. Short bullets, one line each, the owner named when the notes name it.
- A missing detail: "[date?]", "[owner?]", "[number?]".

## Don't
- Invent progress, percentages, dates, names or causes, or turn a plan into a result.
- Hide a slip in a vague phrase ("some delays"); say what slipped and by how much when the notes say so.
- Pad with activities that changed nothing.

## Deliver
- Write mode: one proposal replacing the notes with the report, or appended below if the user wants the notes kept.
- Reply in one sentence: the status you reported and what is still missing.
