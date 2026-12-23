# Excalidraw

在 Textus 的标签页里用 [Excalidraw](https://excalidraw.com) 画手绘风格的图。

从侧边栏打开一个 `.excalidraw` 文件，或者在插件菜单里选**新建绘图**，绘图会占满一个标签页，用的就是 Excalidraw 自己的工具：形状、箭头、文字、图片和素材库。画的内容会随时保存到文件里。

- 用 Obsidian 的 Excalidraw 插件画的图（`.excalidraw.md`）也能打开和保存。笔记的 front matter 和其他部分保持原样，原来压缩的绘图数据仍然压缩，图里文字的列表会重新写好，搜索照样能找到。笔记链接的图片也会显示。
- 页面跟随 Textus 的语言和浅色、深色模式。
- 打开期间如果文件在别处被改了，标签页会显示新的绘图；保存时不会覆盖别处的修改。
- 插件自带 Excalidraw 的手写字体，但不含它的中文字体，所以中文和日文用系统字体显示。

插件需要读写文件：读取绘图和它链接的图片，只写入你正在编辑的绘图。

## 更新日志

- **0.2.1** - When Excalidraw's library fails to start on opening a drawing (seen on Windows, the tab left blank), it is loaded again once; if it still can't start, the tab says why and the plugin's log has the error. A drawing that failed to show is never saved over its file.
- **0.2.0** - A stroke made just before the tab closes is no longer lost. With Textus 1.4.11, Cmd + and Cmd - (Ctrl on Windows) and a pinch over the tab zoom the drawing.
- **0.1.3** - Its icon is Excalidraw's own logo.
- **0.1.2** - Its page is in every language Textus speaks.
- **0.1.1** - Its package lists the libraries it carries, with their licenses.
- **0.1.0** - first version: `.excalidraw` and Obsidian Excalidraw drawings edited in a tab with Excalidraw.
