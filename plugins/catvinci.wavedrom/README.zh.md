# WaveDrom

用 WaveJSON 画数字时序图和寄存器字段图。

## 画一张图

- 写一个 `wavedrom` 代码块，里面写 WaveJSON。图会画在代码块下方；点进代码块可以再看到并修改源码。
- `signal` 里是各条信号：每条有 `name`、`wave` 波形字符串（`p n h l 0 1 x z . |`，以及表示数值的 `= 2-9`）和数值标签 `data`。以标签开头的列表把几条信号分成一组；`{}` 留一行空白。
- 写 `reg` 则画寄存器的字段：`{ reg: [{ bits: 8, name: "data" }] }`。
- 手写的 JSON 也能读：键不加引号、单引号、末尾多余的逗号和 `//` 注释都可以。
- 源码有错时，代码块下方会说明问题。
- 在语言后面写 `height=400` 可以设置图的高度。
- 深色主题下使用 WaveDrom 的深色外观。导出 HTML、PDF、Word 时，图会按导出的配色重画，作为图片放进去。

## 示例

```wavedrom
{ signal: [
  { name: "clk",  wave: "p....." },
  { name: "data", wave: "x.345x", data: ["a", "b", "c"] }
]}
```

## 权限

只需要 **Textus AI 工具** 权限，让 Textus AI 在写入代码块前先检查一遍。WaveDrom 随插件一起安装：它不读取任何文件，全部在本机绘制。

## 更新日志

- **0.3.7** - A new icon, in the same look as the other official plugins.
- **0.3.6** - Its page no longer says which devices it runs on: the store shows that.
- **0.3.5** - Its package lists the libraries it carries, with their licenses.
- **0.3.4** - A very long diagram shrinks only as far as its labels stay readable, then scrolls sideways (a phone).
- **0.3.3** - Readable in dark mode: the lines and text take the theme's colours on the page's own background; a diagram drawn while its block was folded fits once it opens. A long diagram shrinks to the column instead of being cut off.
- **0.3.2** - Diagrams take the theme's font and line colour, grow with the document's zoom, and `height=` now resizes the diagram itself.
- **0.3.1** - Its page now says in one sentence what it does, what it can do, and what changed in each version.
- **0.3.0** - a tool for Textus AI, `check_wavedrom`
- **0.2.0** - drawn again when the theme changes, with the chart page of Textus 1.3.2
- **0.1.3** - text in the theme's colors on Textus 1.3
- **0.1.2** - exports carry the diagram in the export's colors
- **0.1.0-0.1.1** - first versions: WaveJSON drawn with WaveDrom, dark skin, a height setting, pictures in exports

<!-- ai-tools -->
## Textus AI 工具

装上这个插件后，Textus AI 在对话中可以使用：

- `check_wavedrom`：在把 ```wavedrom 块写进文档之前检查它的源码（WaveJSON：带 wave 字符串和 data 的信号通道，或寄存器的各个字段），不实际绘制。返回 ok，或需要先修正的问题。传入时不带代码围栏。
<!-- /ai-tools -->
