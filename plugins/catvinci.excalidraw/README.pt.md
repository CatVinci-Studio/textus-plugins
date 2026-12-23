# Excalidraw

Faça diagramas com cara de desenho à mão com o [Excalidraw](https://excalidraw.com) numa aba do Textus.

Abra um arquivo `.excalidraw` pela barra lateral, ou escolha **Novo desenho** no menu Plugins, e o desenho ocupa uma aba com as ferramentas do próprio Excalidraw: formas, setas, texto, imagens e a biblioteca. O que você desenha é salvo no arquivo enquanto você trabalha.

- Os desenhos feitos com o plugin Excalidraw do Obsidian (`.excalidraw.md`) também abrem e salvam. A nota mantém o front matter e as outras seções, o desenho continua compactado se já estava, e a lista de palavras do desenho é escrita de novo para que uma busca ainda as encontre. As imagens a que a nota faz link aparecem.
- A página segue o idioma do Textus e o modo claro ou escuro.
- Se o arquivo for alterado em outro lugar enquanto está aberto, a aba mostra o desenho novo; salvar nunca grava por cima dele.
- As fontes manuscritas do Excalidraw vêm com o plugin, menos a chinesa, então textos em chinês e japonês usam a fonte do sistema.

O plugin pede para ler e gravar arquivos: lê o desenho e as imagens a que ele faz link, e só grava o desenho que você edita.

## Alterações

- **0.2.1** - When Excalidraw's library fails to start on opening a drawing (seen on Windows, the tab left blank), it is loaded again once; if it still can't start, the tab says why and the plugin's log has the error. A drawing that failed to show is never saved over its file.
- **0.2.0** - A stroke made just before the tab closes is no longer lost. With Textus 1.4.11, Cmd + and Cmd - (Ctrl on Windows) and a pinch over the tab zoom the drawing.
- **0.1.3** - Its icon is Excalidraw's own logo.
- **0.1.2** - Its page is in every language Textus speaks.
- **0.1.1** - Its package lists the libraries it carries, with their licenses.
- **0.1.0** - first version: `.excalidraw` and Obsidian Excalidraw drawings edited in a tab with Excalidraw.
