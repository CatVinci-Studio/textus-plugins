# Excalidraw

Рисуйте схемы в стиле «от руки» с [Excalidraw](https://excalidraw.com) во вкладке Textus.

Откройте файл `.excalidraw` на боковой панели или выберите **Новый рисунок** в меню «Плагины» — рисунок займёт вкладку вместе с инструментами самого Excalidraw: фигурами, стрелками, текстом, картинками и библиотекой. Нарисованное сохраняется в файл по ходу работы.

- Рисунки из плагина Excalidraw для Obsidian (`.excalidraw.md`) тоже открываются и сохраняются. Заметка сохраняет front matter и другие разделы, рисунок остаётся сжатым, если был сжат, а список слов рисунка записывается заново, чтобы поиск по-прежнему их находил. Картинки, на которые ссылается заметка, показываются.
- Страница следует языку Textus и его светлому или тёмному режиму.
- Если файл изменили где-то ещё, пока он открыт, вкладка покажет новый рисунок; сохранение никогда его не перезапишет.
- Рукописные шрифты Excalidraw входят в плагин, кроме китайского, поэтому китайский и японский текст показывается системным шрифтом.

Плагин просит чтение и запись файлов: он читает рисунок и картинки, на которые тот ссылается, а записывает только рисунок, который вы правите.

## Изменения

- **0.2.1** - When Excalidraw's library fails to start on opening a drawing (seen on Windows, the tab left blank), it is loaded again once; if it still can't start, the tab says why and the plugin's log has the error. A drawing that failed to show is never saved over its file.
- **0.2.0** - A stroke made just before the tab closes is no longer lost. With Textus 1.4.11, Cmd + and Cmd - (Ctrl on Windows) and a pinch over the tab zoom the drawing.
- **0.1.3** - Its icon is Excalidraw's own logo.
- **0.1.2** - Its page is in every language Textus speaks.
- **0.1.1** - Its package lists the libraries it carries, with their licenses.
- **0.1.0** - first version: `.excalidraw` and Obsidian Excalidraw drawings edited in a tab with Excalidraw.
