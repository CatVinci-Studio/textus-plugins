---
name: release-notes
description: >-
  Turns commit messages, issue titles or a rough change list into release notes
  or a changelog entry for users - grouped as added, changed, fixed and removed,
  each line saying what the user can now do or no longer needs to, with breaking
  changes and upgrade steps first - and nothing invented about what changed. Use
  when asked for release notes, a changelog or an update note (更新日志/发版说明,
  リリースノート・更新履歴, 릴리스 노트, notas de la versión, notes de version, Versionshinweise,
  заметки о релизе).
license: MIT
metadata:
  textus-version: "1.0.0"
  textus-invocation: "both"
  textus-category: "format"
  textus-modes: "write"
  textus-packs: "contract craft#plain"
  textus-sources: "Our own text. Groups follow the Keep a Changelog convention (keepachangelog.com, MIT; the grouping idea only); user-facing wording after GOV.UK content design guidance (OGL v3.0), summarised."
  textus-label-en: "Release notes"
  textus-hint-en: "Turn a change list into user-facing release notes"
  textus-aliases-en: "changelog, whats-new, release"
  textus-label-zh: "更新日志"
  textus-hint-zh: "把改动列表写成面向用户的更新说明"
  textus-aliases-zh: "更新日志, 发版说明, 更新说明"
  textus-label-zh-Hant: "更新日誌"
  textus-hint-zh-Hant: "把變更清單寫成面向使用者的更新說明"
  textus-aliases-zh-Hant: "更新日誌, 版本說明, 更新說明"
  textus-label-ja: "リリースノート"
  textus-hint-ja: "変更の一覧をユーザー向けのリリースノートにします"
  textus-aliases-ja: "リリースノート, 更新履歴, 変更履歴"
  textus-label-ko: "릴리스 노트"
  textus-hint-ko: "변경 목록을 사용자용 릴리스 노트로 바꿉니다"
  textus-aliases-ko: "릴리스노트, 변경이력"
  textus-label-es: "Notas de la versión"
  textus-hint-es: "Convierte una lista de cambios en notas para los usuarios"
  textus-aliases-es: "notas-de-versión, changelog"
  textus-label-fr: "Notes de version"
  textus-hint-fr: "Transforme une liste de changements en notes pour les utilisateurs"
  textus-aliases-fr: "notes-de-version, journal-des-modifications"
  textus-label-de: "Versionshinweise"
  textus-hint-de: "Macht aus einer Änderungsliste Hinweise für Anwender"
  textus-aliases-de: "versionshinweise, änderungsprotokoll"
  textus-label-ru: "Заметки о релизе"
  textus-hint-ru: "Превращает список изменений в заметки для пользователей"
  textus-aliases-ru: "заметки-о-релизе, список-изменений"
  textus-label-pt: "Notas de versão"
  textus-hint-pt: "Transforma uma lista de mudanças em notas para os usuários"
  textus-aliases-pt: "notas-de-versão, registro-de-mudanças"
---

# Release notes

## Scope
- The commit lines, issue or pull-request titles, notes or the draft changelog in the selection or the document; the version number and date, the audience (end users or developers), and an existing changelog's style if the user pastes it.

## Do
- Header: version and date exactly as the user gives them (`## 1.4.0 - 2026-12-05` or the file's own format); if one is missing, "[version?]" or "[date?]".
- Group under: **Breaking changes** and **Upgrade steps** first when there are any, then **Added**, **Changed**, **Fixed**, **Removed**, **Security** (omit the empty ones). Use the existing file's group names when it has them.
- One line per change, in the user's terms: what they can now do, what behaves differently, what no longer breaks ("Export now keeps heading levels"), not the code change ("refactor exporter module"). Add the issue or pull-request number when the input has it.
- Merge lines that are one change; drop pure internals (refactors, test, CI, dependency bumps) unless users are affected, and list those in the reply as "left out".
- Breaking changes: say what breaks, who is affected, and what to do, from the material.
- Thank contributors by handle only if the input names them.
- Newest version on top when added to an existing changelog; keep its link and heading style.

## Don't
- Invent changes, versions, dates, numbers, links or migration steps; if a commit message is too vague to tell what changed, keep its words and mark "[what changed for users?]".
- Oversell ("huge improvements") or hide a breaking change.
- Mix internal jargon or ticket codes into the lines for users.

## Deliver
- Write mode: one proposal that adds the entry (at the top of an existing changelog) or replaces the raw list.
- Reply in two sentences: the number of lines per group, and the items left out or unclear.
