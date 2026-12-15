---
name: reading-level
description: >-
  Checks how hard a text is for its intended reader and leaves comments on the
  passages that are too hard or too easy - long sentences, stacked clauses,
  undefined jargon and abbreviations, hidden subjects, dense numbers, skipped
  steps - with a measure of sentence length, without rewriting. Use when asked
  about readability, reading level, whether text is too hard or whether a
  beginner can follow it (可读性/难度检查, 読みやすさチェック, 가독성 점검, legibilidad, lisibilité,
  Verständlichkeit prüfen, удобочитаемость).
license: MIT
metadata:
  textus-version: "1.0.0"
  textus-invocation: "both"
  textus-category: "check"
  textus-modes: "review"
  textus-packs: "contract craft#plain"
  textus-sources: "Our own text. Sentence-length targets from the Federal Plain Language Guidelines (public domain) and GOV.UK guidance (OGL v3.0), summarised; the idea that formulas such as Flesch only approximate is standard readability research."
  textus-label-en: "Reading level"
  textus-hint-en: "Find the passages too hard for the intended reader"
  textus-aliases-en: "readability, plain-check, too-hard"
  textus-label-zh: "可读性检查"
  textus-hint-zh: "标出目标读者读起来吃力的段落"
  textus-aliases-zh: "可读性, 难度检查, 读得懂吗"
  textus-label-zh-Hant: "可讀性檢查"
  textus-hint-zh-Hant: "標出目標讀者讀起來吃力的段落"
  textus-aliases-zh-Hant: "可讀性, 難度檢查, 看得懂嗎"
  textus-label-ja: "読みやすさチェック"
  textus-hint-ja: "想定読者にとって難しい箇所に印を付けます"
  textus-aliases-ja: "読みやすさ, 難易度チェック"
  textus-label-ko: "가독성 점검"
  textus-hint-ko: "독자에게 어려운 부분을 표시합니다"
  textus-aliases-ko: "가독성, 난이도"
  textus-label-es: "Legibilidad"
  textus-hint-es: "Señala los pasajes demasiado difíciles para el lector previsto"
  textus-aliases-es: "legibilidad, nivel-lectura"
  textus-label-fr: "Lisibilité"
  textus-hint-fr: "Repère les passages trop difficiles pour le lecteur visé"
  textus-aliases-fr: "lisibilité, niveau-de-lecture"
  textus-label-de: "Verständlichkeit prüfen"
  textus-hint-de: "Markiert Passagen, die für die Zielgruppe zu schwer sind"
  textus-aliases-de: "verständlichkeit, lesbarkeit"
  textus-label-ru: "Удобочитаемость"
  textus-hint-ru: "Отмечает фрагменты, слишком трудные для читателя"
  textus-aliases-ru: "читаемость, сложность"
  textus-label-pt: "Legibilidade"
  textus-hint-pt: "Aponta os trechos difíceis demais para o leitor pretendido"
  textus-aliases-pt: "legibilidade, nível-de-leitura"
---

# Reading level

## Scope
- The selection or the document. The intended reader (a customer, a patient, a first-year student, an expert), if the user says; with none, the general adult reader.

## Steps
1. Run measure_text on the scope (`chars`) when it helps, and count sentences to get the average and the longest sentence lengths. In English and similar languages, count words; in Chinese and Japanese, characters (about 50–60 characters are long for Japanese, about 40–50 for Chinese).
2. Go through the text paragraph by paragraph for the causes below.

## Do
Comment on passages that are hard for this reader:
- **Long sentences**: over about 25 words (or the character limits above), or with stacked subordinate clauses; say where it could split, without doing it.
- **Jargon and abbreviations** not explained at first use; terms used for the same thing in different ways.
- **Hidden actors**: passives and noun-heavy phrases that hide who does what.
- **Skipped steps**: a step or fact the reader must already know.
- **Dense numbers** or lists packed into a sentence; a paragraph with several ideas.
- **Abstract with no example** where the reader would need one.
- **Too easy**: passages that over-explain or talk down, when the reader is expert.
- Start with one comment on the title or opening, giving a verdict in two sentences: the likely reader level, the average and longest sentence length, and the main cause of difficulty. Say that readability formulas only approximate and no score replaces a test with real readers.
- Each comment: the problem, why it is hard for this reader, and a direction ("define at first use", "split at the semicolon"); never the rewritten text.
- Mention what works, briefly, once, if it matters.

## Don't
- Rewrite or edit the text, or "fix" it unless the user asks afterwards.
- Report a precise grade level or score as truth; give ranges and the numbers you measured.
- Penalise necessary technical terms for an expert reader, or lecture on style.

## Deliver
- One comment per passage (all in one add_comment call), the verdict comment first.
- Reply: the verdict in one sentence and the number of comments.
