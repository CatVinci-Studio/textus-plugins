# Schreibtisch-Pet

Eine Chibi-Begleiterin, die Ihnen beim Schreiben Gesellschaft leistet und darauf reagiert, was Sie tun.

Schalten Sie sie mit **Plugins › Schreibtisch-Pet ein- oder ausblenden** oder über die Befehlspalette ein oder aus. Wenn das Plugin zum ersten Mal an ist, erscheint sie von selbst.

- **Wer:** Moyu, das eigene Katzenmädchen von Textus. Während Textus AI arbeitet und sein Bereich offen ist, kommt das LLM-chan des genutzten Modells zu Besuch: Claude-chan, GPT-chan, Gemini-chan, DeepSeek-chan, Kimi-chan, Qwen-chan, Doubao-chan, GLM-chan, MiniMax-chan, Grok-chan oder ERNIE-chan. Der Gast bleibt etwa anderthalb Minuten, nachdem Textus AI fertig ist, und geht nach Hause, wenn der KI-Bereich geschlossen wird. Um bei einer Figur zu bleiben, wählen Sie sie in den Einstellungen des Plugins oder mit **Figur wechseln…** in ihrem Rechtsklickmenü.
- **Wo:** zuerst im Fenster von Textus. Ziehen Sie sie, wohin Sie möchten; ein Rechtsklick wechselt die Figur, setzt sie auf den Schreibtisch (über alle Fenster), faltet sie zu einem Punkt oder schließt sie. Auf dem Schreibtisch öffnet ihr Menü auch Textus oder Textus AI. Sie erscheint dort, wo Sie sie verlassen haben, und wendet sich auf jeder Seite zur Mitte.
- **Was sie tut:** Sie schreibt, während Sie tippen, träumt vor sich hin und döst dann, wenn Sie aufhören, freut sich, wenn Sie speichern, beugt sich vor, wenn Textus AI arbeitet, und schläft, während Textus im Hintergrund ist. Klicken Sie sie an, und sie antwortet; ein paar Klicks streicheln sie; tragen Sie sie weg, erschrickt sie. Sie sagt einmal am Tag Hallo, begrüßt Sie nach einer langen Pause, feuert Sie nach langem Schreiben an und bittet Sie dann, sich auszuruhen, erinnert Sie spät in der Nacht ans Schlafen und sagt Bescheid, wenn Textus AI Änderungen zum Prüfen für Sie hat.
- **Was sie sagt:** Jede Figur spricht mit ihrer eigenen Stimme, mit ein paar Sätzen zur Auswahl für jeden Moment, in jeder Sprache, die Textus spricht (`lines/`).

## Einstellungen

- **Wer Ihnen Gesellschaft leistet:** dem Modell von Textus AI folgen (Standard) oder immer dieselbe Figur.
- **Sprechblasen:** Schalten Sie sie aus, und sie bleibt still.
- **Spät in der Nacht an eine Pause erinnern:** Schreiben Sie zwischen 23 und 5 Uhr, erinnert sie Sie in dieser Nacht einmal daran, schlafen zu gehen.
- **Atmen, wenn sie stillsitzt** und **Posen weich überblenden:** Beides ist zunächst aus; schalten Sie ein, was Ihnen gefällt.

Sie erfährt nur, *dass* etwas geschehen ist – Sie haben getippt, gespeichert, Textus AI denkt nach –, nie ein Wort Ihrer Dokumente oder Gespräche, daher fragt das Plugin nach keinen Berechtigungen.

## Danksagung

Moyu ist eine eigene Figur von CatVinci Studio. Die LLM-chan sind die Personas, die die Community den KI-Modellen gegeben hat, entworfen von [ZipZipPipe](https://space.bilibili.com/4168597) und anderen Künstlern und von CatVinci Studio als Chibis neu gezeichnet – siehe [LLM-chan stickers](https://github.com/ChengAoShen/LLM-chan-stickers). Dies ist ein Fanwerk, ohne Verbindung zu einem KI-Unternehmen.

## Änderungen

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
