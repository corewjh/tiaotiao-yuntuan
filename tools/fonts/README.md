# 字标排字（M2.8f L1）

`render_logo.py` 用站酷快乐体的真实字形，把「跳跳云团」渲染成 `ui_logo`，并且只覆盖 `minigame/assets/atlas_ui.png` 里这一帧的矩形区域。脚本还会用同一个 logo 重新合成两张分享图：`minigame/assets/share.jpg` 和 `share_timeline.jpg`，以及 `art/` 下与它们逐字节相同的两份副本。

## 字体

| 文件 | 来源 | sha256 |
| --- | --- | --- |
| `ZCOOLKuaiLe-Regular.ttf` | https://github.com/google/fonts/tree/main/ofl/zcoolkuaile | `812a6fc1fe54b6d73a419245c32dfeba8aa33104d5be90d1cf6af082007cb71d` |
| `OFL.txt` | 同上目录（SIL Open Font License 1.1） | `538078469839b4a2e7ad22bef4ebe41681a4e53749bb2a072144024f1d6d703d` |

字体只放在 `tools/fonts/` 里，不复制进 `minigame/`，不进小游戏包。`tests/assets.test.ts` 会检查 `minigame/` 下没有任何字体文件。

## 复现

```bash
python3 -m venv /tmp/logovenv && /tmp/logovenv/bin/pip install -r tools/fonts/requirements.txt
/tmp/logovenv/bin/python tools/fonts/render_logo.py          # 重新生成
/tmp/logovenv/bin/python tools/fonts/render_logo.py --check  # 检查已提交的文件是否与重新渲染的结果一致
```

## 做法

1. 字号自动取能放进 560×160 的最大值（现在是 127 px）。四个字不旋转、基线对齐，只有 ±1 px 的错落。
2. 以 4 倍超采样渲染，各层从外到内依次是：
   - 深靛 #171c44 外描边，另向下偏 4 px 叠一层投影。
   - 奶白 keyline。
   - #64759e 细边。
   - 面渐变 #FFE27A → #FF9F43，顶部带一道高光。

   描边用 FreeType 的圆角描边。字里封闭的空心部分保持深靛色，keyline 和细边只描在外圈，所以「团」里的「才」能看清。面层用 1.2 px 模糊再阈值处理，把尖角磨圆。
3. 两朵小云用 `art/m2.8/logo_cloud.png`，放在和旧 logo 相同的位置。
4. 分享图的尺寸和 logo 位置都和旧图一样（500×400 图：(81,38)，缩放 0.6；400×400 图：(41,38)，缩放 0.566）。底图用的是生成旧图时的干净底图 `art/m2.8/share_background.png`（400×400 图取其 x 50–450）。logo 以外的像素和旧 JPEG 只差压缩噪声：平均每通道约 1/255。
