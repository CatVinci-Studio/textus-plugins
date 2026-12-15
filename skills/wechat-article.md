---
name: wechat-article
description: >-
  Shapes a draft into a WeChat public-account (公众号) article - a title within the
  limit, a digest, a short opening, scannable sections with subheadings, a
  closing call to action and the platform's habits - keeping the author's facts
  and voice and never adding claims, data or sources. Use when asked to write or
  reformat a piece for 公众号 (公众号文章/推文排版, 公式アカウント記事, 위챗 공식계정 글, artículo para
  cuenta oficial de WeChat, article pour compte officiel WeChat, WeChat-Artikel,
  статья для WeChat).
license: MIT
metadata:
  textus-version: "1.0.0"
  textus-invocation: "both"
  textus-category: "format"
  textus-modes: "write"
  textus-packs: "contract craft#platforms craft#plain"
  textus-sources: "Our own text. Limits are facts from the WeChat API documentation (title 32, digest 120), dated in the craft pack; section habits from common 公众号 editing practice (ideas only); several public 公众号 writing skills were read for ideas, none copied. 网络信息内容生态治理规定 Art. 7 for the title rule."
  textus-label-en: "WeChat article"
  textus-hint-en: "Structure a post for a WeChat public account"
  textus-aliases-en: "wechat, official-account, gongzhonghao"
  textus-label-zh: "公众号文章"
  textus-hint-zh: "把稿子整理成结构清晰、标题合规的公众号推文"
  textus-aliases-zh: "推文, 微信文章"
  textus-label-zh-Hant: "公眾號文章"
  textus-hint-zh-Hant: "把稿子整理成結構清楚、標題合規的公眾號推文"
  textus-aliases-zh-Hant: "公眾號, 微信文章, 推文"
  textus-label-ja: "WeChat公式アカウント記事"
  textus-hint-ja: "原稿をWeChat公式アカウント向けの記事に整えます"
  textus-aliases-ja: "公式アカウント, 微信記事"
  textus-label-ko: "위챗 공식계정 글"
  textus-hint-ko: "원고를 위챗 공식계정에 맞는 글로 정리합니다"
  textus-aliases-ko: "위챗, 공식계정"
  textus-label-es: "Artículo de WeChat"
  textus-hint-es: "Estructura un texto para una cuenta oficial de WeChat"
  textus-aliases-es: "wechat, cuenta-oficial"
  textus-label-fr: "Article WeChat"
  textus-hint-fr: "Structure un texte pour un compte officiel WeChat"
  textus-aliases-fr: "wechat, compte-officiel"
  textus-label-de: "WeChat-Artikel"
  textus-hint-de: "Gliedert einen Text für einen WeChat-Official-Account"
  textus-aliases-de: "wechat-artikel, official-account"
  textus-label-ru: "Статья для WeChat"
  textus-hint-ru: "Структурирует текст для официального аккаунта WeChat"
  textus-aliases-ru: "wechat-статья, официальный-аккаунт"
  textus-label-pt: "Artigo para WeChat"
  textus-hint-pt: "Estrutura um texto para uma conta oficial do WeChat"
  textus-aliases-pt: "wechat, conta-oficial"
---

# WeChat article

## Scope
- The draft, notes or topic in the selection or the document. The account's type (news, tutorial, brand, personal) and reader, if the user says.

## Do
- Title: at most 32 characters; accurate, concrete, the key words first; check every candidate with measure_text (`wechat_title`). Give two or three options in the reply and use the best. No clickbait or shock words (震惊, 必看, 99%的人不知道), no stacked ！！.
- Digest (摘要): at most 120 characters, a real summary of what the reader gets, not a repeat of the title. An empty digest becomes the first characters of the body, so the first sentence must also work alone.
- Opening: one to three short lines that say why the reader should care; the reader should see the topic within the first screen.
- Body: sections of two to four short paragraphs, each with a subheading that states the point; paragraphs of one to four lines (phones are narrow); numbered steps for procedures; bold for the one key phrase in a section, not whole sentences; quotes set as block quotes; keep tables small or turn them into lists.
- Closing: a short summary or one question or call to action the user wants (follow, share, comment). Put disclosure lines (sponsored, source, original) only as the user gives them.
- Keep the author's facts, numbers and voice; keep the document's language, Chinese punctuation and the space rules of the document.
- Note in the reply that images and covers must be added in the editor, and which spot would suit an image (a bracket "[image: …]" in the text).

## Don't
- Invent data, quotes, sources, experts, case studies or sensitive claims; mark missing support "[source?]".
- Make medical, financial or absolute claims ("最有效", "第一") that the draft cannot support.
- Copy another account's article structure line by line.
- Exceed the body limits (under 20,000 characters).

## Deliver
- Write mode: one proposal restructuring the draft in place, with the title as H1 and the digest as a line the user can copy, placed after the title and marked "Digest:".
- Reply in two sentences: the title options and any limit warnings.
