# 함수 그래프

x의 함수 그래프를 한 줄에 하나씩 그립니다. 예를 들어 sin(x)나 x^2 - 1.

## 그래프 그리기

- `function-plot` 코드 블록에 한 줄에 하나씩 함수를 씁니다. 그래프는 블록 아래에 그려지고, 블록을 클릭하면 소스가 다시 보여 고칠 수 있습니다.
- 줄 앞에 `y =`를 붙여도 됩니다. `2x`, `3sin(x)`는 곱셈입니다.
- + - * / ^, 괄호, x, pi (π), e와 sin, cos, tan, asin, acos, atan, sinh, cosh, tanh, exp, ln, log(밑 10), sqrt, abs, floor, ceil을 씁니다.
- x는 -10부터 10까지입니다. 언어 이름 뒤에 `xmin=-5 xmax=5`를 쓰면 바뀝니다. `ymin`, `ymax`로 y 범위를 고정하고, 쓰지 않으면 곡선에 맞춥니다.
- 언어 이름 뒤에 `height=400`을 쓰면 높이를 정할 수 있습니다.
- 읽을 수 없는 줄이 있으면 블록 아래에 무엇이 문제인지 알려 줍니다.
- 곡선마다 테마의 색을 쓰고, 테마를 바꾸면 다시 그립니다.
- HTML, PDF, Word로 내보내면 그래프가 이미지로 들어갑니다.

## 예시

```function-plot xmin=-5 xmax=5
sin(x)
x^2 / 4 - 1
```

## 권한

**Textus AI 도구** 권한만 요청합니다. Textus AI가 블록을 쓰기 전에 확인할 수 있도록 하기 위해서입니다. 파일은 읽지 않으며 모두 기기 안에서 그립니다.

## 변경 내역

- **0.3.5** - A new icon, in the same look as the other official plugins.
- **0.3.4** - Its page no longer says which devices it runs on: the store shows that.
- **0.3.3** - A chart drawn while its block was folded (a phone) fits once the block opens, instead of keeping its old size.
- **0.3.2** - Steep curves like tan(x) keep their shape and break at asymptotes; a function with nothing to draw says so; π and 2xsin(x) are read; Textus AI's check uses the fence's x range.
- **0.3.1** - Its page now says in one sentence what it does, what it can do, and what changed in each version.
- **0.3.0** - a tool for Textus AI, `check_function_plot`
- **0.2.0** - curves and axes in the theme's colors, drawn again when the theme changes
- **0.1.3** - text in the theme's colors on Textus 1.3
- **0.1.2** - -x^2 reads as -(x^2), and a range that ends at 0 is kept
- **0.1.0-0.1.1** - first versions: functions of x drawn as a picture, height and range settings, pictures in exports

<!-- ai-tools -->
## Textus AI 도구

이 플러그인을 설치하면 Textus AI가 대화 중에 사용할 수 있습니다:

- `check_function_plot`: ```function-plot 블록의 소스(한 줄에 하나씩 쓴 x의 함수. + - * / ^, 괄호, pi, e와 흔한 함수를 쓸 수 있습니다)를 문서에 넣기 전에 그리지 않고 검사합니다. ok나 먼저 고칠 문제를 돌려줍니다. 펜스 없이 소스만 넘기고, 펜스의 설정(xmin=0 xmax=100)은 meta로 넘기세요.
<!-- /ai-tools -->
