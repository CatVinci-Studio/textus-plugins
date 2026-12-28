# Wiki

Seiten in Seiten und Datenbanken Ihrer Notizen als Tabellen, Boards, Kalender, Galerien und Listen, alles in einfachen Markdown-Dateien.

Datenbanken werden im **Bases-Format von Obsidian** geschrieben (` ```base `-Blöcke und `.base`-Dateien), daher öffnet Obsidian dieselben Datenbanken.

## Seiten

- **Eine Seite mit Unterseiten ist ein Ordner**: `Plans/Plans.md` ist die Seite, und ihre Unterseiten liegen daneben in `Plans/` – wie die Ordnernotizen von Obsidian. Tippen Sie `/` und wählen Sie **Neue Unterseite …**, oder nutzen Sie **Plugins › Neue Unterseite …**. Die erste Unterseite verschiebt `Plans.md` für Sie in ihren Ordner, und Links darauf folgen.
- **Der Tab Seiten** in der Seitenleiste zeigt den Ordner als Seitenbaum. Klicken Sie mit der rechten Maustaste auf eine Seite, um eine Unterseite anzulegen, sie umzubenennen, ihr ein Symbol zu geben oder sie in den Papierkorb zu legen (mit den Seiten darunter, nach Rückfrage). Ziehen Sie eine Seite auf eine andere, um sie zu deren Unterseite zu machen. Links folgen jeder Verschiebung.
- **Seitensymbole**: **Seitensymbol festlegen …** (im Plugins-Menü oder per Rechtsklick auf ein Dokument im Tab Dateien) wählt ein Emoji, gespeichert als `icon` im Front Matter der Seite.
- **Seiten oder Dateien?** Der Tab Seiten zeigt Seiten und was unter ihnen liegt, wie Notion; der Tab Dateien zeigt jede Datei und jeden Ordner so, wie sie auf der Festplatte liegen. Nutzen Sie beide: Es sind dieselben Dateien.
- **Wo Sie sind**: In einer Unterseite zeigt die Statusleiste die Seiten darüber – `Life › 2026 Calendar › Week 1`.
- **Benennen Sie den Ordner einer Seite** im Tab Dateien um, wird die Seite mit umbenannt, damit sie eine Seite mit Unterseiten bleibt.
- **Älteres Format**: `Plans.md` mit seinen Unterseiten in einem Ordner `Plans/` daneben liest sich genauso. **Plugins › Seiten in Ordner einordnen…** verschiebt jede solche Seite auf einmal in ihren Ordner, nachdem es die Liste gezeigt hat.

## Datenbanken

Eine Datenbank ist ein `base`-Block in einer Seite oder eine `.base`-Datei, die in einem Tab geöffnet ist. Ihre Filter wählen Notizen: Jede Notiz ist eine Zeile, und die Eigenschaften in ihrem Front Matter sind die Spalten. Tippen Sie `/` und wählen Sie **Neue Datenbank …** (oder **Plugins › Neue Datenbank …**): Es legt einen Ordner für die Datenbank an, mit einer Seite, die den Block enthält.

````markdown
```base
filters:
  and:
    - file.inFolder(this.file.folder)
    - file.path != this.file.path
views:
  - type: kanban
    name: Board
    groupBy:
      property: status
    groupOrder: [To read, Reading, Read]
  - type: table
    name: Table
    limit: 25
```
````

- **Ansichten** sind Tabs oben im Block: Tabelle, Board, Kalender, Galerie (`cards` in Bases) und Liste. Ein Rechtsklick auf eine Ansicht öffnet ihr Menü: Layout, umbenennen, löschen. **+** fügt eine Ansicht hinzu. Der Kalender ist eine eigene Ansicht von Textus; Obsidian zeigt ihn als Ansicht, die es nicht kennt.
- **Jede Zeile ist eine Notiz.** Ein Klick bearbeitet eine Zelle; Ziehen, Umschalt+Klick oder Umschalt+Pfeiltasten wählen einen Block aus. Mit Esc bleibt die Zelle ausgewählt, die Eingabetaste oder Tippen ändert sie wieder. Die Eigenschaft wird ins Front Matter dieser Notiz geschrieben. Pfeiltasten und Tab bewegen, Entf leert; Kopieren und Einfügen gehen als tabulatorgetrennter Text, auch mit einer Tabellenkalkulation; ⌘Z / Strg+Z widerruft eine hier gemachte Änderung. **Neu** legt eine Notiz im Ordner der Datenbank an. Eine Zeile öffnet sich in einem Tab, wie eine Datei.
- **Spalten**: Klicken Sie auf den Kopf einer Spalte, um nach ihr zu sortieren, sie zu filtern, ihren Typ zu ändern, sie umzubenennen, sie auszublenden oder die Eigenschaft aus jeder Zeile zu löschen; **+** fügt eine Eigenschaft hinzu. Ziehen Sie einen Kopf, um die Spalte zu verschieben, und ziehen Sie ihren rechten Rand, um ihre Breite festzulegen (eine nie gezogene Spalte ist so breit wie ihr Inhalt, 100 bis 320 px; ein Doppelklick auf den Rand passt sie wieder an). Eine Spalte behält ihre Breite, wie breit die Datenbank auch ist. Reihenfolge und Breiten werden in der Datenbank gespeichert, Breiten als `columnSize` von Obsidian. Der Titel bleibt links, während die anderen Spalten seitwärts scrollen; im Menü einer Spalte hält **Bis zu dieser Spalte fixieren** auch die Spalten bis zu ihr links, und **Spalten lösen** fixiert keine (in der Ansicht als `frozenColumns` gespeichert, das Obsidian übergeht).
- **Board**: Ziehen Sie eine Karte in eine andere Liste, um ihren Wert zu ändern. Ziehen Sie eine Liste an ihrem Kopf, um die Listen in die gewünschte Reihenfolge zu bringen (`groupOrder`).
- **Kalender**: Zeilen stehen nach einer Datums-Eigenschaft; ein Klick auf einen Tag legt eine Zeile mit diesem Datum an.
- **Filter**, **Sortieren** und die Spaltenmenüs werden in der Ansicht so gespeichert, wie Bases sie schreibt: `status == "Read"`, `tags.contains("ml")`, `due.isEmpty()`. Filter, die Textus noch nicht lesen kann, bleiben, wie sie sind, und das steht unter der Leiste.
- **Größe in einem Dokument**: Eine Datenbank ist so breit wie der Text bei 100 % Zoom (bei voller Inhaltsbreite der Editor ohne seine Ränder; Zoomen ändert die Breite nicht) und wird in der Größe der Oberfläche gezeichnet, so dicht wie bei Notion - Zoom und Textgröße des Dokuments ändern sie nicht; sie scrollt seitwärts, wenn ihre Spalten breiter sind. Sie ist so hoch wie ihre Zeilen, bis zur Grenze von Textus für einen Block (70 % des Fensters, höchstens 1200 px), und scrollt dann innen. Die Leiste und der Kopf einer Tabelle bleiben dabei sichtbar, während die Zeilen darunter scrollen.
- **Lange Datenbanken** zeigen in einem Dokument alle Zeilen, außer die Ansicht hat eine Grenze: Rechtsklick auf ihren Tab, **Höchstens zeigen** (wie bei Obsidian als `limit` der Ansicht gespeichert); den Rest zeigt dann eine Schaltfläche. Zeilen werden beim Scrollen gezeichnet, auch Tausende bleiben so flüssig. Der Tabellenkopf bleibt sichtbar. Der Pfeil links an einem Block, beim Darüberfahren, klappt ihn auf eine Zeile zusammen; das Zuklappen und die Ansicht, bei der Sie ihn lassen, werden nur auf diesem Gerät gespeichert.
- **Formeln** (`formulas:` in der Datenbank) werden für jede Zeile berechnet und können Spalten, Filter und Sortierungen sein: `(price / pages).toFixed(2)`. Zusammenfassungen werden noch nicht gezeigt.
- **Eigenschaftstypen** sind die von Obsidian, aus `.obsidian/types.json`, wenn der Ordner ein Vault ist.
- **In einer eingebetteten Notiz** (`![[page]]`) ist eine Datenbank eine Zeile; ein Klick zeichnet sie.
- **Aus Dataview**: Setzen Sie den Cursor in einen ` ```dataview `-Block und führen Sie **Plugins › Dataview-Abfrage in Base umwandeln** aus. `TABLE` und `LIST` mit `FROM`, `WHERE`, `SORT` und `LIMIT` werden an der Stelle des Blocks zur gleichen Datenbank; `TASK`, `GROUP BY`, `FLATTEN` und `dataviewjs` werden mit Begründung abgelehnt, und nichts ändert sich.

Notion-Exporte kommen über das Plugin **Notion-Import** herein, das Seiten und Datenbanken schreibt, die dieses Plugin zeigt.

## Berechtigungen

- **Dateien im geöffneten Ordner lesen und schreiben**: um Notizen und ihre Eigenschaften zu lesen, Seiten und Datenbanken anzulegen, Zelländerungen ins Front Matter zu schreiben und Seiten samt ihren Links zu verschieben oder umzubenennen.
- **Dokument lesen und bearbeiten**: um eine neue Datenbank oder Unterseite und ihren Link einzufügen und einen Dataview-Block in eine Datenbank umzuwandeln.
- **Werkzeuge für Textus AI**: damit Textus AI Datenbanken und Seiten anlegen, Zeilen lesen und hinzufügen kann.

## Änderungen

- **0.14.0** - A click on a table's cell edits it; it took a double click before. A select's or tags' options open on a click too. Drag across cells or Shift-click to select a block, and press Esc to leave the edit with the cell selected.
- **0.13.1** - Scrolling a long table to its top or end no longer pulls the document along with it. Swipe again from there to scroll the document.
- **0.13.0** - A table's column is as wide as what it holds, from 100 to 320 px, instead of 200 px each and 280 for the title; it stays so as values change. A column dragged keeps its width and moves no other's; double-click its edge to fit it again. When the columns are narrower than the block, the table's head and lines go on to its right edge.
- **0.12.0** - A table's cells work as Notion's: a click selects a cell; a double click, Enter or typing edits it; the arrows and Tab move, and Shift with an arrow or a click selects a block; Delete clears, copy and paste go as tab-separated text, and ⌘Z / Ctrl+Z and Shift+⌘Z undo and redo what was changed here - a cell changed elsewhere since is left as it is. A long value is edited in a field over its cell that grows to show all of it, from its start. A date's month is no longer cut off at the table's foot: with no room below, it opens above the cell. One ring marks the selected cell, not two. In a narrow block the filters and sorts fold into one button (Filter · 2 / Sort · 1) instead of a second line, and the right edge fades only where a column is cut off, and a shorter way. A base in a document is drawn at the interface's size, as wide as the text at 100% zoom, as dense as Notion's: 14 px text, 33 px rows, columns 200 px and the title's 280. Moving the selection and scrolling lay nothing out, a saved value or a renamed title redraws only its own cells, a click never scrolls the table under the pointer, and the filter's and folded rules' bubbles no longer make the block taller. The editor opens on the cell's text exactly where it was. Needs Textus 1.5.1; an older Textus keeps 0.11.0. A value changed in a table sorted or filtered by it leaves the table where it was scrolled and the row where it was until the view's rules change (WebKit took a table drawn again back to its start). Freeze up to a column from its menu, or unfreeze; a cell reached by the keys comes out from under the frozen columns and the head. A row made in a view stays where it was made, after the last row shown, though the view's sort, filter or number of rows would hide it, until those change, all rows are shown or the page is opened again; New is above Show more. In a document a base shows every row, no longer its first 10; a view's menu has **Show at Most** to set its `limit`.
- **0.11.0** - A table scrolls sideways in a frame of its own, under a bar that stays where it is: the bar's buttons and Textus's source button stay whole and in place, and the page round it no longer scrolls sideways. The width a table asks for is its columns', the same at every zoom and window width, so a pinch or a zoom step lays the block out once, where it lands, instead of shifting it as it goes. A block taller than Textus allows keeps its bar and the table's head in sight while the rows scroll under them. Tooltips and the filter's menu close when the page scrolls or zooms. Needs Textus 1.4.11 for the height limit.
- **0.10.0** - A table in a document is as wide as its columns, never narrower than its whole bar (page count included), so the bar's buttons and Textus's source button end at the table's right edge instead of far off at the text's. Scrolled sideways, only the cells move: the bar, the view tabs and the New and Show more buttons below stay put, and the page titles stay at the left with an edge beside them (not on a phone-narrow block). In a .base tab the bar and the table's head stay in sight as the rows scroll by. A database opens with the rows it last showed while its notes are read again, which on a network drive takes a while. Needs Textus 1.4.11 for the width.
- **0.9.0** - A table's cell is the field when you edit it: a square ring on the cell, the text where it was, no tooltip over it; Enter keeps, Esc drops, and Tab or Shift+Tab keep and go to the next or the previous cell. A date's month opens below its cell instead of over it. In a document a table, board, gallery or list shows its first 10 rows (or the view's limit) and a Show N more button; a .base file's tab still shows rows as you scroll. With Textus 1.4.11 a wide table grows to the page's right edge before it scrolls sideways, and a cell being typed in is kept when its block closes. A column moves by the grip on its head, not by the head itself.
- **0.8.3** - The bar stays on one line when there is room: in a zoomed block on a Mac it folded the view tabs into one button and put the sorts on a line of their own, and measured itself many times on every click. A table or list taller than Textus lets a block be ends between two rows instead of through one; other views fade at the foot while more is below. A column keeps its width however wide the block is, instead of stretching to fill it. By touch, a board card or lane lifts after a short hold, so a swipe scrolls instead of dragging. Its page is in every language Textus speaks. Its tools for Textus AI are described in every language, and in Chinese a database is 数据库 while 知识库 is the plugin's name.
- **0.8.2** - The `file.folder`, `file.path` and `file.mtime` columns show each page's folder, path and when it was last changed (they were empty).
- **0.8.1** - Rows and cards make way at the pace of the rest of Textus.
- **0.8.0** - Other plugins can add views beside the table, board, calendar, gallery and list - the Timeline plugin's timeline, for one - in the view menus. Needs Textus 1.4.6 for those.
- **0.7.16** - Sorts names with Textus's own order instead of a copy of it, so the package is smaller. A board's lists move as Textus's own tabs do, and a column's width can also be set with the arrow keys.
- **0.7.15** - The filter field and empty message follow Textus's language when you switch it. Needs Textus 1.4.3.
- **0.7.14** - A column's grip is placed by Textus's shared rule, the same one as the document's tables. The calendar view and cell editing use Textus's shared page tools. Needs Textus 1.4.3.
- **0.7.13** - A column is pulled by the same grip as the document's tables, and lifts and slides the same way. Needs Textus 1.4.3.
- **0.7.12** - A view tab whose name would be cut short ("Calenda") makes the bar give way a step instead. Menu words match the app's table menu (Title Case; German, Spanish and Portuguese row words).
- **0.7.11** - A filter's verb (is, is not, is empty) is picked from Textus's own menu instead of the system's dropdown, and its option boxes are Textus's own checkboxes.
- **0.7.10** - Renaming a row in a table renames it as the Pages tree does: a page with sub-pages keeps them and stays in its database, and only the page's own title heading changes. An open `.base` file shows changes saved in Textus or written by a plugin, and never writes an older copy over a newer file: a change made meanwhile is refused with a note to make it again. Renaming a property to a name some notes already have asks first and keeps their value.
- **0.7.9** - Tables are denser: every column has one width (the title's wider) and the table scrolls sideways when they don't fit, each row is one line with longer values cut short and shown whole on hover, and rows sit closer. Tags and links no longer run over the next column. A base on screen draws again only when its rows change, not at every save in the folder. A base's bar no longer jumps back and forth between one line and two.
- **0.7.8** - Setting a column's type (number, date, checkbox, list) works again in every folder: the type is kept in the base, and Obsidian's own types are still read. A base in a document draws at the interface's text size, so a wider column shows more of it rather than larger text; Cut, Copy and Paste in a cell's right-click menu work with Textus 1.4.1.
- **0.7.7** - Every button and menu now shows its words in your language, including Japanese, Korean, German, Spanish, French, Portuguese and Russian; a board lane's tooltip no longer shows a raw name. A table now fits its page and wraps long names before it scrolls sideways; a page's icon shows in place of the file icon in the Pages tree. Needs Textus 1.4.0.
- **0.7.6** - In a narrow block the bar keeps to one line: the count goes first, then New's word, then the view tabs fold into a menu; sorts and filters ride in the bar while there's room. A filter on a select, tags or a checkbox is ticked in a list, as in Notion, with Clear selection. A dragged view tab stays where it's let go, and a view wider than the block fades at its edges. With Textus 1.3.13 the block can be shown wide, across the pane, and drawn smaller, from its right-click menu. Shorter help and empty-state text.
- **0.7.5** - A long title or text wraps within a column of a set width instead of stretching the table; a row's right-click menu is laid out as a Markdown table's (insert a row below or a column to the right, then Row and Column); the date month opens and sits under its field in every window, zoomed too; a new row is drafted in the table's own cells; a field's right-click menu is Textus's own; a view's tab can be dragged on a Mac too; needs Textus 1.3.12. Its name is Notion's word for a wiki in each language (Wiki in English); a database is a base, as Obsidian calls it (New Base…).
- **0.7.4** - a table's head stays in view while its rows scroll; more rows load as you scroll down, no Show more; a view's menu is on right-click only; columns start at widths in proportion to the block; the view you leave a block in is kept on this device, not in the note; a block folds with Textus's own caret on its left, no fold arrow of its own; a column is dragged by its head as the sidebar's tabs are, the others sliding aside; a rating column shows the same way all down; a filter added twice is kept once, and one that contradicts another (status is Done, then status is Doing) takes its place; its board, fields and stars are Textus's own controls; a row's right-click menu opens it or moves it to the Trash; view tabs are dragged into a new order; a date is typed or picked from a small month under its field; a new sub-page's link in a page just moved into its folder points from where the page is now; needs Textus 1.3.12
- **0.7.3** - Shares Two-way Links' fix for working out how a note links.
- **0.7.2** - a dragged column stays under the pointer in a zoomed document, and dragging selects no text; a date is edited as it is shown, 2026-11-08, not in the system's order; new pages and databases are linked with standard links, [Week 1](Week%201.md), unless the folder or the page already uses [[wiki links]]
- **0.7.1** - new databases and sub-pages are linked the way the folder writes links; needs Textus 1.3.10
- **0.7.0** - drag column heads to reorder and their edges to resize (`columnSize`); a view's menu on right-click; rows open in a tab; option colors from their words; **Convert Dataview query to base**
- **0.6.0** - databases are Obsidian bases (` ```base ` blocks and `.base` files) with views, filters, sorts, `groupOrder`, `limit`, formulas, folding and **Show more**; the Pages tab can rename, delete to the Trash and drag; page folders follow renames
- **0.5.0** - renamed Workspace: Pages and Notion Import merged in; a page with sub-pages becomes a folder, and **Organize Pages into Folders…** moves older pages
- **0.4.3** - card tags and long values wrap on boards and galleries
- **0.4.1-0.4.2** - Notion dates and relations read better; then the Notion import moves to the Notion Import plugin
- **0.4.0** - tools for Textus AI to read a database's rows and add rows
- **0.3.0** - Textus's own menus for properties, filters and options, and no frame around the block
- **0.2.0** - Notion-style filters and sorts, select options, property types, and columns and pages made in the table
- **0.1.0-0.1.1** - first versions: a folder's documents as a table, board, calendar or gallery, edited in place; a Notion CSV import; a tool for Textus AI to make a database

<!-- ai-tools -->
## Werkzeuge für Textus AI

Ist das Plugin installiert, kann Textus AI sie im Gespräch nutzen:

- `create_database`: Legt eine Datenbank im Bases-Format von Obsidian an: einen Ordner mit Notizen, deren Front Matter ihre Eigenschaften hält, und darin eine Seite mit einem ```base-Block, der sie als Tabelle, Board, Kalender, Galerie oder Liste zeigt. Gibt einen Link auf diese Seite zurück, der dorthin kommt, wo der Nutzer ihn haben will.
- `query_rows`: Liest die Zeilen einer Datenbank - die Notizen, die ihre Base wählt, standardmäßig die in ihrem Ordner -, jede mit Name, Pfad und Eigenschaften, gefiltert und sortiert.
- `add_row`: Fügt einer Datenbank eine Zeile hinzu: ein Dokument in ihrem Ordner, nach der Zeile benannt, mit ihren Eigenschaften im Front Matter. Jeder Block, der den Ordner zeigt, zeigt sie. Nur für den Ordner einer Datenbank (create_database, query_rows); eine einfache Aufgabe ist add_task.
- `create_page`: Legt eine Seite an: ein Dokument mit dem Titel oben im geöffneten Ordner oder eine Unterseite im Ordner neben ihrer übergeordneten Seite, mit Symbol, falls angegeben. Gibt ihren Pfad und den [[Link]] für die übergeordnete Seite zurück.
<!-- /ai-tools -->
