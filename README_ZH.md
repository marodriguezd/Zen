# Zen - 正念呼吸与寒冷适应中心

<div align="center">
  <img src="public/assets/icon.svg" alt="Zen 标志" width="128" height="128">
  <h3>面向 Android、Windows、macOS 与 Linux 的开源多平台活力与呼吸套件</h3>

  [![Build & Release Android APK](https://github.com/marodriguezd/Zen/actions/workflows/android.yml/badge.svg)](https://github.com/marodriguezd/Zen/actions/workflows/android.yml)
  [![Build & Release Desktop](https://github.com/marodriguezd/Zen/actions/workflows/desktop.yml/badge.svg)](https://github.com/marodriguezd/Zen/actions/workflows/desktop.yml)
  [![最新版本](https://img.shields.io/github/v/release/marodriguezd/Zen?color=4ca1af&label=Release)](https://github.com/marodriguezd/Zen/releases/latest)
  [![Capacitor](https://img.shields.io/badge/Capacitor-9-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
  [![Tauri](https://img.shields.io/badge/Tauri-Desktop-24C8D8?logo=tauri&logoColor=white)](https://tauri.app/)
  [![许可证: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

  [概述](#概述) • [下载](#多平台下载-v115) • [功能](#主要功能) • [架构](#架构与技术栈) • [法律声明](#法律声明与商标免责) • [许可证](#许可证)

  [English](README.md) · [Español](README_ES.md) · [Deutsch](README_DE.md) · [Français](README_FR.md) · [Italiano](README_IT.md) · **中文**

  [安全政策](SECURITY.md) • [更新日志](CHANGELOG.md)
</div>

---

## 概述

**Zen v1.1.5** 是一款独立的、100% 自由开源的活力与健康应用，原生支持 **Android**、**Windows**、**macOS** 和 **Linux**。受 Wim Hof 方法、神圣几何与 432 Hz 和谐声学调音的启发，Zen 提供一个离线优先、零遥测的私密空间，集成了：

1. 🌬️ **[Bubble Breathing](https://github.com/marodriguezd/Bubble-Breathing)**：带有数层同心涟漪六边形的节奏性深呼吸、屏息开放式秒表、个人最佳成绩追踪与恢复呼吸。
2. 🧊 **[HydroCycle](https://github.com/marodriguezd/Hydrocicle)**：冷热对比疗法（冷热交替间隔）、冷水淋浴追踪与水温记录（°C / °F）。
3. ❄️ **20 天冷水淋浴挑战**：为期 4 周的渐进式寒冷适应方案（15 秒、30 秒、45 秒、60 秒），配有 432 Hz 颂钵音效与日历连续记录追踪。
4. 💪 **屏气俯卧撑测试**：在空肺屏息状态下测量肌肉耐力与氧气利用效率，计时器由 performance.now() 的增量驱动。
5. 📊 **活力与进度面板**：28 天日历热力图与月度坚持概览、10 枚可收集的六边形成就徽章（带实时进度条），以及离线 JSON 备份/恢复。

---

## 多平台下载 (v1.1.5)

所有主要平台的预编译原生二进制文件均由 GitHub Actions 自动构建并发布：

| 平台 | 软件包格式 | 直接下载链接 |
| :--- | :--- | :--- |
| **Android** | APK (Capacitor 9) | 👉 **[Download Zen-1.1.5.apk](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.apk)** |
| **macOS** | DMG (Apple Silicon & Intel) | 👉 **[Download Zen-1.1.5.dmg](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.dmg)** |
| **Windows** | MSI Installer | 👉 **[Download Zen-1.1.5.msi](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.msi)** |
| **Linux** | Universal AppImage | 👉 **[Download Zen-1.1.5.AppImage](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.AppImage)** |

> **校验**：每个产物都提供校验和。使用 `sha256sum -c SHA256SUMS-android.txt` 校验 Android 下载，使用 `sha256sum -c SHA256SUMS-desktop.txt` 校验桌面二进制文件。

## 截图

**桌面**

![主页](docs/assets/screenshot-desktop-home.png)

![呼吸](docs/assets/screenshot-desktop-breathing.png)

![冷水 / HydroCycle](docs/assets/screenshot-desktop-cold.png)

![挑战](docs/assets/screenshot-desktop-challenges.png)

![进度](docs/assets/screenshot-desktop-progress.png)

**Android**

![Android 上的呼吸](docs/assets/screenshot-mobile-breathing.png)

![Android 上的冷水](docs/assets/screenshot-mobile-cold.png)

![Android 上的挑战](docs/assets/screenshot-mobile-challenges.png)


---

## 主要功能

- **多平台与自适应布局**：
  - 布局可从移动触屏（安全区边距、5 标签底部导航、触觉反馈）适配到桌面超宽显示器（Navigation Rail、多列面板、可缩放的界面比例）。
- **神圣几何与 432 Hz 音景**：
  - 连续曲率的圆角六边形可视化器，带多环涟漪动画与实时阶段指示（`Inhale • Hold • Exhale`）。
  - 原生 Web Audio 合成器生成 432 Hz 西藏颂钵与冥想铃音，无需外部网络请求或音频资源文件。
- **多语言支持（6 种语言）**：
  - 英语 🇬🇧、西班牙语 🇪🇸、法语 🇫🇷、德语 🇩🇪、意大利语 🇮🇹 和简体中文 🇨🇳。
- **隐私与 100% 离线优先**：
  - 无云账户、零遥测、无第三方分析，并内置本地字体（Outfit）。完整的 JSON 导出/导入，让用户完全掌控自己的数据。
- **原生硬件集成**：
  - 自动屏幕常亮锁定（Android 上为 `KeepAwake` 插件 / 桌面上为通过 `set_keep_awake` 命令调用的 `keepawake` crate），防止在屏息与淋浴时屏幕变暗。
  - 硬件返回键路由，配有安全的退出确认弹窗，保护正在进行的计时器。

---

## 五标签套件架构

| 标签 | 功能 | 亮点 |
| :--- | :--- | :--- |
| **首页** | 概览与日常安排 | 综合每日连续记录、快速开始操作、日常清单与汇总指标。 |
| **深呼吸** | Bubble Breathing | 节奏性过度换气、空肺屏息秒表与 15 秒恢复呼吸。 |
| **冷热淋浴** | HydroCycle 与冷暴露 | 冷热间隔循环、自由冷水淋浴模式与 432 Hz 声学提示。 |
| **挑战** | 20 天挑战与俯卧撑 | 为期 4 周的寒冷适应日程与屏气俯卧撑计数器。 |
| **进度** | 活力面板 | 28 天热力图、10 枚六边形徽章与 JSON 备份/恢复。 |

---

## 法律声明与商标免责

- 独立项目：Zen 是一个独立的开源项目，**与 Wim Hof、Innerfire B.V. 或其任何子公司或关联公司没有任何隶属、关联、授权、背书或任何形式的官方联系**。
- 指示性合理使用：对“Wim Hof Method”、“Wim Hof”或相关术语的任何提及，仅出于描述性、信息性和历史性的指示性合理使用目的，用于描述传统的呼吸与寒冷暴露技术。
- 健康与安全提示：带屏息的深呼吸和极端寒冷暴露会产生强烈的生理效应。切勿在水中、驾驶时、站立时或操作机械时进行屏息或过度换气。切勿独自一人在开放水域进行冷水浸泡；如果感到头晕、麻木或不适，请离开寒冷环境并恢复正常呼吸。如果您患有心血管疾病、癫痫或处于孕期，请在练习前咨询医生。这些技术不构成医疗治疗。

---

## 架构与技术栈

- 单体仓库结构：由 PNPM Workspaces 管理。`Bubble-Breathing` 与 `Hydrocicle` 已 vendored 到仓库树内（自 2026 年 12 月起，此前为 git 子模块）：Zen 是唯一的活仓库，模块的独立仓库保留为 legacy。
- 一套共享的 React/Vite 层：`src/` 保持与平台无关。所有原生差异都位于小而明确的适配器 `src/platform/` 中（`runtime`、`storage`、`keepAwake`、`haptics`、`lifecycle`）。`src/services/nativeService.ts` 是其上的一层薄的向后兼容门面，没有重复的业务逻辑。
- Capacitor 9 Android：原生封装，在 `android/` 中生成标准的 Android Gradle 项目（`com.marodriguezd.zen`）。
- Tauri 桌面端（macOS / Windows / Linux）：围绕同一 Web 包的一层薄 Rust 外壳（`src-tauri/`），不捆绑 Chromium：由操作系统的 webview 渲染应用。安全的默认设置：`tauri.conf.json` 中的严格 CSP（与 Electron 时代的标头相同的策略）、最小能力集（仅 `core:default` + `os:default`）、恰好一个白名单桥接命令（`set_keep_awake`，严格布尔类型，在 `src/platform/tauri.ts` 中适配到相同的 `setKeepAwake` 契约）、导航锁定在捆绑的应用内（外部 `https://` 在操作系统浏览器中打开，其余一律拒绝）、发布构建在编译时不含 devtools，以及用于抑制显示器休眠的 `keepawake` crate（相当于 `powerSaveBlocker`）。由 Tauri 打包器打包为 DMG / MSI / AppImage（+ deb），带原生 `.icns` / `.ico` / PNG 图标。
- 自动化 CI/CD：[`android.yml`](.github/workflows/android.yml) 在 `ubuntu-latest` 上构建发布 APK；[`desktop.yml`](.github/workflows/desktop.yml) 在 `macos-latest` 上构建 DMG、在 `windows-latest` 上构建 MSI、在 `ubuntu-latest` 上构建 AppImage。无交叉编译。

### 平台兼容性矩阵

| 能力 | Android (Capacitor 9) | macOS (Tauri) | Windows (Tauri) | Linux (Tauri) | Web 备选 |
|---|---|---|---|---|---|
| App ID | `com.marodriguezd.zen` | `com.marodriguezd.zen` | `com.marodriguezd.zen` | `com.marodriguezd.zen` | n/a |
| 保持屏幕常亮 | KeepAwake plugin | `keepawake` crate via `set_keep_awake` command | `keepawake` crate via `set_keep_awake` command | `keepawake` crate via `set_keep_awake` command | Screen Wake Lock API |
| 触觉反馈 | `@capacitor/haptics` | 安全的空操作 | 安全的空操作 | 安全的空操作 | `navigator.vibrate` |
| 返回导航 | `App.backButton` → exit/modal | in-app React state | in-app React state | in-app React state | browser history |
| 存储 | `localStorage` (WebView) | `localStorage` (webview) | `localStorage` (webview) | `localStorage` (webview) | `localStorage` (+ memory fallback) |
| 音频 | Web Audio | Web Audio | Web Audio | Web Audio | Web Audio |
| 安全区 | `viewport-fit=cover` + `env()` | window chrome native | window chrome native | window chrome native | `env()` |
| 离线 | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline |
| 产物 | `Zen-<version>.apk` | `Zen-<version>.dmg` | `Zen-<version>.msi` | `Zen-<version>.AppImage` | `dist/` |

### 命令

```bash
pnpm dev              # web development (Vite)
pnpm build            # TypeScript + Vite production build → dist/
pnpm test             # functional suite (90 tests)
pnpm run test:platform # platform suite (28 tests: abstraction, Tauri, packaging, matrix)
pnpm run test:release # release suite (51 tests: metadata, security, icons, checksums, CI)
pnpm run gauntlet      # the full gate: format, lint, types, all three suites, validate, Rust (identical in CI)
pnpm run validate     # fail-fast packaging validator (targets, security, configs)
pnpm run icons        # regenerate native icons from public/assets/icon.png
pnpm run release:meta # print deterministic artifact names for package.json version
pnpm run checksums    # SHA-256 manifest for ./release (usage: pnpm run checksums -- <dir>)
pnpm run tauri:dev    # desktop development (Vite + Tauri shell)
pnpm run tauri:build  # desktop packaging for the current OS (Tauri bundler)
pnpm run dist:mac     # → DMG bundle (run on macOS; CI renames to Zen-<version>.dmg)
pnpm run dist:win     # → MSI bundle (run on Windows; CI renames to Zen-<version>.msi)
pnpm run dist:linux   # → AppImage + deb bundles (run on Linux)
pnpm run android:sync # build web + cap sync android
pnpm run android:build # assemble release APK via Gradle
```

### 发布流程（`v*` 标签）

1. 标签必须与版本一致：否则 `node scripts/release-meta.mjs --tag=v1.1.5` 会让 CI 失败（`package.json` 是唯一的事实来源）。
2. 每个作业都运行完整的门禁：`build` → 功能测试 (90) → 平台测试 (28) → 发布测试 (51) → `validate`。
3. `android.yml`（ubuntu）：同步 Capacitor、组装 APK，并写出 `Zen.apk` + `Zen-<version>.apk` + `SHA256SUMS-android.txt` + `manifest-android.json`。只有 `v*` 标签的运行会发布到 GitHub Releases（`v*` 标签需要 `ANDROID_KEYSTORE_BASE64` 密钥）；分支构建会将 APK 作为 CI 工作流产物上传用于测试，从不触及 Release。
4. `desktop.yml`：三个原生作业分别打包 DMG / MSI / AppImage，每个作业都有自己的工作流产物 `SHA256SUMS.txt` + `manifest.json`。在标签上，当 Windows 与 Linux 作业成功时 `release-desktop` 才会运行：`build-mac` 带有 `continue-on-error`，因此失败或始终拿不到运行器的 macOS 作业不会阻塞发布。该作业组装一个白名单载荷（`*.msi`、`*.AppImage`、`manifest-*.json`、`SHA256SUMS-desktop.txt`）；只有当 macOS 产物同时包含这两个文件时，`*.dmg` 与 `manifest-mac.json` 才会加入，否则发布说明会以 `--without=mac` 生成。两个工作流共享同一套防竞态策略（复用或创建，带覆盖上传回退，永不删除），且按平台划分的校验和与清单名称可防止并发发布相互覆盖。
5. 按平台校验下载：`sha256sum -c SHA256SUMS-android.txt`（APK）与 `sha256sum -c SHA256SUMS-desktop.txt`（桌面）。每条清单条目都记录版本、提交、平台、文件名、SHA-256、签名状态与构建时间戳。

### 签名：默认不签名，可选启用

在没有配置任何密钥时，所有产物都会**以未签名状态**构建和运行，CI 会为每个作业明确报告这一点。如需发布已签名的构建，请配置 [`docs/SIGNING.md`](docs/SIGNING.md) 中记录的密钥：

| 平台 | 密钥 | 缺失时的影响 |
|---|---|---|
| macOS | `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD` (+ `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` 用于公证) | 未签名的 DMG |
| Windows | `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD` | 未签名的 MSI（SmartScreen 会发出警告，属预期行为） |
| Android | `ANDROID_KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`（`v*` 标签必填） | 分支构建使用临时开发密钥库的 APK（从不发布） |
| Linux | 无 | AppImage 按设计不签名；请通过校验和验证 |

### 品牌资源的唯一来源

`public/assets/icon.png`（512×512）是唯一权威的图稿。`pnpm run icons` 会确定性地生成 `build/icon.icns`（macOS）、`build/icon.ico`（Windows，7 种尺寸）和 `build/icons/` PNG 集（Linux）。Android 自适应启动器图标位于 `android/app/src/main/res/mipmap-*/`。

### 离线保证

Outfit（可变字重 100–900，latin + latin-ext）捆绑在 `src/assets/fonts/` 中，并以相对 URL 输出到 `dist/assets/`，因此每个目标在没有网络的情况下都能完全一致地渲染。不再有任何远程样式表。`--zen-font-family` 中的系统字体栈是确定性的备选。

### 限制

- 发布产物为**未签名**状态，除非配置了 [`docs/SIGNING.md`](docs/SIGNING.md) 中的密钥。
- 本仓库不包含**任何生产签名凭据**（由测试 `R17`/`R18` 强制保证）。一个历史开发密钥库已在不重写历史的情况下从版本控制中移除（见 [`docs/SIGNING.md`](docs/SIGNING.md)）；切勿将其用于生产。
- Windows MSI 需要运行器上装有 WiX 工具链（CI 中自动处理；本地 Windows 构建需要安装 WiX）。
- 未签名的 macOS DMG 首次启动时需要右键 → 打开（Gatekeeper）。

---

## 本地开发

### 前置要求
- [Node.js](https://nodejs.org/) (v24)
- [pnpm](https://pnpm.io/) (v11)

### 克隆与运行
```bash
git clone https://github.com/marodriguezd/Zen.git
cd Zen
pnpm install
pnpm test
pnpm dev
```

最后一个命令会在 http://localhost:5173 提供该应用。

---

## 许可证

本项目是自由开源软件，依据 [GNU General Public License v3.0 only](LICENSE)（GPL-3.0-only）发布。vendored 的 Bubble-Breathing 与 Hydrocicle 模块保留其各自的 Apache-2.0 许可证（见 `THIRD-PARTY-NOTICES.md`）。
