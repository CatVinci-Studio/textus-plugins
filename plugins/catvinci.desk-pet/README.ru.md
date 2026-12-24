# Настольный питомец

Чиби-спутница, которая составляет вам компанию, пока вы пишете, и откликается на то, что вы делаете.

Включайте и выключайте её через **Плагины › Показать или скрыть питомца** или из палитры команд. Когда плагин включается впервые, она появляется сама.

- **Кто:** Мою, собственная девочка-кошка Textus. Пока Textus AI работает и его панель открыта, в гости приходит LLM-тян модели, которой он пользуется: Claude-тян, GPT-тян, Gemini-тян, DeepSeek-тян, Kimi-тян, Qwen-тян, Doubao-тян, GLM-тян, MiniMax-тян, Grok-тян или ERNIE-тян. Гостья остаётся ещё примерно полторы минуты после того, как Textus AI закончит, и уходит домой, когда панель ИИ закрывается. Чтобы рядом всегда была одна и та же, выберите её в настройках плагина или через **Сменить персонажа…** в её меню по правому щелчку.
- **Где:** сначала внутри окна Textus. Перетащите её куда угодно; щёлкните правой кнопкой, чтобы сменить персонажа, перенести её на рабочий стол (поверх всех окон), свернуть в точку или закрыть. На рабочем столе её меню также открывает Textus или Textus AI. Она появляется там, где вы её оставили, и с любой стороны поворачивается лицом к середине.
- **Что она делает:** пишет, пока вы печатаете, мечтает, а потом дремлет, когда вы останавливаетесь, радуется, когда вы сохраняете, придвигается ближе, когда работает Textus AI, и спит, пока Textus в фоне. Щёлкните по ней — и она ответит; щёлкните несколько раз — и вы её погладите; унесите её — и она испугается. Раз в день она здоровается, встречает вас после долгого перерыва, подбадривает после долгой работы, а потом просит отдохнуть, поздно ночью напоминает лечь спать и говорит, когда у Textus AI есть правки, которые вам нужно просмотреть.
- **Что она говорит:** у каждого персонажа свой голос и по несколько реплик на каждый случай, на всех языках, на которых говорит Textus (`lines/`).

## Настройки

- **Кто составит компанию:** следовать модели Textus AI (по умолчанию) или всегда один и тот же персонаж.
- **Реплики в облачках:** выключите их, и она будет молчать.
- **Напоминать об отдыхе поздно ночью:** если вы пишете с 23:00 до 5:00, она один раз за ночь напомнит вам лечь спать.
- **Дышать, когда она неподвижна** и **Плавно менять позы:** сначала выключены; включите то, что нравится.

Она узнаёт только *о том*, что что-то произошло — вы набрали текст, сохранили, Textus AI думает, — но ни слова из ваших документов или разговоров, поэтому плагин не просит никаких разрешений.

## Авторы

Мою — собственный персонаж CatVinci Studio. LLM-тян — образы моделей ИИ, придуманные сообществом; их создали [ZipZipPipe](https://space.bilibili.com/4168597) и другие художники, а CatVinci Studio перерисовала их в стиле чиби — см. [LLM-chan stickers](https://github.com/ChengAoShen/LLM-chan-stickers). Это фанатская работа, не связанная ни с одной компанией, создающей ИИ.

## Изменения

- **0.1.11** - Her breathing and the fade between poses are now settings, both off to start with: she sits still between her reactions and changes pose at once. ([#964](https://github.com/CatVinci-Studio/Textus/issues/964))
- **0.1.10** - Its page is in every language Textus speaks. Its description begins with what she does, and no longer counts the characters or languages.
- **0.1.9** - Code kept for Textus versions it no longer runs on is gone.
- **0.1.8** - What she says sits above her, two lines at most, and never covers her face.
- **0.1.7** - A visiting LLM-chan keeps her pose and greeting when a new page opens, and stays still while Textus is in the background. Her hop is gentler, and the bubble's tail points at her middle.
- **0.1.6** - The speech bubble's tail joins its box with no line between them.
- **0.1.5** - started on the left, she faces the middle from the first frame; her speech bubble is Textus's own, and when she is small its words shrink with her (to a readable floor) and wrap into even lines; needs Textus 1.3.12
- **0.1.4** - Its page now says in one sentence what it does, what it can do, and what changed in each version.
- **0.1.3** - The model's LLM-chan visits only while the Textus AI panel is open, and goes home when it closes.
- **0.1.2** - Every character redrawn; she sits at either side and turns to face the middle.
- **0.1.1** - Moyu speaks for herself when Textus AI works ("I'm here to help"), and cheers on fluent writing.
- **0.1.0** - First version: Moyu and the LLM-chan in a floating view, in the window or on the desktop, with lines in every language Textus speaks.
