# 汽水群岛音效来源

以下素材的发布页或资源包内许可文件均标明 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。音效已在 `public/audio/` 本地打包，游戏运行时无需访问素材网站。

| 游戏文件 | 作者及原始资源 | 处理方式 |
| --- | --- | --- |
| `sea.mp3`、`turn.wav` | jasinski，qubodup 整理的 [Beach Ocean Waves](https://opengameart.org/content/beach-ocean-waves)，Alkai Beach 四段 FLAC 录音 | 海浪以 1、4、3、2 的顺序交叉淡化，叠入变速倒放的底声。掉头音效截取自第 4 段，经过滤波和包络处理。 |
| `bird1.mp3`、`bird2.mp3` | Rango Mango 的 [Solo Seagull Sound Effects](https://opengameart.org/content/solo-seagull-sound-effects)，Seagull Ambient 1 和 5 | 高通滤波、淡入淡出和音量调整，游戏中随机间隔播放。 |
| `step1.wav` 至 `step3.wav` | TinyWorlds 的 [Different steps on wood, stone, leaves, gravel and mud](https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud)，wood01 至 wood03 | 调整增益和尾音，行走时避免连续使用同一个样本，音量与音高随速度变化。 |
| `coin.wav` | Fupi 的 [Plingy Coin](https://opengameart.org/content/plingy-coin)，coin.wav | 提高增益、缩短尾音，拾取时在小范围内改变音高。 |
| `click.wav`、`map.wav`、`win.mp3` | Kenney 的 [Interface Sounds 1.0](https://kenney.nl/assets/interface-sounds)，取自 [Calinou 分发的资源包](https://github.com/Calinou/kenney-interface-sounds/tree/master/addons/kenney_interface_sounds)，包内含作者的 LICENSE.txt。分别使用 click_001、open_002、confirmation_002。 | 转码、调整增益。通关提示叠加下列闪光声。 |
| `win.mp3` | Bobjt 的 [Gem Collect SFX](https://opengameart.org/content/gem-collect-sfx)，gem-gather-stereo-reverb.wav | 增益调整后延迟 240 毫秒混入通关提示。 |

浏览器首次用户操作后才启用声音。海浪解码后在循环接缝处做 1.3 秒等功率交叉淡化。暂停时环境声降低约 12 分贝，页面隐藏或开启静音后所有声音淡出。
