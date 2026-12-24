# Mascote de mesa

Uma companheira chibi que fica com você enquanto escreve e reage ao que você faz.

Ligue-a ou desligue-a com **Plugins › Mostrar ou ocultar a mascote**, ou pela paleta de comandos. Na primeira vez que o plugin é ligado, ela aparece sozinha.

- **Quem:** a Moyu, a garota-gato do próprio Textus. Enquanto o Textus AI trabalha com o painel aberto, quem aparece é a LLM-chan do modelo que ele usa: Claude-chan, GPT-chan, Gemini-chan, DeepSeek-chan, Kimi-chan, Qwen-chan, Doubao-chan, GLM-chan, MiniMax-chan, Grok-chan ou ERNIE-chan. A visita fica cerca de um minuto e meio depois que o Textus AI termina, e vai embora quando o painel de IA se fecha. Para ficar sempre com uma personagem, escolha-a nos ajustes do plugin ou com **Trocar de personagem…** no menu do botão direito dela.
- **Onde:** primeiro dentro da janela do Textus. Arraste-a para onde quiser; clique nela com o botão direito para trocar de personagem, levá-la para a área de trabalho (acima de todas as janelas), recolhê-la num pontinho ou fechá-la. Na área de trabalho, o menu dela também abre o Textus ou o Textus AI. Ela reaparece onde você a deixou e, de qualquer lado, se vira para o centro.
- **O que ela faz:** escreve enquanto você digita, fica sonhando acordada e depois cochila quando você para, fica contente quando você salva, se inclina para a frente quando o Textus AI está trabalhando, dorme enquanto o Textus está em segundo plano. Clique nela e ela responde; clique algumas vezes para fazer carinho; carregue-a para longe e ela se assusta. Ela diz olá uma vez por dia, dá as boas-vindas depois de uma pausa longa, anima você depois de muito tempo escrevendo e então pede que descanse, lembra você de dormir tarde da noite e avisa quando o Textus AI tem edições para você revisar.
- **O que ela diz:** cada personagem fala do seu jeito, com algumas falas para escolher em cada momento, em todos os idiomas que o Textus fala (`lines/`).

## Ajustes

- **Quem faz companhia:** seguir o modelo do Textus AI (o padrão) ou sempre a mesma personagem.
- **Balões de fala:** desligue-os e ela fica em silêncio.
- **Lembrar-me de descansar tarde da noite:** se você escrever entre 23h e 5h, ela lembra você uma vez nessa noite de ir dormir.
- **Respirar quando está parada** e **Transição suave entre as poses:** começam desligadas; ligue as que preferir.

Ela só sabe *que* algo aconteceu - você digitou, salvou, o Textus AI está pensando -, nunca uma palavra dos seus documentos ou conversas, por isso o plugin não pede permissões.

## Créditos

A Moyu é uma personagem da própria CatVinci Studio. As LLM-chan são as personas que a comunidade criou para os modelos de IA, desenhadas por [ZipZipPipe](https://space.bilibili.com/4168597) e outros artistas, e redesenhadas em estilo chibi pela CatVinci Studio - veja [LLM-chan stickers](https://github.com/ChengAoShen/LLM-chan-stickers). É um trabalho de fã, sem ligação com nenhuma empresa de IA.

## Alterações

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
