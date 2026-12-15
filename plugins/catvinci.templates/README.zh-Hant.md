# 範本

用你自己的範本新增文件、插入片段，日期、時間和標題會自動填好。

範本就是開啟的資料夾裡 **Templates** 資料夾中的 Markdown 檔案（在 Obsidian 儲存庫裡，是它的範本設定所指定的資料夾），所以會跟著你的筆記走。還沒有任何範本時，會先建立一個 **會議記錄** 範本。

- **外掛程式 › 從範本新增…** 用某個範本在開啟的資料夾最上層新增一份文件。它會詢問文件名稱，已經有同名文件時不會新增。
- **外掛程式 › 插入範本…**，或斜線選單裡的 **插入範本…**，把範本插入游標處。
- **外掛程式 › 存為範本…** 把目前的文件存成範本。名稱已被使用時會加上編號，不會覆寫任何檔案。

## 會填入什麼

- 使用範本時會填入 `{{date}}`、`{{time}}` 和 `{{title}}`；`{{date:YYYY-MM-DD}}`、`{{time:HH:mm}}` 可以指定格式，和 Obsidian 一樣。
- 在 Obsidian 儲存庫裡，`{{date}}` 和 `{{time}}` 採用儲存庫範本設定中的日期、時間格式。
- Templater 的常用標籤也會填入：`<% tp.date.now("YYYY-MM-DD") %>`（可加上天數偏移，例如 `-1`，或 `"P1W"`）、`tp.date.today`、`tomorrow` 和 `yesterday`、`<% tp.file.title %>`、`tp.file.creation_date()` 和 `tp.file.folder()`；`<% tp.file.cursor() %>` 會把游標放在那裡。
- 指令碼和其他標籤一律不執行：保留原樣，並以一則通知列出。

需要 Textus 1.4.3 以上版本。外掛需要讀寫開啟的資料夾裡的檔案，用來存放範本和新文件；讀取和編輯目前的文件，用來插入範本或存為範本；並為 Textus AI 提供下方兩項工具。

## 更新紀錄

- **0.5.7** - A new icon, in the same look as the other official plugins.
- **0.5.6** - Its page no longer says which devices it runs on: the store shows that. It names the Textus it needs, 1.4.3.
- **0.5.5** - Sorts names with Textus's own order instead of a copy of it, so the package is smaller. Needs Textus 1.4.3.
- **0.5.4** - A taken name gets the next free one as the file is written, never a clash (Textus 1.4.3).
- **0.5.3** - The store description now opens with what the plugin does.
- **0.5.2** - Templates in a hidden or lowercase templates folder, and in its subfolders, now show up. After Insert, the caret lands right after the template.
- **0.5.1** - **New from Template…** from a file's or folder's right-click menu makes the document in that folder.
- **0.5.0** - Templates are filled in by Textus itself, the same way as daily notes; needs Textus 1.3.10.
- **0.4.1** - Templates are listed in natural order: 2 before 10.
- **0.4.0** - Templater's common `tp.date` and `tp.file` tags, and an Obsidian vault's Templates date and time formats; tags that aren't run are named in a notice.
- **0.3.0** - Templates are Markdown files in the Templates folder (a vault's own templates folder in Obsidian), moved there once from where older versions kept them; `{{date:FORMAT}}` and `{{time:FORMAT}}`.
- **0.2.0** - Textus AI can list your templates and make a document from one.
- **0.1.3** - Says where it runs: desktop and iPhone.
- **0.1.2** - New from Template refuses a name that is already taken.
- **0.1.0-0.1.1** - First versions: new documents, inserted snippets and saved templates, with `{{date}}`, `{{time}}` and `{{title}}`; store page and icon.

<!-- ai-tools -->
## Textus AI 工具

裝上這個外掛後，Textus AI 在對話中可以使用：

- `list_templates`：列出使用者的文件範本，每個附名稱和 Markdown 內容；使用時其中的 {{date}}、{{time}}、{{title}} 以及 Templater 的 tp.date、tp.file 標籤會被填入。
- `create_from_template`：用使用者的某個範本在開啟的資料夾中新建一份文件，並填入 {{date}}、{{time}}、{{title}} 以及 Templater 的 tp.date、tp.file 標籤。回傳它的路徑；notRun 列出保持原樣的標籤。
<!-- /ai-tools -->
