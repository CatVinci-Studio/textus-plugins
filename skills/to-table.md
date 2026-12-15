---
name: to-table
description: >-
  Turns prose, lists or pasted notes that compare or enumerate things into a
  Markdown table - the right columns, one row per item, values copied exactly,
  empty cells marked rather than guessed, and a note on what prose was left out.
  Use when asked to make a table, compare options or put data in rows and
  columns (做成表格/对比表, 表にする, 표로 만들기, convertir en tabla, mettre en tableau, in
  Tabelle umwandeln, оформить таблицей).
license: MIT
metadata:
  textus-version: "1.0.0"
  textus-invocation: "both"
  textus-category: "format"
  textus-modes: "write"
  textus-packs: "contract"
  textus-sources: "Our own text. GitHub Flavored Markdown table syntax (the GFM spec, CC BY-SA, facts only); table-design advice is common practice."
  textus-label-en: "Make a table"
  textus-hint-en: "Turn notes or comparisons into a Markdown table"
  textus-aliases-en: "table, comparison"
  textus-label-zh: "整理成表格"
  textus-hint-zh: "把文字或列表整理成 Markdown 表格"
  textus-aliases-zh: "表格, 对比表, 做成表格"
  textus-label-zh-Hant: "整理成表格"
  textus-hint-zh-Hant: "把文字或清單整理成 Markdown 表格"
  textus-aliases-zh-Hant: "表格, 對照表, 做成表格"
  textus-label-ja: "表にまとめる"
  textus-hint-ja: "文章やリストを Markdown の表にします"
  textus-aliases-ja: "表, 比較表, テーブル"
  textus-label-ko: "표로 만들기"
  textus-hint-ko: "글이나 목록을 Markdown 표로 바꿉니다"
  textus-aliases-ko: "표, 비교표"
  textus-label-es: "Convertir en tabla"
  textus-hint-es: "Convierte texto o listas en una tabla Markdown"
  textus-aliases-es: "tabla, comparación"
  textus-label-fr: "Mettre en tableau"
  textus-hint-fr: "Transforme un texte ou une liste en tableau Markdown"
  textus-aliases-fr: "tableau, comparatif"
  textus-label-de: "In Tabelle umwandeln"
  textus-hint-de: "Macht aus Text oder Listen eine Markdown-Tabelle"
  textus-aliases-de: "tabelle, vergleich"
  textus-label-ru: "Оформить таблицей"
  textus-hint-ru: "Превращает текст или список в таблицу Markdown"
  textus-aliases-ru: "таблица, сравнение"
  textus-label-pt: "Converter em tabela"
  textus-hint-pt: "Transforma texto ou listas em uma tabela Markdown"
  textus-aliases-pt: "tabela, comparação"
---

# Make a table

## Scope
- The selection, else the paragraph or list around the cursor, that compares things or holds repeated fields (prices, versions, people with attributes, pros and cons).

## Do
1. Find the items (rows) and the attributes they share (columns). Rows are the things compared; columns are the questions asked of each.
2. Name the columns plainly; put the identifying column first; order columns by importance and rows in the order of the source or by a natural key (date, size) the reader will expect. Keep it to about seven columns; a wider table becomes two.
3. Copy values exactly: numbers, units, currency, dates, names and wording of conditions. Do not round, convert or merge.
4. A value the text does not give: an empty cell shown as "–" (with a note below if it is not obvious why), never a guess.
5. Right-align numbers when they are compared (`---:`); keep units in the column heading rather than in every cell.
6. Cut a long sentence from a cell down to its key phrase only when no fact is lost; otherwise put details in a note under the table, referred to by a footnote mark.
7. Prose that does not fit (reasons, caveats, the argument) stays as a short paragraph above or below the table, not lost.
8. Use Markdown pipe tables (GFM). Escape a literal `|` inside a cell as `\|`.

## Don't
- Invent a column or a value to make the table look complete, or reorder ranked items in a way that changes the meaning.
- Make a table of what is a sequence or an argument; a list or a paragraph is better. Say so in the reply and leave the text as it is.
- Put a table inside a list item.

## Deliver
- Write mode: one proposal that replaces the selected text with the table (and the notes it needs).
- Reply in one sentence: the rows and columns, and any cell left empty.
