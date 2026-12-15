# Emacs

Позволяет перемещаться, ставить метку, вырезать (kill) и вставлять (yank) в редакторе клавишами Emacs.

Клавиши работают сразу после установки. **Плагины › Включить или выключить клавиши Emacs** переключает их, как и щелчок по **Emacs** в строке состояния. Там же видно **Метка**, пока метка поставлена, и **C-x-**, пока C-x ждёт второй клавиши. Плагин забирает только перечисленные ниже клавиши; набор текста остаётся за редактором. В документе Markdown «строка» — это абзац, заголовок, пункт списка или строка блока кода.

- **Перемещение**: **C-f C-b C-n C-p**, **C-a C-e**, **M-f M-b**, **M-< M->**, **M-{ M-}** по абзацам, **C-v M-v** на двадцать строк.
- **Метка и область**: **C-SPC** ставит метку, и дальнейшие перемещения (стрелки тоже) расширяют область; **C-g** снимает её; **C-x h** выделяет весь документ.
- **Kill ring**: **C-k** вырезает до конца строки (в конце строки соединяет её со следующей), **C-w** вырезает область, **M-w** копирует её, **M-d** и **M-DEL** вырезают слово вперёд или назад. Вырезания подряд склеиваются в одно. **C-y** вставляет последнее вырезанное, а **M-y** сразу после заменяет его более ранним. **C-d** удаляет один символ, не трогая kill ring.
- **Регистр**: **M-u**, **M-l** и **M-c** делают следующее слово прописным, строчным или с заглавной буквы.
- **Отмена и сохранение**: **C-/**, **C-_** или **C-x u** отменяют; **C-x C-s** сохраняет.

На Mac сочетания Textus висят на ⌘, поэтому все клавиши Ctrl принадлежат Emacs. В Windows и Linux клавиши Ctrl принадлежат Textus и системе (копировать, вставить, вырезать, выделить всё, жирный, поиск), поэтому Emacs достаются только клавиши M-, C-SPC и C-g, пока вы не включите **Забрать клавиши Ctrl, которые использует приложение** в настройках плагина.

На планшете работает с подключённой клавиатурой. Плагин просит одно разрешение — клавиши редактора, чтобы забирать эти клавиши в редакторе.

## Изменения

- **0.1.8** - Its icon is GNU Emacs's own logo.
- **0.1.7** - Its page says that on a tablet it needs a keyboard, instead of which devices it runs on. It hears keys by the API's current name, and the old one on an older Textus.
- **0.1.6** - C-x C-s and C-x C-g work again on Windows and Linux. The status bar shows Emacs only while it really has the keys.
- **0.1.5** - Shorter help and empty-state text.
- **0.1.4** - Its page now says in one sentence what it does, what it can do, and what changed in each version.
- **0.1.3** - Says where it runs: desktop and iPhone.
- **0.1.2** - C-x no longer sticks; C-d and C-y leave the clipboard and the region alone.
- **0.1.0-0.1.1** - First versions: moves, the mark and region, a kill ring with C-y and M-y, M-u M-l M-c, undo and C-x keys; store page and icon.
