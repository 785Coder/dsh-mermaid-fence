# dsh-mermaid-fence

[English](./README.md) | 简体中文

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的 Web 对话里，Mermaid 代码块（`mermaid` 或 `mmd`）会直接渲染成 SVG 图表，留在原本的位置，而不是被挪到回复末尾。

## 安装

从 GitHub 安装：

```bash
dsh plugin --profile web add github:785Coder/dsh-mermaid-fence
```

或者先克隆到本地再装：

```bash
git clone git@github.com:785Coder/dsh-mermaid-fence.git
dsh plugin --profile web add ./dsh-mermaid-fence
```

也可以走图形界面：**Plugins** → **Add plugin**，选择目录即可。

首次安装后需要重启一次 `dsh web`（客户端模块在进程启动时组装），然后刷新浏览器页面。

### 环境要求

| 项目 | 版本 |
|---|---|
| DSH | ≥ 0.2.2-rc.2 |
| Node | ≥ 22 |

## 使用

在助手回复里写一个 Mermaid 代码块：

````markdown
```mermaid
graph TD
  A[开始] --> B{判断}
  B -->|是| C[结束]
  B -->|否| B
```
````

流式输出时显示原始代码块；消息结束后自动换成渲染好的图表。

`mermaid` 和 `mmd` 两种语言标识都支持。

### 支持的图表类型

Mermaid 12 的所有图表类型都能用，包括流程图、时序图、类图、状态图、ER 图、甘特图、饼图、思维导图、时间线、Git 图、用户旅程、象限图、需求图、C4、桑基图、XY 图、块图、数据包图、看板、架构图、雷达图和矩形树图。

## 工作原理

| 部分 | 文件 | 职责 |
|---|---|---|
| Host | `index.js` | 通过 `GET /api/mermaid-fence/engine.js` 发送打包好的 Mermaid 引擎（gzip，永久缓存） |
| Client | `client.js` | 向 `conversation.chat.markdown.fence` 注册 `mermaid` / `mmd` 语言层 |

引擎是**懒加载**的：页面上没有图表就不会下载。原始文件 5.2 MB，gzip 后 1.5 MB，首次渲染图表后由浏览器永久缓存。

渲染**完全在浏览器里完成**。Host 只负责发送文件，解析代码块和生成 SVG 都靠浏览器里的 Mermaid。

### 生效范围

只有**助手回复**（以及其它通过 `MarkdownText` 渲染的 Markdown）会出图。**用户消息**走 `UserText`，按纯文本渲染，所以你打进去的 Mermaid 代码块不会变成图。思考内容走同一个槽位，会正常渲染。

## 行为

| 情况 | 结果 |
|---|---|
| 流式输出中 | 显示原始代码块（不完整的图表是无效语法） |
| 消息结束，语法正确 | 渲染成 SVG 图表 |
| 消息结束，语法错误 | 红色错误提示：错误信息 + 源码，仍可选中复制 |
| 代码块超过 500 行或 25 000 字符 | 显示提示，不渲染（这么大的图表会卡死页面） |
| 切换主题 | 图表按新配色重新渲染 |

## 安全

引擎以 `securityLevel: 'strict'` 运行，生成的 SVG 在进入 DOM 之前会经过 DOMPurify 清洗。图表来自模型输出，一律按不可信内容处理。

## 开发

```bash
# 为指定的 Mermaid 版本重建 vendor 引擎
./scripts/build-vendor.sh 12.3.0

# 或者用 npm
npm run build:vendor -- 12.3.0
```

脚本会把 `mermaid` 重新打包成一个自包含的 IIFE，显式赋值 `globalThis.__dshMermaid`，同时在旁边生成一份预压缩的 `.gz`。Host 优先发送 gzip 版本，客户端不支持 gzip 时回退到原始文件。

> **不要**用 esbuild 的 `--global-name`：它会把模块命名空间包成 `{ default: … }`，浏览器端读到的就是 `undefined` 而不是 Mermaid 对象。在入口文件里显式赋值即可。

引擎响应带 `Cache-Control: immutable`，但 Host 的字节缓存按文件修改时间判断失效——所以重建 `vendor/` 后刷新页面就能生效，不用重启 `dsh web`。

## 已知限制

- **整个引擎只有一个请求。** Mermaid 通过动态 `import()` 懒加载各种图表类型，IIFE 格式会把它们全部内联，所以所有图表类型都塞进这 5.2 MB 的单个文件里。要拆分需要通配符 Host 路由，而 fetch 注册表不提供。
- **没有导出功能。** 暂时没有 PNG/SVG 下载按钮。
- **只在助手回复里生效。** 见[生效范围](#生效范围)。

## 贡献

欢迎参与。开发环境和 PR 检查清单见 [CONTRIBUTING.md](./CONTRIBUTING.md)，社区规范见 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)。

- **安全问题** —— 请私下报告，见 [SECURITY.md](./SECURITY.md)。
- **缺陷和功能建议** —— 使用 [Issue 模板](https://github.com/785Coder/dsh-mermaid-fence/issues/new/choose)。

## 许可证

[MIT](./LICENSE) © 2026 785Coder

本项目打包了 [Mermaid](https://github.com/mermaid-js/mermaid)（MIT）及其依赖，许可证声明见 `vendor/mermaid.js`。
