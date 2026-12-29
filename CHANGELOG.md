# Changelog

## 0.1.15 (2026-12-29)

- 扩展兼容范围，新增 Cordis 4.3.1-alpha.1、DSH 0.4.1-alpha.1。
- Add Cordis 4.3.1-alpha.1, DSH 0.4.1-alpha.1 to the supported version ranges.

## 0.1.14 (2026-12-26)

- 续跑通知来源的类型扩展改用 LLM 公开类型入口。
- Register the continuation notice source through the public LLM types entry.
- 兼容目标：DSH 0.4.0-rc.1。保留已有版本范围，验证待完成。
- Compatibility target: DSH 0.4.0-rc.1. Existing version ranges remain; validation is pending.

## 0.1.13 (2026-12-26)

- 安装清单增加对 DSH 0.4.0-alpha.2、Cordis 4.2.2-alpha.4 的支持，原有版本范围保持不变。
- The manifest adds support for DSH 0.4.0-alpha.2, Cordis 4.2.2-alpha.4 and retains the previous version ranges.

## 0.1.12 (2026-12-23)

- 插件安装清单新增 Cordis 4.2.2-alpha.3，保留原版本范围。
- The plugin manifest now accepts Cordis 4.2.2-alpha.3. Previous version ranges remain in the manifest.

## 0.1.11 (2026-12-23)

- 插件安装清单新增 DSH 0.4.0-alpha.1、Cordis 4.2.2-alpha.1，保留原版本范围。
- The plugin manifest now accepts DSH 0.4.0-alpha.1, Cordis 4.2.2-alpha.1. Previous version ranges remain in the manifest.

## 0.1.9 (2026-11-02)

- Generate both advertised TypeScript declaration entries from annotated Host and Client source using TypeScript; preserve runtime continuation behavior and existing public export paths.
- 从已标注的宿主与客户端源码生成公开声明文件，保留现有导出路径和回合续接行为。

## 0.1.8 (2026-10-25)

- Pin Zod 4.6.7 to include the oversized-collection validation fix (GHSA-mrhx-c7xc-m3w5); preserve existing plugin behavior and settings.
- 固定 Zod 4.6.7，包含超大集合校验的资源消耗修复；保留原有插件行为和设置。

## 0.1.7 (2026-10-07)

- 缩小图标绘制内容约三分之一，增加方框内的留白。
- Reduce icon artwork by one third with a centered, padded viewBox.

## 0.1.6 (2026-10-07)

- 为插件列表提供中英文名称与说明，并发布独立的 SVG 图标。
- Publish English and Chinese plugin display metadata and a dedicated SVG icon.

## 0.1.5

- Align maintenance lockfiles and peer versions with the DSH 0.2 runtime.

## 0.1.4

- Update DSH compatibility requirements and interfaces for 0.2.1-alpha.1.

## 0.1.3 — 2026-10-03

- Keep both Typert `schema` and `create()` readers compatible with DSH 0.1.5 and 0.1.6; validate request and result with the same schemas.
