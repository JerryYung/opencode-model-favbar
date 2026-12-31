/**
 * model-favbar：在会话侧边栏常驻“收藏模型”列表，鼠标单击即可切换。
 *
 * 数据来源是 OpenCode 自己的收藏文件（state/model.json 的 favorite 字段），
 * 与 /models 对话框里 Ctrl+F 收藏的是同一份数据，无需重复维护。
 *
 * 切换优先使用内置命令 model.cycle_favorite / model.cycle_favorite_reverse
 * 循环到目标模型（全程不打开任何弹窗）；若当前版本没有该命令，则回退为
 * 驱动原生模型选择器自动定位并提交（选择器会闪一下，但不需要二次操作）。
 *
 * 界面文案支持中英文：默认英文，也可通过 options.language 指定
 * "zh" / "en" / "auto"（auto 跟随系统语言），翻译表见 i18n.ts。
 */
import { Plugin } from "@opencode/plugin/tui"
import type { Context } from "@opencode/plugin/tui/context"
import { createSignal } from "solid-js"
import { createElement, insert, setProp, type JSX } from "@opentui/solid"
import type { MouseEvent } from "@opentui/core"
import { readFile } from "node:fs/promises"
import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { isAbsolute, join } from "node:path"
import { resolve_language, translations } from "./i18n"

type ModelRef = { providerID: string; modelID: string }
type Preferences = { favorite: ModelRef[]; variant: Record<string, string> }
type Row = ModelRef & { name: string; provider: string; pickerIndex: number }
type State = { preferences?: Preferences; error?: string }

const sameModel = (a: ModelRef | undefined, b: ModelRef | undefined) =>
  a !== undefined && b !== undefined && a.providerID === b.providerID && a.modelID === b.modelID

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

/** 只解析收藏与 variant，字段异常时抛错由上层展示，不猜测数据。 */
function decodePreferences(value: unknown): Preferences {
  if (!isRecord(value) || !Array.isArray(value.favorite)) throw new Error("dataMalformed")
  const favorite = value.favorite.flatMap((item): ModelRef[] =>
    isRecord(item) && typeof item.providerID === "string" && item.providerID.length > 0 &&
    typeof item.modelID === "string" && item.modelID.length > 0
      ? [{ providerID: item.providerID, modelID: item.modelID }]
      : [])
  const variant = isRecord(value.variant)
    ? Object.fromEntries(Object.entries(value.variant).filter(([key, v]) => key.length > 0 && typeof v === "string" && v.length > 0))
    : {}
  return { favorite, variant }
}

async function readPreferences(file: string): Promise<Preferences> {
  return decodePreferences(JSON.parse(await readFile(file, "utf8")))
}

/** 用官方路径解析器定位 state 目录，兼容 XDG/渠道等差异。 */
async function stateFile(context: Context, t: (typeof translations)[keyof typeof translations]): Promise<string> {
  const override = context.options.stateFile
  if (typeof override === "string" && isAbsolute(override)) return override
  const { stdout } = await promisify(execFile)(process.execPath, ["debug", "paths", "state"], { timeout: 5000, windowsHide: true })
  const directory = stdout.trim()
  if (!isAbsolute(directory)) throw new Error(t.stateDirMissing)
  return join(directory, "model.json")
}

function element(tag: string, props: Record<string, unknown>, children: JSX.Element[] = []): JSX.Element {
  const node = createElement(tag)
  for (const [key, value] of Object.entries(props)) if (value !== undefined) setProp(node, key, value)
  for (const child of children) insert(node, child)
  return node as unknown as JSX.Element
}

export default Plugin.define({
  id: "model-favbar",
  async setup(context: Context) {
    // 语言：默认英文；显式配置优先（见 i18n.ts）。
    const t = translations[resolve_language((context.options as { language?: unknown } | undefined)?.language)]
    const [state, setState] = createSignal<State>({})
    const [busy, setBusy] = createSignal(false)
    const [settings, updateSettings] = context.storage.store<{ collapsed: boolean }>("settings", {
      initial: { collapsed: false },
    })
    let disposed = false
    let file: string | undefined

    const location = () => context.location ?? context.data.location.default()
    const catalog = () => context.data.location.model.list(location())
    const providers = () => context.data.location.provider.list(location()) ?? []
    const current = () => context.ui.model.current()
    const notify = (message: string) =>
      context.ui.toast.show({ title: t.toastTitle, message, variant: "warning", duration: 4000 })

    /** 切换收藏模型列表的折叠状态并持久化到插件 storage。 */
    async function toggleCollapsed() {
      if (disposed) return
      try {
        await updateSettings((draft) => {
          draft.collapsed = !draft.collapsed
        })
      } catch (error) {
        notify(t.saveFailed(error instanceof Error ? error.message : String(error)))
      }
    }

    /** 当前有效收藏：过滤掉目录里已不可用的模型，顺序与原生选择器 Favorites 分组一致。 */
    const rows = (): Row[] => {
      const preferences = state().preferences
      const models = catalog()
      if (!preferences || !models) return []
      return preferences.favorite
        .filter((ref) => models.some((model) => model.providerID === ref.providerID && model.id === ref.modelID))
        .map((ref, index) => ({
          ...ref,
          name: models.find((model) => model.providerID === ref.providerID && model.id === ref.modelID)!.name,
          provider: providers().find((provider) => provider.id === ref.providerID)?.name ?? ref.providerID,
          pickerIndex: index,
        }))
    }

    const commandIDs = () => new Set(context.keymap.commands().flatMap((command) => (command.id ? [command.id] : [])))
    const matched = (target: ModelRef) => sameModel(current(), target)

    /** 方案一：用内置“循环收藏模型”命令步进到目标，全程无弹窗。 */
    function switchByCycle(target: Row): boolean {
      const ids = commandIDs()
      if (!ids.has("model.cycle_favorite") || !ids.has("model.cycle_favorite_reverse")) return false
      const list = rows()
      const n = list.length
      const j = list.findIndex((row) => sameModel(row, target))
      if (n === 0 || j < 0) return false
      const selected = current()
      const i = selected ? list.findIndex((row) => sameModel(row, selected)) : -1
      if (i === j) return true
      // i<0 时正向第一次落到 favorites[0]，反向第一次落到 favorites[n-1]。
      const forward = i < 0 ? j + 1 : (j - i + n) % n
      const backward = i < 0 ? n - j : (i - j + n) % n
      const id = forward <= backward ? "model.cycle_favorite" : "model.cycle_favorite_reverse"
      const steps = Math.min(forward, backward)
      for (let step = 0; step < steps; step++) {
        context.keymap.dispatch(id)
        if (matched(target)) return true
      }
      return matched(target)
    }

    /** 方案二：驱动原生选择器（打开→定位→提交），无需用户二次点击。 */
    function switchByPicker(target: Row): boolean {
      const isPicker = () => context.keymap.mode.current() === "modal" && commandIDs().has("model.dialog.provider")
      const dispatch = (id: string) => {
        if (!commandIDs().has(id)) throw new Error(t.commandMissing(id))
        context.keymap.dispatch(id)
      }
      dispatch("model.list")
      if (!isPicker()) return false
      dispatch("dialog.select.home")
      for (let index = 0; index < target.pickerIndex; index++) {
        if (!isPicker()) return false
        dispatch("dialog.select.next")
      }
      dispatch("dialog.select.submit")
      // 选择后可能同步弹出 variant 对话框，直接关掉，避免二次操作。
      if (context.keymap.mode.current() === "modal") context.ui.dialog.clear()
      return matched(target)
    }

    /** 恢复该模型上次保存的 reasoning variant（若有）。 */
    function restoreVariant(target: ModelRef, preferences: Preferences | undefined) {
      const saved = preferences?.variant[`${target.providerID}/${target.modelID}`]
      const variants = context.ui.model.variant.list()
      const variant = saved && saved !== "default" && variants.includes(saved) ? saved : undefined
      context.ui.model.variant.set(variant)
    }

    async function select(target: Row) {
      if (busy() || disposed) return
      if (matched(target)) return
      if (context.keymap.mode.current() !== "base") {
        notify(t.dialogBusy)
        return
      }
      setBusy(true)
      try {
        const preferences = file ? await readPreferences(file).catch(() => undefined) : undefined
        let ok = false
        try {
          ok = switchByCycle(target)
        } catch {
          ok = false
        }
        if (!ok) {
          try {
            ok = switchByPicker(target)
          } catch (error) {
            notify(error instanceof Error ? error.message : t.switchFailed)
          }
        }
        if (ok) {
          restoreVariant(target, preferences)
          await refresh()
        } else {
          notify(t.switchFailed)
        }
      } finally {
        if (!disposed) setBusy(false)
      }
    }

    async function refresh() {
      if (!file || disposed) return
      try {
        const preferences = await readPreferences(file)
        if (!disposed) setState({ preferences })
      } catch {
        if (!disposed) setState({ error: t.readFailed })
      }
    }

    function openNative() {
      if (!busy() && context.keymap.mode.current() === "base") context.keymap.dispatch("model.list")
    }

    /** 侧边栏视图：可折叠标题 + 收藏行，当前模型以绿色 ● 标出。 */
    function render(): JSX.Element {
      const container = createElement("box")
      setProp(container, "id", "model-favbar.sidebar")
      setProp(container, "width", "100%")
      setProp(container, "flexDirection", "column")
      setProp(container, "marginTop", 1)
      insert(container, () => {
        const textColor = context.theme.text.base
        const muted = context.theme.text.muted
        // 当前模型使用主题的成功色（绿色）高亮
        const activeColor = context.theme.text.feedback.success.base
        const collapsed = settings.collapsed === true
        const list = rows()
        const selected = current()
        const status = state().error ?? (!state().preferences || catalog() === undefined ? t.loading : "ready")
        const text = (value: string, fg = textColor) => element("text", { fg, wrapMode: "none", overflow: "hidden" }, [value])
        // 点击标题行切换折叠状态，箭头指示当前是展开（▾）还是折叠（▸）
        const titleEntry = element("box", {
          id: "model-favbar.title",
          width: "100%",
          onMouseUp: (event: MouseEvent) => {
            if (event.button !== 0) return
            event.stopPropagation()
            void toggleCollapsed()
          },
        }, [text(`${collapsed ? "▸" : "▾"} ${busy() ? t.titleBusy : t.title}`, textColor)])
        if (collapsed) return [titleEntry]
        const open = element("box", {
          id: "model-favbar.open",
          width: "100%",
          onMouseUp: (event: MouseEvent) => {
            if (event.button !== 0 || busy()) return
            event.stopPropagation()
            openNative()
          },
        }, [text(t.openModels, muted)])
        return [
          titleEntry,
          ...(status !== "ready"
            ? [text(status, muted), open]
            : list.length === 0
              ? [text(t.emptyHint, muted), open]
              : list.map((row) => element("box", {
                id: `model-favbar.row.${encodeURIComponent(row.providerID)}/${encodeURIComponent(row.modelID)}`,
                width: "100%",
                flexDirection: "column",
                onMouseUp: (event: MouseEvent) => {
                  if (event.button !== 0 || busy()) return
                  event.stopPropagation()
                  void select(row)
                },
              }, [
                text(`${sameModel(selected, row) ? "●" : " "} ${row.name}`, sameModel(selected, row) ? activeColor : muted),
                text(`  ${row.provider}`, muted),
              ]))),
        ]
      })
      return container as unknown as JSX.Element
    }

    const unregister = context.ui.slot({ append: "sidebar.content", render })

    // 键盘备选：/favbar 或命令面板，弹出的列表同样单击即切。
    context.keymap.layer(() => ({
      commands: [{
        id: "model-favbar.select",
        title: t.commandTitle,
        group: t.dialogTitle,
        palette: true,
        slash: { name: "favbar" },
        enabled: () => !busy() && rows().length > 0,
        run: async () => {
          if (context.keymap.mode.current() !== "base") return
          const selected = current()
          const target = await context.ui.dialog.select({
            title: t.dialogTitle,
            current: selected ? { providerID: selected.providerID, modelID: selected.modelID } : undefined,
            options: rows().map((row) => ({
              title: row.name,
              description: row.provider,
              value: { providerID: row.providerID, modelID: row.modelID },
            })),
          })
          const row = target && rows().find((item) => sameModel(item, target))
          if (row && !disposed) await select(row)
        },
      }],
    }))

    // 轮询收藏文件，兼容 Windows 上的原子替换写入；只读不写。
    const timer = setInterval(() => void refresh(), 1000)
    timer.unref?.()
    try {
      file = await stateFile(context, t)
      await refresh()
    } catch {
      setState({ error: t.fileMissing })
    }

    return () => {
      disposed = true
      clearInterval(timer)
      unregister()
    }
  },
})
