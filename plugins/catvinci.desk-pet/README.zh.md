# 桌宠

写作时陪着你的 Q 版小伙伴，会对你的操作做出反应。

用 **插件 › 显示或隐藏桌宠** 或命令面板打开、关闭她。第一次启用插件时，她会自己出来。

- **是谁：** Textus 的看板娘墨羽。Textus AI 干活、而且 AI 面板开着时，它正在用的模型对应的大模型娘会来串门：Claude 娘、GPT 娘、Gemini 娘、DeepSeek 娘、Kimi 娘、通义千问娘、豆包娘、GLM 娘、MiniMax 娘、Grok 娘或文心一言娘。Textus AI 干完活后，客人会再待一分半钟左右；关掉 AI 面板，她就回家了。想固定一个角色，可以在插件设置里选，或者在她的右键菜单里用 **切换角色…**。
- **在哪：** 先待在 Textus 窗口里。按住她就能拖动；右键可以切换角色、把她放到桌面上（浮在所有窗口之上）、收起成小圆点或关掉。在桌面上时，右键还能打开 Textus 或 Textus AI。下次她会在原来的位置出现，无论在哪一边都会转身朝向中间。
- **会做什么：** 你打字时她写字，停下来她先发呆再打盹，保存时她开心，Textus AI 干活时她凑过来看，Textus 在后台时她睡觉。点她一下她会回应，连点几下是摸头，拖走她会吓一跳。每天第一次见面打招呼，离开久了欢迎你回来，连续写了一阵会给你鼓劲，写太久提醒你休息，深夜劝你睡觉；Textus AI 改完稿会叫你来看。
- **说什么：** 每个角色都按自己的人设说话，每种情况有几句随机的台词，Textus 的每种界面语言都有（`lines/` 文件夹）。

## 设置

- **陪你的是：** 跟随 Textus AI 的模型（默认），或者固定一个角色。
- **对话气泡：** 关掉后她就不说话了。
- **深夜提醒我休息：** 晚上 11 点到早上 5 点之间还在写，她会提醒你一次该睡了。
- **静止时有呼吸动画**、**换姿势时淡入淡出**：默认都关着，喜欢哪个就打开哪个。

她只知道「发生了什么」：你打字了、保存了、Textus AI 在思考——读不到文档和对话里的任何内容，所以这个插件不需要任何权限。

## 出处

墨羽是 CatVinci Studio 的原创角色。大模型娘是社区里各家模型的拟人形象，由 [ZipZipPipe](https://space.bilibili.com/4168597) 等画师设计，CatVinci Studio 重绘为 Q 版，见 [LLM-chan stickers](https://github.com/ChengAoShen/LLM-chan-stickers)。本插件是同人作品，与各家 AI 公司无关。

## 更新日志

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
