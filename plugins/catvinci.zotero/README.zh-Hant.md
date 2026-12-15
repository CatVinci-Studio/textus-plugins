# Zotero

寫作時直接從 Zotero 文獻庫插入引用。

## 準備

同一台電腦上要開著 Zotero 7 或更新版本（Zotero 10 也可以），並在 Zotero 的 **設定 › 進階** 中開啟「允許此電腦上的其他應用程式與 Zotero 通訊」。外掛只和你電腦上的 Zotero 通訊，資料不會離開這台電腦。

## 插入引用

- 按 **Ctrl+Alt+R**（Mac 上是 **⌘⌥R**），或在右鍵選單中選 **從 Zotero 插入引用…**，或選 **外掛 › 從 Zotero 插入引用…**。最近引用過的文獻排在前面，接著可以搜尋整個文獻庫。
- 如果選取了文字，就用這些文字搜尋。
- 選一筆文獻，引用就會插入到游標處。
- 把滑鼠停在引用上，或停在指向 Zotero 項目的連結上，會顯示作者、年份、出處和摘要開頭。
- **外掛 › 插入參考文獻列表** 會在文末加上 **參考文獻** 一節，列出文件引用的所有文獻，依第一作者和年份排序。再執行一次會取代原本的列表，不會重複加入。

## 引用的寫法

在外掛設定的 **引用的寫法** 中選擇：

- **Pandoc 鍵：[@key]**（預設）。在 **設定 › 編輯器與外觀 › 匯出** 裡選好參考文獻檔案（.bib）後，用 Pandoc 匯出時會變成格式化的參考文獻。
- **作者和年份：(作者, 2024)**。
- **Obsidian 筆記連結：[[@key]]**，連到這筆文獻的文獻筆記。筆記還不存在時，外掛會詢問要不要建立。
- **能開啟 Zotero 的連結**。

引用鍵取自項目的 Citation Key 欄位（或 Extra 裡的 `Citation Key:` 一行，Better BibTeX 就是這樣寫的）。

## 文獻筆記

- **外掛 › 從 Zotero 新增文獻筆記…** 會建立 `@citekey.md`（已經有了就直接開啟），寫入項目的標題、作者、年份、摘要、DOI 或網址，以及它在 Zotero 裡的醒目標示和筆記。
- 筆記預設建在開啟的資料夾下的 **References** 中，可以在 **文獻筆記資料夾** 修改。
- **文獻筆記範本** 可以指向資料夾裡的一個 Markdown 檔案，例如 `Templates/Literature.md`，裡面可以用 `{{title}}`、`{{authors}}`、`{{year}}`、`{{abstract}}`、`{{citekey}}`、`{{DOI}}`、`{{URL}}`、`{{highlights}}`、`{{notes}}` 和 `{{date:YYYY-MM-DD}}`。留空時，會建立一篇帶 front matter 的一般筆記。
- 在 Obsidian 儲存庫裡，會沿用 Zotero Integration 或 Citations 外掛設定的資料夾和範本。用其他範本語言寫的範本，會改用一般筆記。

## 權限

- **網路，僅限 localhost:23119**：連線到這台電腦上 Zotero 的本機介面。
- **讀取和編輯文件**：插入引用和參考文獻列表，用選取的文字搜尋。
- **讀寫開啟資料夾中的檔案**：讀取範本和儲存庫裡的 Zotero 外掛設定，建立文獻筆記。
- **Textus AI 工具**：讓 Textus AI 能搜尋你的文獻庫。

## 更新紀錄

- **0.4.7** - Its icon is Zotero's own logo.
- **0.4.6** - A simpler icon, drawn in the text colour.
- **0.4.5** - Its page no longer says which devices it runs on: the store shows that.
- **0.4.4** - Sorts names with Textus's own order instead of a copy of it, so the package is smaller. Needs Textus 1.4.3.
- **0.4.3** - A citation now replaces the selected words; the References list no longer says Zotero is unreachable when it answers, and hover previews show up more reliably.
- **0.4.2** - Shorter help and empty-state text.
- **0.4.1** - Its code is split into smaller files by what each part does; nothing changes in use.
- **0.4.0** - literature note templates are filled by Textus's own template engine; needs Textus 1.3.10
- **0.3.0** - literature notes from Zotero, with a template and an Obsidian vault's settings; citations as `[[@citekey]]`
- **0.2.1** - the shortcut moves from Ctrl+Alt+C to Ctrl+Alt+R
- **0.2.0** - a tool for Textus AI, `search_library`
- **0.1.3** - listed for the desktop only
- **0.1.2** - works with Zotero 10's local API; the references list is replaced when made again, and code is never read for citations
- **0.1.0-0.1.1** - first versions: citing with recent works first, hover cards for citations, the references list, four citation styles

<!-- ai-tools -->
## Textus AI 工具

裝上這個外掛後，Textus AI 在對話中可以使用：

- `search_library`：搜尋這台電腦上使用者的 Zotero 文獻庫（需要 Zotero 7 或更新版本正在執行）：給出每個項目的 key、標題、作者、年份、類型、出處、引用鍵，以及依使用者所選格式要插入的引文。連不上 Zotero 時會失敗並說明該怎麼做。
<!-- /ai-tools -->
