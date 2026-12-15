# 関数グラフ

x の関数のグラフを 1 行に 1 つずつ描きます。たとえば sin(x) や x^2 - 1。

## グラフを描く

- `function-plot` のコードブロックに、1 行に 1 つ関数を書きます。グラフはその下に描かれ、ブロックをクリックするとソースが表示され、編集できます。
- 行頭に `y =` を付けてもかまいません。`2x` や `3sin(x)` は掛け算になります。
- + - * / ^、括弧、x、pi（π）、e と sin、cos、tan、asin、acos、atan、sinh、cosh、tanh、exp、ln、log（底 10）、sqrt、abs、floor、ceil が使えます。
- x の範囲は -10 から 10 です。言語名の後に `xmin=-5 xmax=5` と書くと変えられます。`ymin`・`ymax` で y の範囲を固定でき、書かなければ曲線に合わせます。
- 言語名の後に `height=400` と書くと高さを指定できます。
- 読めない行があると、ブロックの下に何が問題かを表示します。
- 曲線にはテーマの色が使われ、テーマを変えると描き直します。
- HTML・PDF・Word に書き出すと、グラフは画像として入ります。

## 例

```function-plot xmin=-5 xmax=5
sin(x)
x^2 / 4 - 1
```

## 権限

求めるのは **Textus AI のツール** だけで、Textus AI がブロックを書く前に確認できるようにするためです。ファイルは読まず、すべて端末の中で描きます。

## 更新履歴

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
## Textus AI のツール

このプラグインを入れると、Textus AI が会話の中で使えます：

- `check_function_plot`：```function-plot ブロックのソース（x の関数を一行に一つ。+ - * / ^、括弧、pi、e とよく使う関数が使えます）を、文書に入れる前に描画せずに検査します。ok か、先に直すべき問題を返します。フェンスを除いたソースを渡し、フェンスの指定（xmin=0 xmax=100）は meta に入れてください。
<!-- /ai-tools -->
