# opencode-model-favbar

**English** | [简体中文](README.zh-CN.md)

**One-click switching between your favorite models, right in the OpenCode TUI sidebar.**

![Favorite models section in the sidebar](assets/screenshot.png)

A TUI plugin for [OpenCode](https://opencode.ai) V2. It shows a persistent ★ **Favorite models** section in the session sidebar. Click a row — or run `/favbar` — and the plugin switches the model immediately: no native picker pops up, no second confirmation.

## Features

- ★ Persistent favorites bar in the session sidebar
- ▾/▸ Click the ★ **Favorite models** title to fold or expand the section; the folded state is saved across restarts
- One mouse click switches the model, no dialogs
- Reads the same favorites you set with `Ctrl+F` in `/models`
- 🟢 Highlights the active model in green (`●`)
- Restores the model's saved reasoning variant after switching
- Bilingual UI: English by default; set `zh`, `en`, or `auto` via options
- Keyboard alternative: `/favbar` command and command palette

## Requirements

- OpenCode V2 (tested on 2.7.0; requires the built-in favorite-cycle commands, present since early 2.x)
- The session sidebar must be visible — OpenCode hides it automatically on narrow terminals

## Install

**From GitHub (available now):**

```sh
opencode plugin add github:JerryYung/opencode-model-favbar
```

**From npm:** not published yet — coming soon.

**Local copy:** copy this folder to `~/.config/opencode/plugins/opencode-model-favbar`, then register it in `~/.config/opencode/cli.json`:

```json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "plugins": ["./plugins/opencode-model-favbar"]
}
```

Restart OpenCode after installing.

## Usage

1. Open any session. The sidebar shows a ★ **Favorite models** section listing the models you starred in `/models` (press `Ctrl+F` there).
2. **Click a row** to switch immediately. The active model is marked with a green `●`. Click the ★ **Favorite models** title to fold or expand the section; the folded state is remembered.
3. No favorites yet? Open `/models`, highlight a model, press `Ctrl+F`. The section refreshes automatically within about a second.
4. Keyboard alternative: run `/favbar`, or find **Switch favorite model** in the command palette (`Ctrl+P`).

## Configuration

In `~/.config/opencode/cli.json`:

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

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `language` | `"zh"` \| `"en"` \| `"auto"` | `"en"` | UI language; `auto` follows the system language |
| `stateFile` | string (absolute path) | auto | Override the path to OpenCode's `model.json`, for non-standard state locations |

## How it works

- **Data source:** the `favorite` array in OpenCode's own preferences file (`state/model.json`) — the same list the native `/models` picker shows under Favorites. The plugin only reads it, never writes.
- **Switching:** it first uses OpenCode's built-in `model.cycle_favorite` / `model.cycle_favorite_reverse` commands to step to the target model, so no dialog opens at all. If those commands are unavailable in your version, it falls back to driving the native model picker (open → navigate → submit) — still a single click for you.
- **Variant:** after switching, the reasoning variant you last used with that model is restored when available.
- **Folding:** clicking the section title toggles a `collapsed` flag stored in OpenCode plugin storage (`settings`), so the folded state survives restarts.

## Known limitations

- The section only appears in sessions where the sidebar is visible.
- Favorites are listed in the order you starred them (OpenCode native order); custom reordering is an upstream feature request.
- Switching requires an interactive TUI; it does not apply to `opencode run`.

## Credits

Inspired by and partially based on [opencode-model-quick-switch](https://github.com/thejohnd0e/opencode-model-quick-switch) (MIT), which proved the native-picker-driving approach on stock OpenCode V2.

## License

[MIT](LICENSE)
