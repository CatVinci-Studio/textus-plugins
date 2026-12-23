# Excalidraw

Draw hand-drawn style diagrams with [Excalidraw](https://excalidraw.com) in a Textus tab.

Open a `.excalidraw` file from the sidebar, or choose **New Drawing** in the Plugins menu, and the drawing fills a tab with Excalidraw's own tools: shapes, arrows, text, pictures and the library. What you draw is saved to the file as you go.

- Drawings made with Obsidian's Excalidraw plugin (`.excalidraw.md`) open and save too. The note keeps its front matter and other sections, its drawing stays compressed if it was, and its list of the drawing's words is written again so a search still finds them. Pictures the note links are shown.
- The page follows Textus's language and its light or dark mode.
- If the file is changed somewhere else while it is open, the tab shows the new drawing; a save never writes over it.
- Excalidraw's handwriting fonts come with the plugin, except its Chinese one, so Chinese and Japanese text uses your system's font.

The plugin asks to read and write files: it reads the drawing and the pictures it links, and writes only the drawing you edit.

## Changes

- **0.2.1** - When Excalidraw's library fails to start on opening a drawing (seen on Windows, the tab left blank), it is loaded again once; if it still can't start, the tab says why and the plugin's log has the error. A drawing that failed to show is never saved over its file.
- **0.2.0** - A stroke made just before the tab closes is no longer lost. With Textus 1.4.11, Cmd + and Cmd - (Ctrl on Windows) and a pinch over the tab zoom the drawing.
- **0.1.3** - Its icon is Excalidraw's own logo.
- **0.1.2** - Its page is in every language Textus speaks.
- **0.1.1** - Its package lists the libraries it carries, with their licenses.
- **0.1.0** - first version: `.excalidraw` and Obsidian Excalidraw drawings edited in a tab with Excalidraw.
