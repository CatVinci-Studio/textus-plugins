# LaTeX 補全

撰寫公式時提示 LaTeX 指令。

- 在公式裡（`$ … $` 之間或數學區塊中）輸入反斜線和指令的開頭，例如 `\fr`、`\alp`。只輸入一個反斜線時，會列出常用的指令。
- 清單裡是符合的指令，每個都附上它畫出來的樣子，共 200 多個，從 `\frac` 到 `\begin{pmatrix}`。以你輸入的內容開頭的指令排在前面，其次是包含它的，不分大小寫。
- 依序輸入指令裡的字母也能找到它：`\rarr` 就是 `\rightarrow`，`\lra` 就是 `\leftrightarrow`。
- 按 **Enter** 或 **Tab** 寫入選取的指令，游標停在大括號裡；**Esc** 關閉清單。`\left(`、`\left[` 和 `\left\{` 會連同對應的 `\right` 一起寫入。

需要 Textus 1.3.0 以上版本。外掛只要求一項權限：讀取編輯器，用來看到你在公式裡輸入的內容。

## 更新紀錄

- **0.1.7** - A new icon, in the same look as the other official plugins.
- **0.1.6** - Its page no longer says which devices it runs on: the store shows that.
- **0.1.5** - The store description now opens with what the plugin does.
- **0.1.4** - A command typed out whole comes first, so Enter keeps it (\in stays \in); a command without braces is written with a space after it; with Textus 1.3.13 the list closes once a command is written.
- **0.1.3** - Its page now says in one sentence what it does, what it can do, and what changed in each version.
- **0.1.2** - Says where it runs: desktop and iPhone.
- **0.1.0-0.1.1** - First versions: over 200 commands with what each draws, letters in order, braces and caret in place, growing bracket pairs; store page and icon.
