# 타임라인

사건을 한 줄에 하나씩 타임라인으로 그립니다: 언제 | 무엇 | 설명.

## 타임라인 그리기

- `timeline` 코드 블록에 한 줄에 하나씩 사건을 씁니다. 언제, 무슨 일이 있었는지, 필요하면 설명을 `|`로 나눕니다. 타임라인은 블록 아래에 그려지고, 블록을 클릭하면 소스가 다시 보여 고칠 수 있습니다.
- 사건은 쓴 순서대로 한 줄을 따라 놓이고, 사건마다 점이 찍힙니다. "언제"는 날짜, 연도, "3일째" 등 어떤 글자든 됩니다.
- 빈 줄은 건너뜁니다. 세 번째 `|` 뒤의 내용은 보이지 않습니다.
- 언어 이름 뒤에 `height=400`을 쓰면 높이를 정할 수 있습니다.
- 테마의 색으로 그리고, 테마를 바꾸면 다시 그립니다.
- HTML, PDF, Word로 내보내면 타임라인이 이미지로 들어갑니다.

## 예시

```timeline
2024-03 | 초고 | 개요와 두 장
2024-09 | 검토 | 독자 세 명의 의견
2025-01 | 출간
```

## 권한

**Textus AI 도구** 권한만 요청합니다. Textus AI가 블록을 쓰기 전에 확인할 수 있도록 하기 위해서입니다. 파일은 읽지 않으며 모두 기기 안에서 그립니다.

## 변경 내역

- **0.4.2** - A new icon, in the same look as the other official plugins.
- **0.4.1** - Its page no longer says which devices it runs on: the store shows that.
- **0.4.0** - A database can be shown as a timeline: pick Timeline among its views, and its dated rows line up in order; a click opens a row. Needs Textus 1.4.6.
- **0.3.3** - A date no longer breaks in the middle ("2024-0" over "3"); a chart drawn while its block was folded fits once it opens.
- **0.3.2** - long notes and dates wrap to fit a narrow island, the timeline uses the document's font, and an empty block says what to write
- **0.3.1** - Its page now says in one sentence what it does, what it can do, and what changed in each version.
- **0.3.0** - a tool for Textus AI, `check_timeline`
- **0.2.0** - the theme's colors, drawn again when the theme changes
- **0.1.3** - text in the theme's colors on Textus 1.3
- **0.1.2** - keeps up with quick edits: an older drawing never replaces a newer one
- **0.1.0-0.1.1** - first versions: events drawn as a timeline, a height setting, pictures in exports

<!-- ai-tools -->
## Textus AI 도구

이 플러그인을 설치하면 Textus AI가 대화 중에 사용할 수 있습니다:

- `check_timeline`: ```timeline 블록의 소스(한 줄에 사건 하나를 언제 | 무엇 | 덧붙임 으로 쓴 것)를 문서에 넣기 전에 그리지 않고 검사합니다. ok나 먼저 고칠 문제를 돌려줍니다. 펜스 없이 소스만 넘기세요.
<!-- /ai-tools -->
