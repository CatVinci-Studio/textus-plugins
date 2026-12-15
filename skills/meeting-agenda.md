---
name: meeting-agenda
description: >-
  Builds a meeting agenda from the topic, the people and the time available -
  purpose, desired outcomes, timed items each with an owner and the decision or
  output wanted, and what to read beforehand - without making up attendees or
  times. Use when asked to plan or draft an agenda for a meeting, workshop or
  review (会议议程, 会議のアジェンダ, 회의 안건, agenda de reunión, ordre du jour, Tagesordnung,
  повестка встречи).
license: MIT
metadata:
  textus-version: "1.0.0"
  textus-invocation: "both"
  textus-category: "write"
  textus-modes: "write"
  textus-packs: "contract craft#plain"
  textus-sources: "Our own text. Outcome-first agenda practice is common management advice (ideas only); the Robert's Rules of Order order of business (1876, public domain) read for structure."
  textus-label-en: "Meeting agenda"
  textus-hint-en: "Plan a timed agenda with the outcome of each item"
  textus-aliases-en: "agenda, meeting-plan"
  textus-label-zh: "会议议程"
  textus-hint-zh: "排出带时间和预期结果的会议议程"
  textus-aliases-zh: "会议议程, 议程, 开会安排"
  textus-label-zh-Hant: "會議議程"
  textus-hint-zh-Hant: "排出附時間與預期成果的會議議程"
  textus-aliases-zh-Hant: "會議議程, 議程"
  textus-label-ja: "会議のアジェンダ"
  textus-hint-ja: "時間配分と各項目のゴールを入れた議題表を作ります"
  textus-aliases-ja: "アジェンダ, 議題"
  textus-label-ko: "회의 안건"
  textus-hint-ko: "시간과 기대 결과가 있는 회의 안건을 짭니다"
  textus-aliases-ko: "안건, 회의계획"
  textus-label-es: "Agenda de reunión"
  textus-hint-es: "Prepara una agenda con tiempos y el resultado de cada punto"
  textus-aliases-es: "agenda, orden-del-día"
  textus-label-fr: "Ordre du jour"
  textus-hint-fr: "Prépare un ordre du jour minuté avec le résultat attendu de chaque point"
  textus-aliases-fr: "ordre-du-jour, programme-réunion"
  textus-label-de: "Tagesordnung"
  textus-hint-de: "Plant eine Tagesordnung mit Zeiten und dem Ziel jedes Punkts"
  textus-aliases-de: "tagesordnung, agenda"
  textus-label-ru: "Повестка встречи"
  textus-hint-ru: "Составляет повестку со временем и ожидаемым результатом по пунктам"
  textus-aliases-ru: "повестка, план-встречи"
  textus-label-pt: "Pauta de reunião"
  textus-hint-pt: "Monta uma pauta com horários e o resultado esperado de cada item"
  textus-aliases-pt: "pauta, ordem-do-dia"
---

# Meeting agenda

## Scope
- The topic, notes, thread or earlier minutes in the selection or the document, plus the length, attendees and date the user gives.

## Do
- Header: title, date and time, length, place or link, facilitator, note-taker, only those the user gives; leave unknown ones as "[time?]".
- Purpose in one sentence, and the outcome wanted ("leave with a decision on X").
- Items as a table or list: order, time box, topic phrased as a question or an outcome ("Decide who owns the rollout" rather than "Rollout"), who leads, and the type (inform, discuss, decide).
- Put decisions early, while attention is high; put information that can be read beforehand into "Read before" with links the user supplied.
- Time boxes add up to the meeting length with a few minutes for opening and wrap-up. If they cannot fit, say so in the reply and suggest what to move to a follow-up, rather than squeezing.
- Close with the next steps item: owners and dates get recorded.
- Match the group's language and register (a team stand-up differs from a board meeting).

## Don't
- Invent attendees, owners, documents, times or room names.
- List topics with no stated outcome, or stuff a one-hour meeting with ten items.
- Include items from the notes that the user said are off the table.

## Deliver
- Write mode: one proposal inserting the agenda at the cursor or replacing the selected notes.
- Reply in one sentence: the total length, and any item that needs an owner.
