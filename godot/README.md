# 贪婪矿工 · 灯火营地（Godot Web）

单人像素矿洞探险。沿轨道往下走，矿石越来越值钱，归途也越来越长。是再挖一块封印，还是趁氧气充足把收获带回营地？

## 第一趟

选「下矿探险」，点亮框里的赤铜。挖到一块后点「返程」，等矿工走回木梯，再点「撤离」。第一块赤铜值 8 金，正好把铁镐升一级，下一趟挖赤铜从三镐变成两镐。

氧气条上的斜纹是预计返程消耗，途中还可能发生塌方。回到木梯就能安全停留。缺氧会丢掉本趟收获，营地资产不受影响。倒下后可以重探同一座矿洞，也可以换一座新矿。

| 操作 | 键盘 | 鼠标或触屏 |
| --- | --- | --- |
| 出发、移动、挖岩壁 | Enter 出发，方向键或 WASD 持续向岩壁移动 | 点地面或岩壁，触屏也可按住方向盘滑动 |
| 挖附近一块矿 | 空格 | 点矿石或触屏的「挖」，按住矿石预览，滑开取消 |
| 返程、撤离 | R 返程或中止，回到木梯按 E | 点「返程」，回到木梯再点「撤离」 |
| 背包、地图、暂停 | B、M、P 或 Esc | 点背包、深度或「暂停」 |
| 选补给、爆破 | 1 至 3 选补给，F 爆破 | 点选补给，建好爆破台后可点「爆破」 |
| 按图寻路 | 矿灯升至 Ⅲ 级，在地图按 Q 换目标、G 出发 | 在勘探图点「换目标」「走过去」 |

从四层矿洞带回灯芯，建造设施并接取委托。直接挖开彩色封印可以找到遗珍，也会引来落石。每趟能携带一件已收集的遗珍，作用包括加强首击、补氧、抵挡落石和增加赏金。

## 开发与运行

需要 Node.js 22 或更高版本、npm 和支持 WebGL 2 的浏览器。在本目录运行以下命令。

```sh
npm ci
npm run dev
```

打开 `http://localhost:3102/godot/`。停止开发服务后，可运行测试并生成生产版。

```sh
npm test
npm run build
npm start
```

生产入口是 `http://127.0.0.1:4102/godot/`。根路径 `/` 也可直接开始。可用 `npm start -- 4200` 指定其他端口。构建产物在 `out/`，请通过 HTTP 在站点根目录提供静态文件。音效由 Web Audio 合成。游戏运行只需要本站资源，默认单机。

### 编辑场景

用 Godot 4.4.1 打开 `godot/project.godot`。`mine.tscn` 的根节点挂载 `mine.gd`，使用 `atlas.png` 和 `lantern.gdshader`。编辑器内可以预览营地动画，完整探险由 Web 端驱动。`public/godot/` 已包含单线程 Web 导出，常规网页构建无需安装编辑器。

改动场景或贴图后，先为 Godot 安装同版本 Web 导出模板，将命令行程序放在 PATH 中或把环境变量 `GODOT_BIN` 设为可执行文件路径，然后运行 `npm run export:godot` 和 `npm run build`。不依赖服务器端引擎进程。静态服务需要用 `application/wasm` 提供 WebAssembly 文件。

## 存档与迁移

浏览器自动把进度、音量开关和显示偏好保存在 `localStorage` 的 `greedy-miner.godot.1`。探险中刷新会先暂停，结算后刷新只展示已经记账的结果。浏览器拒绝存储时请在关闭前导出。

换浏览器、版本、设备或站点（包括更换端口）时，先从原版「设置」或「暂停」导出 JSON。再到这个版本营地的「设置」导入并确认。不同版本和来源不会自动共享进度。导入替换当前版本的进度，请先备份。原单文件版的存档会保留。

## 从输入到画面

```text
app/godot/page.jsx → app/Game.jsx → game/runtime/mount.js
                    ├─ app/ui/             仪表、背包、工坊
                    ├─ game/runtime/       输入、游戏循环、面板切换
                    │  ├─ game/core/       地图、采矿、收益与成长
                    │  ├─ game/storage/    校验、读写与备份
                    │  └─ adapters/        输入与状态通知
                    └─ game/render/        画面数据、场景与声音
```

场景里的触控、鼠标和按键由 `mine.gd` 处理。`JavaScriptBridge` 通过 `game/render/world.js` 传递输入，每帧回调游戏循环。按住方向时，`simulation.js` 调用 `game/core/expedition.js` 的移动或挥镐规则，扣减耐久并更新背包。`readout.js` 更新仪表，`renderer.js` 整理可见地形、角色和特效。`mine.gd` 以 Node2D 绘制岩层、矿工与落石，着色器处理灯光。菜单图标与勘探图使用小型 Canvas 画布。

- **新增矿物**　在 `game/core/catalog.js` 的 `ores` 定义名称、售价、耐久、颜色，在 `cave.js` 配置分布，更新 `game/render/sprites.js` 的菜单图标及图集中的岩层纹理。格子编号 2 至 9 是八种矿，10 是基岩。扩展编号时保持原有矿物顺序，检查地形绘制、委托、图鉴和 `game/storage/profile.js` 的校验与迁移。
- **调整成长**　`catalog.js` 的 `gear` 定义各级价格和效果，`economy.js` 执行购买，`expedition.js` 与 `navigation.js` 应用效果。工坊在 `app/ui/Workshop.jsx`。扩充等级时同步调整存档上限与角色贴图。

## 本地事件与扩展

`adapters/godot/index.js` 创建连接，`config.js` 设置 `enabled` 和 `channel`。默认 `local.js` 将消息做一次 JSON 序列化和还原，再通知同页面观察器，不会发出网络请求。可在开发者控制台观察一次操作。

```js
const observe = event => console.log(event.detail)
window.addEventListener('greedy-miner:godot:v1', observe)
// 结束观察时执行下一行
// window.removeEventListener('greedy-miner:godot:v1', observe)
```

`adapters/link.js` 统一发送 `{ v: 1, engine: 'godot', seq, type, name, payload }`。每次挂载从序号 1 开始。`input` 表示输入意图，`name` 区分 `key`、`steer`、`release`、`cell` 与 `action`，值在 `payload.value`。按键和它产生的行动都可能有通知。`state` 表示规则已处理的事件或界面变动，如 `explore`、`step`、`ore`、`receipt`，摘要包含趟数、种子、位置、背包数量、已到深度、剩余氧气、金币、结算收益等。序号用于观察顺序，事件流不含完整存档。

需要接入其他通道时，只在本项目安装所需依赖，替换 `adapters/godot/index.js` 传入的工厂。工厂接收设置并返回 `{ send(message), close?() }`，在 `close` 中释放监听和连接。设 `enabled: false` 可关闭通知，连接失败时仍能单机游玩。请勿将密钥或个人存档写入客户端。该接口仅提供对外通知，游戏状态仍由本地规则维护。

## 贡献

请描述复现步骤、预期行为与实际表现。规则改动请为 `tests/` 增加行为测试，并运行 `npm test` 和 `npm run build`。界面改动请同时检查键盘和窄屏触控。依赖的版权与许可说明见 [notices.txt](public/notices.txt)。
