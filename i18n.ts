/**
 * 国际化模块
 *
 * [输入]: 插件 options.language（"zh" | "en" | "auto"，默认英文）
 * [输出]: 当前语言与翻译表
 * [定位]: 被 tui.ts 使用
 */
// ============================================================================
// 语言类型
// ============================================================================
export type Language = "zh" | "en"

export type Translation = {
    // 错误信息
    dataMalformed: string
    stateDirMissing: string
    readFailed: string
    fileMissing: string
    commandMissing: (id: string) => string
    switchFailed: string
    // 提示
    toastTitle: string
    dialogBusy: string
    saveFailed: (message: string) => string
    // 侧边栏界面
    title: string
    titleBusy: string
    loading: string
    emptyHint: string
    openModels: string
    // 命令与对话框
    commandTitle: string
    dialogTitle: string
}

// ============================================================================
// 语言检测
// ============================================================================
/**
 * 检测用户系统语言（仅在 language: "auto" 时使用）
 * 优先使用 Intl API，回退到环境变量，默认英文
 */
function detect_language(): Language {
    // 1. 优先使用 Intl API（更可靠）
    try {
        const intlLocale = Intl.DateTimeFormat().resolvedOptions().locale
        if (intlLocale.startsWith("zh"))
            return "zh"
    }
    catch {
        // Intl API 不可用，继续尝试环境变量
    }
    // 2. 回退到环境变量
    const lang = process.env.LANG || process.env.LC_ALL || process.env.LANGUAGE || ""
    if (lang.startsWith("zh"))
        return "zh"
    // 3. 默认英文
    return "en"
}

/**
 * 解析最终语言：默认英文；显式配置 "zh" / "en" 优先；"auto" 跟随系统语言。
 * @param option 插件 options.language
 */
export function resolve_language(option: unknown): Language {
    if (option === "zh" || option === "en")
        return option
    if (option === "auto")
        return detect_language()
    return "en"
}

// ============================================================================
// 翻译定义
// ============================================================================
export const translations: Record<Language, Translation> = {
    zh: {
        // 错误信息
        dataMalformed: "收藏数据格式不正确",
        stateDirMissing: "无法定位 OpenCode state 目录",
        readFailed: "无法读取收藏数据",
        fileMissing: "无法定位收藏数据文件",
        commandMissing: (id) => `选择器命令不可用：${id}`,
        switchFailed: "未能切换到该模型，请改用 /models 手动选择。",
        // 提示
        toastTitle: "收藏模型",
        dialogBusy: "请先关闭当前弹窗，再点击收藏模型。",
        saveFailed: (message) => `无法保存折叠状态：${message}`,
        // 侧边栏界面
        title: "★ 收藏模型",
        titleBusy: "★ 收藏模型 · 切换中…",
        loading: "加载中…",
        emptyHint: "暂无收藏：/models 中按 Ctrl+F",
        openModels: "打开 /models",
        // 命令与对话框
        commandTitle: "切换收藏模型",
        dialogTitle: "收藏模型",
    },
    en: {
        // 错误信息
        dataMalformed: "Favorite data is malformed",
        stateDirMissing: "Cannot locate the OpenCode state directory",
        readFailed: "Cannot read favorite data",
        fileMissing: "Cannot locate the favorites data file",
        commandMissing: (id) => `Picker command unavailable: ${id}`,
        switchFailed: "Could not switch to this model. Use /models instead.",
        // 提示
        toastTitle: "Favorite models",
        dialogBusy: "Close the current dialog before clicking a favorite model.",
        saveFailed: (message) => `Could not save the folded state: ${message}`,
        // 侧边栏界面
        title: "★ Favorite models",
        titleBusy: "★ Favorite models · Switching…",
        loading: "Loading…",
        emptyHint: "No favorites yet: press Ctrl+F in /models",
        openModels: "Open /models",
        // 命令与对话框
        commandTitle: "Switch favorite model",
        dialogTitle: "Favorite models",
    },
}
