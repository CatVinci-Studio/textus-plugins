---
name: flashcards
description: >-
  Turns notes, a chapter or a glossary into flashcards for active recall - one
  fact or idea per card, a clear question, a short exact answer, cloze deletions
  for definitions and lists - in a format that imports into Anki or similar,
  using only what the source states. Use when asked to make flashcards, Q&A
  cards or cloze cards from material (闪卡/记忆卡片, 単語カード・暗記カード, 플래시카드, tarjetas de
  estudio, cartes mémoire, Lernkarten, карточки для запоминания).
license: MIT
metadata:
  textus-version: "1.0.0"
  textus-invocation: "both"
  textus-category: "write"
  textus-modes: "write"
  textus-packs: "contract"
  textus-sources: "Our own text. The minimum-information principle and cloze cards are common memory-study practice (ideas only, e.g. from spaced-repetition writing guides); no text copied."
  textus-label-en: "Flashcards"
  textus-hint-en: "Make question-and-answer or cloze cards from your notes"
  textus-aliases-en: "cards, anki, cloze"
  textus-label-zh: "闪卡"
  textus-hint-zh: "把笔记做成问答或填空的记忆卡片"
  textus-aliases-zh: "闪卡, 记忆卡片, 抽认卡"
  textus-label-zh-Hant: "閃卡"
  textus-hint-zh-Hant: "把筆記做成問答或填空的記憶卡片"
  textus-aliases-zh-Hant: "閃卡, 記憶卡片, 單字卡"
  textus-label-ja: "暗記カード"
  textus-hint-ja: "ノートから一問一答や穴埋めのカードを作ります"
  textus-aliases-ja: "暗記カード, 単語カード, フラッシュカード"
  textus-label-ko: "플래시카드"
  textus-hint-ko: "노트를 문답·빈칸 카드로 만듭니다"
  textus-aliases-ko: "플래시카드, 암기카드"
  textus-label-es: "Tarjetas de estudio"
  textus-hint-es: "Crea tarjetas de pregunta-respuesta o de huecos con tus apuntes"
  textus-aliases-es: "tarjetas, flashcards"
  textus-label-fr: "Cartes mémoire"
  textus-hint-fr: "Crée des cartes question-réponse ou à trous à partir de vos notes"
  textus-aliases-fr: "cartes, fiches-révision"
  textus-label-de: "Lernkarten"
  textus-hint-de: "Erstellt Frage-Antwort- oder Lückenkarten aus Ihren Notizen"
  textus-aliases-de: "lernkarten, karteikarten"
  textus-label-ru: "Карточки"
  textus-hint-ru: "Делает из заметок карточки вопрос-ответ или с пропусками"
  textus-aliases-ru: "карточки, флэшкарты"
  textus-label-pt: "Cartões de estudo"
  textus-hint-pt: "Cria cartões de pergunta-resposta ou de lacunas a partir de suas notas"
  textus-aliases-pt: "cartões, flashcards"
---

# Flashcards

## Scope
- The notes, chapter or glossary in the selection or the document; the learner's level and the exam, if stated. Only the source is true.

## Do
- One card, one idea: if an answer has more than one fact, split it into cards; an answer is a word, a number, a phrase or at most one short sentence.
- Question cards: a precise question that has one right answer ("What does HTTP status 429 mean?"), never "Tell me about X". Ask for the why or how for ideas, not only for names.
- Cloze cards for definitions and lists: the sentence with the key term hidden as `{{c1::term}}` (Anki cloze syntax); one deletion per card, or one deletion per item of an ordered list.
- Include the context a card needs to stand alone (the chapter, the topic in brackets) so it is not ambiguous in a mixed deck.
- Keep numbers, formulas, dates and spellings exactly as in the source; formulas in math notation.
- Keep every card faithful to the text: if the source is unclear or contradictory, skip it or write "(unclear in the source)".
- Output format: a table `| Front | Back |` with one row per card, or, when the user mentions Anki, lines `front;back` (using the semicolon separator) and cloze lines in a separate group; say how to import.
- Cards in the language of the source; a language-learning source gets the word on one side and the meaning and an example sentence from the source on the other.
- Aim for the cards that matter: about one per significant point, not one per sentence. Say if you left material out.

## Don't
- Invent facts, examples or mnemonics that are not in the source; do not add a "fun fact".
- Use yes/no cards, answers that give away the question, or cards that test trivia of the wording.
- Write one huge card for a whole list.

## Deliver
- Write mode: one proposal that inserts the cards after the notes (or in a new section) and leaves the notes untouched.
- Reply in one sentence: the number of cards and what you left out.
