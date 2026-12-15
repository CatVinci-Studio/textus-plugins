# 整理

给不合常见规范的 Markdown 画波浪线并一键修正，还能整理空行、空格、标点和换行。

用法类似 Obsidian 的 Linter，每次改动都可以一步撤销。

## Markdown

- 不合常见规范的地方会画波浪线；把指针停在上面（或把光标放进去），可以看到是哪条规则、为什么，点一下或按 Alt+Enter 修正这一块（Textus 1.4.4）。
- **修正 Markdown**（右键菜单或「插件」菜单）把能修的一次修好。
- 每个块单独检查，所以针对整篇文档的规则（标题层级、第一行、块之间的空行）不检查。

## 文字

每个命令都作用于选中的文字；没有选中时，先问一句，再整理整篇文档。在「插件」菜单或命令面板里找到它们。

- **删除空行**：删掉空段落；在选中的文字里，所有空行都删掉。
- **删除行尾空格**：删掉行尾的空格和制表符；用来换行的两个空格保留。
- **中文里改用中文标点**：「你好,世界?」变成「你好，世界？」。1.3.8 这样的小数和英文句子不变。
- **英文里改用英文标点**：「Hello，world！」变成「Hello, world!」；挨着中文的标点不变。
- **全角字母数字转半角**：「ＡＢＣ１２３」变成「ABC123」。
- **合并选中的行**（右键菜单里也有）：选中的几行合成一行，中文之间不加空格，英文单词之间加一个空格。

## 设置

- **给不合规范的 Markdown 画波浪线**：关掉后不再画线，「修正 Markdown」照常可用。
- **不检查的规则**：markdownlint 的规则，一行一条（MD009 或 no-trailing-spaces），既不画线也不修正。

## 保持原样的内容

代码、公式、文档开头的属性、链接、#标签、提醒 (@…)、%% 批注、HTML 和引用链接定义（[d]: url）都不会标出，也不会改动；Obsidian 的写法也一样：块 id（^1a2b3c）、Dataview 字段（key:: value、[key:: value]）、==高亮== 和 Obsidian Tasks 的字段（📅 2026-11-07、🔁 every week、🆔 abc123）。合并行时，字段单独占一行。括号成对替换：价格(USD) 变成 价格（USD）。

「中英文间距」插件（在中文和英文之间加空格）也不改动这些内容。

## 权限

- 读取和修改文档：检查文档并做出修正。
- Textus AI 工具：让 Textus AI 能用同样的规则检查 Markdown。

## 更新日志

- **0.5.3** - A new icon, in the same look as the other official plugins.
- **0.5.2** - Its page shows its list of changes in English in every language.
- **0.5.1** - Its package lists the libraries it carries, with their licenses.
- **0.5.0** - Each finding opens a card that names the rule and fixes that block (Alt+Enter), or sets it aside with Ignore (Textus 1.4.4).
- **0.4.1** - Remove Blank Lines and list switching leave a code block inside a longer fence (```` holding ```) alone.
- **0.4.0** - Switch selected lines to a bullet, numbered or task list (numbered counts from 1 at each level; a task keeps its tick).
- **0.3.2** - Shorter help and empty-state text.
- **0.3.1** - Its page now says in one sentence what it does, what it can do, and what changed in each version.
- **0.3.0** - Renamed Tidy (was Markdown Lint): Text Tidy's six text commands moved in; settings to turn off underlines or single rules; Obsidian's own syntax left as written.
- **0.2.1** - Tags, links, reminders and reference definitions are never flagged: the same list CJK Spacing leaves alone.
- **0.2.0** - Textus AI can check Markdown (`lint_markdown`).
- **0.1.0-0.1.2** - First versions: underlines that explain the rule, and Fix Markdown; store page and icon; runs on desktop and iOS.

<!-- ai-tools -->
## Textus AI 工具

装上这个插件后，Textus AI 在对话中可以使用：

- `lint_markdown`：用 markdownlint 的规则检查 Markdown（给定的文本或当前文档），与编辑器中划线提示的一致：每个问题的行号、规则、说明以及能否自动修复；设 fix 时还返回修复后的文本。本身不改动任何内容。
<!-- /ai-tools -->
