# opencode-model-favbar

**One-click switching between your favorite models, right in the OpenCode TUI sidebar.**
**在 OpenCode TUI 侧边栏一键切换你收藏的模型。**

![Favorite models section in the sidebar / 侧边栏中的收藏模型区块](assets/screenshot.png)

A TUI plugin for [OpenCode](https://opencode.ai) V2. It shows a persistent ★ **Favorite models** section in the session sidebar. Click a row — or run `/favbar` — and the plugin switches the model immediately: no native picker pops up, no second confirmation.

一个面向 [OpenCode](https://opencode.ai) V2 的 TUI 插件。它会在会话侧边栏常驻一个 ★「收藏模型」区块：鼠标**单击某一行**（或运行 `/favbar`）即可**立即切换模型**——不弹出原生选择器，也无需二次确认。

## Features / 特性

- ★ Persistent favorites bar in the session sidebar / 会话侧边栏常驻收藏栏
- One mouse click switches the model, no dialogs / 单击即切换，无弹窗、无二次确认
- Reads the same favorites you set with `Ctrl+F` in `/models` / 与 `/models` 里 `Ctrl+F` 收藏的是同一份数据
- ● marks the active model / 当前模型高亮标记
- Restores the model's saved reasoning variant after switching / 切换后自动恢复该模型保存的 reasoning variant
- Bilingual UI: follows the system language, or force `zh` / `en` via options / 中英文界面：默认跟随系统语言，也可通过配置强制指定
- Keyboard alternative: `/favbar` command and command palette / 键盘备选：`/favbar` 命令与命令面板

## Requirements / 环境要求

- OpenCode V2 (tested on 2.4.1; requires the built-in favorite-cycle commands, present since early 2.x)
- The session sidebar must be visible — OpenCode hides it automatically on narrow terminals / 需要会话侧边栏可见（终端过窄时 OpenCode 会自动隐藏它）

## Install / 安装

**From npm:**

```sh
opencode plugin add opencode-model-favbar
```

**From GitHub:**

```sh
opencode plugin add github:JerryYung/opencode-model-favbar
```

**Local copy / 本地安装：** copy this folder to `~/.config/opencode/plugins/opencode-model-favbar`, then register it in `~/.config/opencode/cli.json` / 将本目录复制到 `~/.config/opencode/plugins/opencode-model-favbar`，并在 `cli.json` 中注册：

```json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "plugins": ["./plugins/opencode-model-favbar"]
}
```

Restart OpenCode after installing. / 安装后重启 OpenCode。

## Usage / 使用

1. Open any session. The sidebar shows a ★ **Favorite models** section listing the models you starred in `/models` (press `Ctrl+F` there). / 打开任意会话，侧边栏会出现 ★「收藏模型」区块，列出你在 `/models` 里用 `Ctrl+F` 收藏的模型。
2. **Click a row** to switch immediately. The active model is marked with `●`. / **单击某一行**即可立即切换，当前模型用 `●` 标出。
3. No favorites yet? Open `/models`, highlight a model, press `Ctrl+F`. The section refreshes automatically within about a second. / 还没有收藏？在 `/models` 中高亮一个模型按 `Ctrl+F` 收藏，侧边栏会在约 1 秒内自动刷新。
4. Keyboard alternative: run `/favbar`, or find **Switch favorite model** in the command palette (`Ctrl+P`). / 键盘方式：运行 `/favbar`，或在命令面板（`Ctrl+P`）中搜索 **Switch favorite model**。

## Configuration / 配置

In `~/.config/opencode/cli.json` / 在 `cli.json` 中：

```json
{
  "plugins": [
    {
      "package": "opencode-model-favbar",
      "options": {
        "language": "en"
      }
    }
  ]
}
```

| Option / 选项 | Type / 类型 | Default / 默认 | Description / 说明 |
| --- | --- | --- | --- |
| `language` | `"zh"` \| `"en"` | auto / 自动跟随系统语言 | UI language / 界面语言 |
| `stateFile` | string (absolute path) | auto | Override the path to OpenCode's `model.json`, for non-standard state locations / 手动指定 `model.json` 路径，仅非标准 state 位置时需要 |

## How it works / 工作原理

- **Data source / 数据来源：** the `favorite` array in OpenCode's own preferences file (`state/model.json`) — the same list the native `/models` picker shows under Favorites. The plugin only reads it, never writes. / OpenCode 自己的收藏文件（`state/model.json`）中的 `favorite` 字段，与原生选择器的 Favorites 分组是同一份数据；插件只读不写。
- **Switching / 切换方式：** it first uses OpenCode's built-in `model.cycle_favorite` / `model.cycle_favorite_reverse` commands to step to the target model, so no dialog opens at all. If those commands are unavailable in your version, it falls back to driving the native model picker (open → navigate → submit) — still a single click for you. / 优先用内置的 `model.cycle_favorite` / `model.cycle_favorite_reverse` 命令步进到目标模型，全程无弹窗；若你的版本缺少这些命令，则回退为驱动原生选择器（打开→定位→提交）自动完成——对你而言仍是一次点击。
- **Variant / 变体恢复：** after switching, the reasoning variant you last used with that model is restored when available. / 切换后自动恢复该模型上次使用的 reasoning variant。

## Known limitations / 已知限制

- The section only appears in sessions where the sidebar is visible. / 仅在侧边栏可见的会话中显示。
- Favorites are listed in the order you starred them (OpenCode native order); custom reordering is an upstream feature request. / 收藏顺序即收藏的先后顺序（OpenCode 原生顺序），自定义排序需等待上游支持。
- Switching requires an interactive TUI; it does not apply to `opencode run`. / 仅适用于交互式 TUI，不影响 `opencode run`。

## Credits / 致谢

Inspired by and partially based on [opencode-model-quick-switch](https://github.com/thejohnd0e/opencode-model-quick-switch) (MIT), which proved the native-picker-driving approach on stock OpenCode V2.

参考并借鉴了 [opencode-model-quick-switch](https://github.com/thejohnd0e/opencode-model-quick-switch)（MIT）的实现思路——该项目验证了在官方 OpenCode V2 上驱动原生选择器完成切换的可行性。

## License / 许可证

[MIT](LICENSE)
