# 烬刃

[在线游玩](https://0use-te.github.io/ashen-blade/) · [操作说明](./先看这里.txt)

推送到 `main` 后，GitHub Actions 会自动测试、构建并发布到 GitHub Pages。

本地构建后，双击 `烬刃.html` 即可在支持 WebGL 2 的桌面 Chrome 或 Edge 上离线运行。操作详见 [先看这里.txt](./先看这里.txt)。多人模式为同机双人。

## 开发

使用 Node.js 24，安装依赖后用 esbuild 生成单文件。构建时直接内嵌模型生成代码、音效数据、字体与贴图。运行游戏不需要 Node.js。

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd test
node tests/verify.mjs
node tests/perf.mjs
```

浏览器检查使用本机 Chrome。测试脚本打开带 `#test` 的本地页面以检查状态、调整测试角色位置并加速测试结算流程。实际帧率取决于显卡、画质、分辨率与浏览器。

- `src/combat.mjs` 负责每秒 120 步的战斗模拟，以及电脑行动、输入缓存和取消窗口。
- `src/armor.js`、`forge.js` 和 `motion.js` 生成装备模型、局部材质、双关节逆运动学与披风。
- `src/view.js`、`stage.js` 和 `fx.js` 实现三维场景、镜头、招式与命中特效。
- `src/audio.js` 播放内置音效并实时合成配乐。音效设计与生成代码在 `art/foley.py`。
- `src/main.js`、`ui.js`、`page.html` 和 `style.css` 实现菜单、输入与 HUD。

## 美术素材

构建需要的贴图、声音和字体已随工程提供。若需重新生成素材，在 art 目录使用 Python 3、NumPy 和 Pillow 运行 paint.py、weather.py 和 foley.py。weather.py 使用的原始照片可以通过以下命令从 Poly Haven 获取。

```powershell
python fetch.py monastery_stone_floor:Diffuse.2,nor_gl.2,arm.1 rusty_metal_03:Diffuse.1 brown_leather:Diffuse.1 denim_fabric_05:Diffuse.1
```

四名斗士、武器、场景结构、山峦月景、战斗动作、音效、配乐和界面由本项目生成。以下资源的授权信息随工程记录。

- Three.js 使用 MIT 许可。分发文件内附许可文本。
- Ma Shan Zheng 字体使用 SIL Open Font License 1.1，来自 [Google Fonts](https://fonts.google.com/specimen/Ma+Shan+Zheng)，许可见 art/license.txt。
- 石面使用 [Monastery Stone Floor](https://polyhaven.com/a/monastery_stone_floor)。装备表面使用 [Rusty Metal 03](https://polyhaven.com/a/rusty_metal_03)、[Brown Leather](https://polyhaven.com/a/brown_leather) 与 [Denim Fabric 05](https://polyhaven.com/a/denim_fabric_05)。贴图来自 [Poly Haven 的 CC0 素材库](https://polyhaven.com/license)，经重新调色、叠加磨损、压缩与通道打包。
