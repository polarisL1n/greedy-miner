# 贪婪矿工 · 灯火营地

一款单人像素矿洞探险游戏。带上矿灯，从营地走进随机生成的矿脉。越往下，矿石越值钱，回到木梯需要的氧气也越多。遇到落石预警，先躲开标记的格子，再决定要不要挖最后一块。

## 第一趟下矿

1. 选「下矿探险」，点亮框里的赤铜，或按空格挥镐。用方向键、WASD 或触屏方向盘移动，也可以直接点地面和岩壁。
2. 留意氧气条上的斜纹，它表示预计返程消耗。点「返程」或按 R 沿通路回来，到木梯旁点「撤离」或按 E。缺氧会失去本趟的收获，营地里的资产仍然保留。
3. 第一块赤铜能换 8 金，正好把铁镐升一级。下次挖赤铜只要两镐。继续探索可以扩充背包、升级矿灯、接取委托，或挖开彩色封印寻找遗珍。

## 选择一个版本

两个目录都是完整的 Next.js 项目。它们采用相同的矿洞生成、采矿和成长规则，各自包含源码、依赖锁文件、配置、事件适配器和测试。只需安装想玩的那一版。

| 目录 | 矿区画面与输入 | 开发地址 | 生产预览 |
| --- | --- | --- | --- |
| [Three.js](three/README.md) | Three.js 正交相机绘制像素图集，浏览器处理键鼠与触控 | http://localhost:3101/three/ | http://127.0.0.1:4101/three/ |
| [Godot Web](godot/README.md) | Godot 的 Node2D 场景绘制矿洞并处理输入，通过浏览器桥接玩法规则 | http://localhost:3102/godot/ | http://127.0.0.1:4102/godot/ |

需要 Node.js 22 或更高版本、npm 和支持 WebGL 2 的浏览器。从仓库根目录进入 `three` 或 `godot`。以 Three.js 为例，运行以下命令并打开对应的开发地址。

```sh
cd three
npm ci
npm run dev
```

要运行 Godot Web，将第一行改为 `cd godot`。仓库已包含可直接使用的 Web 导出文件。若要编辑场景，用 Godot 4.4.1 打开 [project.godot](godot/godot/project.godot)，重新导出的步骤见 [Godot Web 说明](godot/README.md)。

停止开发服务后，在同一个项目目录中运行测试、生成静态文件并启动生产预览。

```sh
npm test
npm run build
npm start
```

两版可以在不同终端同时运行。每版的 `out/` 都可以单独作为静态网站根目录，请通过 HTTP 访问。Godot Web 需要服务器以 `application/wasm` 提供 WebAssembly 文件。

## 存档与迁移

进度和偏好自动保存在当前浏览器。Three.js 使用 `greedy-miner.three.1`，Godot Web 使用 `greedy-miner.godot.1`。版本、浏览器或站点地址不同（包括端口不同）时，进度不会自动同步。

从原版的「设置」或「暂停」导出 JSON，在目标版本的营地打开「设置」，导入并确认。导入会替换目标版本当前的进度，建议先备份。旧单文件版也可按此方式迁移，原存档会保留。

## 参与开发

每个项目的 `app/` 负责页面和界面，`game/runtime/` 驱动输入和循环，`game/core/` 处理规则，`game/render/` 负责画面和音效，`game/storage/` 负责存档。两个目录可独立修改。各自的 README 说明了如何添加矿物、调整装备和监听本地事件。

反馈问题时，请注明版本、浏览器和复现步骤。修改规则时请补充对应的行为测试，并在改动的目录运行测试和生产构建。涉及界面时请同时检查键盘和窄屏触控。

第三方依赖的版权与许可声明见 [Three.js 版声明](three/public/notices.txt) 和 [Godot Web 版声明](godot/public/notices.txt)。
