# 多帆云 Logo 制作说明

[返回仓库首页](../README.md)

## 制图

打开「曲线构建」，可单独切换网格、切线、辅助圆、锚点、控制柄、标注、尺寸链、细节放大和原稿对照。滚轮或双指缩放，拖动画面，双击适配。底部数字进入六步构建，可自动播放。下载按钮支持当前图层的完整图版、展示板、六步合集和纯图形。SVG 中保留可编辑的文字，缺少中文字体时请安装思源黑体或 Noto Sans CJK SC，固定版式可直接用 PNG。

几何以 2026 年 12 月 14 日交付的浅色 SVG 为基础，已同步后帆修订。180 × 180 画板左上角为原点，水平向右、垂直向下。图形填充范围约 150 × 116.08，不含两道高光。制图取 1u 为 15 个原稿单位，主格四等分。尺寸链的数值为原稿单位，图上显示到小数点后两位，面板保留关键原数值。

A、B、C 对应后帆、中帆、前帆。实线圆对应右侧上弧，虚线圆对应下弧。每个圆均由该段三次贝塞尔曲线在参数 0、0.5、1 的三个点确定，作为观察弯曲程度的辅助。三帆的实际边界采用修订后的 SVG 路径。「原稿对照」内的偏差着色显示曲线与辅助圆的距离。

标准色卡取自同期《logo 规范.pdf》第 1 页。实际图形保留原始三组多色标径向渐变及两道白色渐变高光。纯图形包含原画板的透明留白，使用时保持等比缩放。

## 动画

10 秒，16∶9，浅底、无字、无声。网格与辅助圆展开，约第 4.2 秒开始描线，第 5.78 秒起逐层上色，第 6.12–6.42 秒展示完整的蓝色后帆，中帆和前帆随后依次叠入，第 7.95 秒起画面仅保留定稿图形。三份成片均为 H.264、BT.709 标准范围。GIF 采用索引色，渐变以 MP4 或播放器为准。

点击画面或按空格播放和暂停。方向键左右移动 0.1 秒，配合 Shift 移动 1 秒。L 切换循环，F 切换全屏。网页参数可组合使用，例如 `多帆云-Logo生长动画.html?autoplay=1&loop=1&controls=0`。用 `?autoplay=0&t=6.24` 可停在后帆完整显色的位置。

在支持 WebCodecs 和 H.264 编码的浏览器中，点「导出视频」可在本机生成 1080p、4K 和 25、30、60 fps 的组合。具体可用编码规格取决于设备与浏览器。可直接使用[成片目录](../生长动画/成片/)中的三个视频。

## 重建

从仓库根目录执行下列命令。`npm run build` 同步 SVG 并生成两个独立 HTML，`npm run export` 导出六组图版，`npm run video` 重新渲染视频和 GIF。只需核对已有成品时，安装依赖后可直接执行最后两行测试。

源码、定稿 SVG、脚本和测试都在「源码」内。使用 Node.js 20 以上版本，安装 Google Chrome 和带 libx264 的 FFmpeg、ffprobe。若 Chrome 不在常用安装位置，可通过 CHROME_PATH 指定。渲染中间帧写到系统临时目录，完成后清理。

```bash
cd 源码
npm install
npm run build
npm run export
npm run video
npm test
node tests/media.mjs
```

- `assets/logo.svg` 和 `assets/logo-dark.svg` 分别为修订后的彩色及反白母版。彩色母版用于制图和动画。构建时自动同步到 `src/original.js`。几何解析限当前三帆结构。
- `src/model.js` 是图版与动画共用的模型。`src/draw.js` 生成 SVG 图版，`src/app.js` 负责交互。
- `src/anim/scene.js` 提供统一时间函数。25 fps 成片使用浏览器本地导出，另两档从同一播放器按每秒 60 个时间点渲染，30 fps 取偶数帧。GIF 由 25 fps 成片生成。
- 参考工程为 Jarvis126 的 [规范制图](https://github.com/Jarvis126/20261111---glorycloud_logo_Draw/tree/0735751dabc895845bfa45026e81bb6c62c0a5cb) 和 [生长动画](https://github.com/Jarvis126/20261111-GloryCloud_logo_Animation/tree/fa00c9ff3a5ae352ffcb1a2eb8f09845b99b6da8)。沿用并适配制图页交互、播放器、缓动与浏览器导出模块。多帆云的几何、图版、时间轴、遮挡和上色按浅色三帆原稿制作。
- MP4 封装使用 [mp4-muxer 5.2.2](https://github.com/Vanilagy/mp4-muxer/tree/v5.2.2)。许可见 [vendor/LICENSE.txt](vendor/LICENSE.txt)。
