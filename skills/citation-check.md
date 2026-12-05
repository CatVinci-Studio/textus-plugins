---
name: citation-check
description: >-
  Checks in-text citations and the reference list against each other and against
  one style - every citation has an entry, every entry is cited, authors, years,
  titles, volumes, pages, DOIs and punctuation are consistent and in the chosen
  style - and leaves comments, without fixing entries from memory or inventing
  missing details. Use when asked to check citations, references, a bibliography
  or citation style (引用核对/参考文献检查, 引用文献チェック, 참고문헌 점검, revisar citas, vérifier les
  références, Literaturverzeichnis prüfen, проверка ссылок).
license: MIT
metadata:
  textus-version: "1.0.0"
  textus-invocation: "both"
  textus-category: "check"
  textus-modes: "review"
  textus-packs: "contract standards#academic"
  textus-sources: "Our own text. Style rules summarised from APA 7, MLA 9, Chicago 18 (summarised only), GB/T 7714-2025 (summarised) and the pack's academic rules; Crossref DOI syntax facts only."
  textus-label-en: "Citation check"
  textus-hint-en: "Match citations to the reference list and the style"
  textus-aliases-en: "citations, references, bibliography"
  textus-label-zh: "引用核对"
  textus-hint-zh: "核对正文引用与参考文献，并检查格式"
  textus-aliases-zh: "引用, 参考文献, 文献格式"
  textus-label-zh-Hant: "引用核對"
  textus-hint-zh-Hant: "核對內文引用與參考書目，並檢查格式"
  textus-aliases-zh-Hant: "引用, 參考書目, 文獻格式"
  textus-label-ja: "引用文献チェック"
  textus-hint-ja: "本文中の引用と文献リストを突き合わせ、書式を確認します"
  textus-aliases-ja: "引用, 参考文献, 文献リスト"
  textus-label-ko: "참고문헌 점검"
  textus-hint-ko: "본문 인용과 참고문헌 목록을 대조하고 형식을 확인합니다"
  textus-aliases-ko: "인용, 참고문헌"
  textus-label-es: "Revisión de citas"
  textus-hint-es: "Contrasta las citas con la lista de referencias y el estilo"
  textus-aliases-es: "citas, referencias, bibliografía"
  textus-label-fr: "Vérification des références"
  textus-hint-fr: "Confronte citations et liste de références, et contrôle le style"
  textus-aliases-fr: "références, citations, bibliographie"
  textus-label-de: "Literaturverzeichnis prüfen"
  textus-hint-de: "Gleicht Zitate und Verzeichnis ab und prüft den Stil"
  textus-aliases-de: "zitate, literaturverzeichnis, quellenangaben"
  textus-label-ru: "Проверка ссылок"
  textus-hint-ru: "Сверяет цитаты со списком литературы и проверяет стиль"
  textus-aliases-ru: "ссылки, список-литературы, библиография"
  textus-label-pt: "Revisão de citações"
  textus-hint-pt: "Confere as citações com a lista de referências e o estilo"
  textus-aliases-pt: "citações, referências, bibliografia"
---

# Citation check

## Scope
- The selection or the document with its reference list. The style the user names (APA, MLA, Chicago, GB/T 7714, IEEE, a journal's own); else the style the list mostly follows, which you state in the first comment.

## Steps
1. List every in-text citation (author-year, number, footnote) and every reference-list entry.
2. Match them both ways, then check each entry's form against the style.

## Do
Comment on:
- **Cited but not listed**, and **listed but not cited**; numbered citations out of order or skipping a number.
- **Mismatches**: the author's spelling or the year differs between text and list; "et al." used against the style's author-count rule; two works by the same author and year without a, b.
- **Missing parts**: no year, no title, no publisher or journal, no volume, issue, pages or DOI where the style asks for them. Say what is missing without supplying it.
- **Form**: author initials, name order, capitalisation of titles, italics, the punctuation and order of parts, DOI as a full URL where the style asks, the style's abbreviations; Chinese and Japanese entries in the style's own layout, with the language mark where the style asks for one.
- **Mixed styles** in one list; entries not in the list's sort order.
- **Suspect entries**: an entry that looks incomplete or internally odd (an impossible year, a page range running backwards, a volume that does not suit the journal). Say it needs checking in the source, never that it is fake.
- Pin the comment to the entry or the citation, and say the rule.

## Don't
- Edit the text or the entries. Fix them only if the user asks afterwards.
- Fill in missing authors, years, titles, volumes, pages or DOIs from memory, or "correct" a title you think you recognise.
- Say a source exists or does not exist; you have only the text and cannot look it up. To verify, the user checks the publisher or a database.
- Treat a style's minor variants (a journal's house rule) as errors; ask which one applies.

## Deliver
- One comment per issue (all in one add_comment call), the style statement first; entries with several issues in one comment.
- Reply: counts by kind, and any citation with no entry or entry with no citation.
