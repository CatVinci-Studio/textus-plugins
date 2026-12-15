# LaTeX 자동 완성

수식을 쓰는 동안 LaTeX 명령을 제안합니다.

- 수식 안(`$ … $` 사이나 수식 블록)에서 백슬래시와 명령의 앞부분을 입력합니다. 예: `\fr`, `\alp`. 백슬래시만 입력하면 자주 쓰는 명령이 나옵니다.
- 목록에는 맞는 명령이 각각 그려지는 모양과 함께 나옵니다. `\frac`부터 `\begin{pmatrix}`까지 200개가 넘습니다. 입력한 글자로 시작하는 명령이 먼저, 그 글자를 포함하는 명령이 그다음이며 대소문자는 가리지 않습니다.
- 글자를 순서대로 골라 써도 찾습니다: `\rarr`는 `\rightarrow`, `\lra`는 `\leftrightarrow`입니다.
- **Enter**나 **Tab**을 누르면 고른 명령을 쓰고 커서를 중괄호 안에 둡니다. **Esc**는 목록을 닫습니다. `\left(`, `\left[`, `\left\{`는 짝이 되는 `\right`와 함께 들어갑니다.

Textus 1.3.0 이상이 필요합니다. 요청하는 권한은 편집기 읽기 하나뿐이며, 수식에 입력한 내용을 보는 데 씁니다.

## 변경 내역

- **0.1.7** - A new icon, in the same look as the other official plugins.
- **0.1.6** - Its page no longer says which devices it runs on: the store shows that.
- **0.1.5** - The store description now opens with what the plugin does.
- **0.1.4** - A command typed out whole comes first, so Enter keeps it (\in stays \in); a command without braces is written with a space after it; with Textus 1.3.13 the list closes once a command is written.
- **0.1.3** - Its page now says in one sentence what it does, what it can do, and what changed in each version.
- **0.1.2** - Says where it runs: desktop and iPhone.
- **0.1.0-0.1.1** - First versions: over 200 commands with what each draws, letters in order, braces and caret in place, growing bracket pairs; store page and icon.
