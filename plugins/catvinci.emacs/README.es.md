# Emacs

Te deja moverte, marcar, cortar (kill) y pegar (yank) en el editor con las teclas de Emacs.

Las teclas funcionan en cuanto instalas el complemento. **Complementos › Activar o desactivar las teclas de Emacs** las enciende y apaga, igual que un clic en **Emacs** en la barra de estado, que además muestra **Marca** mientras hay una marca puesta y **C-x-** mientras C-x espera su segunda tecla. Solo toma las teclas de abajo; escribir sigue siendo cosa del editor. En un documento Markdown, una «línea» es un párrafo, un encabezado, un elemento de lista o una línea de un bloque de código.

- **Moverse**: **C-f C-b C-n C-p**, **C-a C-e**, **M-f M-b**, **M-< M->**, **M-{ M-}** por párrafos, **C-v M-v** de veinte en veinte líneas.
- **Marca y región**: **C-SPC** pone la marca y los movimientos siguientes (también las flechas) amplían la región; **C-g** la quita; **C-x h** selecciona todo el documento.
- **Kill ring**: **C-k** corta hasta el final de la línea (al final, la une con la siguiente), **C-w** corta la región, **M-w** la copia, **M-d** y **M-DEL** cortan una palabra hacia delante o hacia atrás. Los cortes seguidos se juntan en uno. **C-y** pega el corte más reciente y **M-y** justo después lo cambia por otros más antiguos. **C-d** borra un carácter sin tocar el kill ring.
- **Mayúsculas**: **M-u**, **M-l** y **M-c** ponen la palabra siguiente en mayúsculas, en minúsculas o con inicial mayúscula.
- **Deshacer y guardar**: **C-/**, **C-_** o **C-x u** deshacen; **C-x C-s** guarda.

En Mac, los atajos de Textus van con ⌘, así que todas las teclas Ctrl son de Emacs. En Windows y Linux, las teclas Ctrl son de Textus y del sistema (copiar, pegar, cortar, seleccionar todo, negrita, buscar), así que solo las teclas M-, C-SPC y C-g son de Emacs hasta que actives **Usar también las teclas Ctrl de la app** en los ajustes del complemento.

En una tableta funciona con un teclado conectado. Pide un solo permiso, teclas del editor, para tomar estas teclas en el editor.

## Cambios

- **0.1.8** - Its icon is GNU Emacs's own logo.
- **0.1.7** - Its page says that on a tablet it needs a keyboard, instead of which devices it runs on. It hears keys by the API's current name, and the old one on an older Textus.
- **0.1.6** - C-x C-s and C-x C-g work again on Windows and Linux. The status bar shows Emacs only while it really has the keys.
- **0.1.5** - Shorter help and empty-state text.
- **0.1.4** - Its page now says in one sentence what it does, what it can do, and what changed in each version.
- **0.1.3** - Says where it runs: desktop and iPhone.
- **0.1.2** - C-x no longer sticks; C-d and C-y leave the clipboard and the region alone.
- **0.1.0-0.1.1** - First versions: moves, the mark and region, a kill ring with C-y and M-y, M-u M-l M-c, undo and C-x keys; store page and icon.
