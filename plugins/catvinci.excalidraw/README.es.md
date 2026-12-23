# Excalidraw

Dibuja diagramas a mano alzada con [Excalidraw](https://excalidraw.com) en una pestaña de Textus.

Abre un archivo `.excalidraw` desde la barra lateral, o elige **Nuevo dibujo** en el menú Complementos, y el dibujo ocupa una pestaña con las herramientas propias de Excalidraw: formas, flechas, texto, imágenes y la biblioteca. Lo que dibujas se guarda en el archivo sobre la marcha.

- Los dibujos hechos con el plugin Excalidraw de Obsidian (`.excalidraw.md`) también se abren y se guardan. La nota conserva su front matter y sus otras secciones, su dibujo sigue comprimido si lo estaba, y su lista de palabras del dibujo se vuelve a escribir para que una búsqueda las siga encontrando. Se muestran las imágenes que enlaza la nota.
- La página sigue el idioma de Textus y su modo claro u oscuro.
- Si el archivo cambia en otro sitio mientras está abierto, la pestaña muestra el dibujo nuevo; al guardar nunca se escribe encima.
- Las fuentes manuscritas de Excalidraw vienen con el plugin, salvo la china, así que el texto en chino y japonés usa la fuente de tu sistema.

El plugin pide leer y escribir archivos: lee el dibujo y las imágenes que enlaza, y solo escribe el dibujo que editas.

## Cambios

- **0.2.1** - When Excalidraw's library fails to start on opening a drawing (seen on Windows, the tab left blank), it is loaded again once; if it still can't start, the tab says why and the plugin's log has the error. A drawing that failed to show is never saved over its file.
- **0.2.0** - A stroke made just before the tab closes is no longer lost. With Textus 1.4.11, Cmd + and Cmd - (Ctrl on Windows) and a pinch over the tab zoom the drawing.
- **0.1.3** - Its icon is Excalidraw's own logo.
- **0.1.2** - Its page is in every language Textus speaks.
- **0.1.1** - Its package lists the libraries it carries, with their licenses.
- **0.1.0** - first version: `.excalidraw` and Obsidian Excalidraw drawings edited in a tab with Excalidraw.
