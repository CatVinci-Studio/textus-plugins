# Excalidraw

Textus 탭에서 [Excalidraw](https://excalidraw.com)로 손그림 느낌의 다이어그램을 그립니다.

사이드바에서 `.excalidraw` 파일을 열거나 플러그인 메뉴에서 **새 그림**을 고르면, Excalidraw의 도구(도형, 화살표, 텍스트, 그림, 라이브러리)와 함께 그림이 탭 가득 열립니다. 그리는 내용은 그때그때 파일에 저장됩니다.

- Obsidian의 Excalidraw 플러그인으로 만든 그림(`.excalidraw.md`)도 열고 저장할 수 있습니다. 노트의 front matter와 다른 절은 그대로 남고, 압축되어 있던 그림은 압축된 채로 남으며, 그림 속 낱말 목록을 다시 써 두어 검색에서 계속 찾을 수 있습니다. 노트가 링크한 그림도 보여 줍니다.
- 화면은 Textus의 언어와 밝은 모드·어두운 모드를 따릅니다.
- 열어 둔 동안 다른 곳에서 파일이 바뀌면 탭에 새 그림이 보입니다. 저장할 때 그 내용을 덮어쓰지 않습니다.
- Excalidraw의 손글씨 글꼴은 플러그인에 들어 있지만 중국어 글꼴은 빠져 있어, 중국어와 일본어는 시스템 글꼴로 보입니다.

이 플러그인은 파일 읽기와 쓰기 권한을 요청합니다. 그림과 그림이 링크한 이미지를 읽고, 편집하는 그림만 씁니다.

## 변경 내역

- **0.2.1** - When Excalidraw's library fails to start on opening a drawing (seen on Windows, the tab left blank), it is loaded again once; if it still can't start, the tab says why and the plugin's log has the error. A drawing that failed to show is never saved over its file.
- **0.2.0** - A stroke made just before the tab closes is no longer lost. With Textus 1.4.11, Cmd + and Cmd - (Ctrl on Windows) and a pinch over the tab zoom the drawing.
- **0.1.3** - Its icon is Excalidraw's own logo.
- **0.1.2** - Its page is in every language Textus speaks.
- **0.1.1** - Its package lists the libraries it carries, with their licenses.
- **0.1.0** - first version: `.excalidraw` and Obsidian Excalidraw drawings edited in a tab with Excalidraw.
