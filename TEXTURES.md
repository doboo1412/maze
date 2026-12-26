# 海岛材质来源

三组表面纹理均来自 [Poly Haven](https://polyhaven.com/license)，采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 许可。模型和着色器可从 `public/textures/` 本地加载这些 WebP 文件。游戏运行时无需访问素材库。

| 文件前缀 | 原始素材 | 作者 | 调整 |
| --- | --- | --- | --- |
| `wood` | [White Oak Veneer](https://polyhaven.com/a/white_oak_veneer) | Jenelle van Heerden | 白橡木调成蜜色。木纹沿 U 轴，适合单块栈桥木板。 |
| `stone` | [Rock Face](https://polyhaven.com/a/rock_face) | Greg Zaal 摄影、Dario Barresi 处理 | 压低岩石明暗反差，底色调至奶油白，方便分层着色。 |
| `grass` | [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni | 保留叶片和草丛纹理，统一调至嫩绿色。 |

每组取自原素材的 1K JPG，下载后已与 Poly Haven 文件清单校验。三类后缀分别对应以下数据。

| 文件后缀 | 原图 | 读取方式 |
| --- | --- | --- |
| `-color.webp` | Diffuse | sRGB，木材 1024 × 1024，其余 512 × 512 |
| `-normal.webp` | nor_gl | 切线空间 OpenGL +Y，线性数据，512 × 512 |
| `-rough.webp` | Rough | 灰度粗糙度，线性数据，512 × 512 |

木材三张图同步逆时针旋转 90°，法线向量的 XY 分量同步变换为 (−Y, X)。木板的长边对应 U 轴，沿 V 轴错开采样可让相邻板材出现不同纹理。岩面和草地可以双向平铺。
