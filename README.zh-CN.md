# opencode-model-favbar

[English](README.md) | **简体中文**

**在 OpenCode TUI 侧边栏一键切换你收藏的模型。**

![侧边栏中的收藏模型区块](assets/screenshot.png)

一个面向 [OpenCode](https://opencode.ai) V2 的 TUI 插件。它会在会话侧边栏常驻一个 ★「收藏模型」区块：鼠标**单击某一行**（或运行 `/favbar`）即可**立即切换模型**——不弹出原生选择器，也无需二次确认。

## 特性

- ★ 会话侧边栏常驻收藏栏
- ▾/▸ 点击 ★「收藏模型」标题可折叠或展开整个收藏区域，折叠状态跨重启保留
- 单击即切换，无弹窗、无二次确认
- 与 `/models` 里 `Ctrl+F` 收藏的是同一份数据
- 🟢 当前模型以绿色 `●` 高亮显示
- 切换后自动恢复该模型保存的 reasoning variant
- 中英文界面：默认英文，也可通过配置设置为 `zh` / `en` / `auto`（auto 跟随系统语言）
- 键盘备选：`/favbar` 命令与命令面板

## 环境要求

- OpenCode V2（已在 2.4.1 测试；需要内置的 favorite-cycle 命令，2.x 早期版本即已提供）
- 需要会话侧边栏可见（终端过窄时 OpenCode 会自动隐藏它）

## 安装

**从 GitHub 安装（当前可用）：**

```sh
opencode plugin add github:JerryYung/opencode-model-favbar
```

**从 npm 安装：** 尚未发布，暂不支持。

**本地安装：** 将本目录复制到 `~/.config/opencode/plugins/opencode-model-favbar`，并在 `~/.config/opencode/cli.json` 中注册：

```json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "plugins": ["./plugins/opencode-model-favbar"]
}
```

安装后重启 OpenCode。

## 使用

1. 打开任意会话，侧边栏会出现 ★「收藏模型」区块，列出你在 `/models` 里用 `Ctrl+F` 收藏的模型。
2. **单击某一行**即可立即切换，当前模型用绿色 `●` 标出。点击 ★「收藏模型」标题可折叠或展开该分组，折叠状态会被记住。
3. 还没有收藏？在 `/models` 中高亮一个模型按 `Ctrl+F` 收藏，侧边栏会在约 1 秒内自动刷新。
4. 键盘方式：运行 `/favbar`，或在命令面板（`Ctrl+P`）中搜索 **切换收藏模型**。

## 配置

在 `~/.config/opencode/cli.json` 中：

```json
{
  "plugins": [
    {
      "package": "opencode-model-favbar",
      "options": {
        "language": "zh"
      }
    }
  ]
}
```

| 选项 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `language` | `"zh"` \| `"en"` \| `"auto"` | `"en"` | 界面语言；`auto` 跟随系统语言 |
| `stateFile` | string（绝对路径） | 自动 | 手动指定 `model.json` 路径，仅非标准 state 位置时需要 |

## 工作原理

- **数据来源：** OpenCode 自己的收藏文件（`state/model.json`）中的 `favorite` 字段，与原生选择器的 Favorites 分组是同一份数据；插件只读不写。
- **切换方式：** 优先用内置的 `model.cycle_favorite` / `model.cycle_favorite_reverse` 命令步进到目标模型，全程无弹窗；若你的版本缺少这些命令，则回退为驱动原生选择器（打开→定位→提交）自动完成——对你而言仍是一次点击。
- **变体恢复：** 切换后自动恢复该模型上次使用的 reasoning variant。
- **折叠：** 点击标题行会切换保存在 OpenCode 插件 storage（`settings`）中的 `collapsed` 标志，重启后保持折叠状态。

## 已知限制

- 仅在侧边栏可见的会话中显示。
- 收藏顺序即收藏的先后顺序（OpenCode 原生顺序），自定义排序需等待上游支持。
- 仅适用于交互式 TUI，不影响 `opencode run`。

## 致谢

参考并借鉴了 [opencode-model-quick-switch](https://github.com/thejohnd0e/opencode-model-quick-switch)（MIT）的实现思路——该项目验证了在官方 OpenCode V2 上驱动原生选择器完成切换的可行性。

## 许可证

[MIT](LICENSE)
