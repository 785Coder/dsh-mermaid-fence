# dsh-mermaid-fence

[English](./README.md) | 简体中文

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Web 对话中，把 ```` ```mermaid ```` 和 ```` ```mmd ```` 围栏**就地**渲染成内联 SVG 图表——不是追加到回合末尾。

## 安装

从 GitHub 安装：

```bash
dsh plugin --profile web add github:785Coder/dsh-mermaid-fence
```

从本地克隆安装：

```bash
git clone git@github.com:785Coder/dsh-mermaid-fence.git
dsh plugin --profile web add ./dsh-mermaid-fence
```

或者通过图形界面：**Plugins** → **Add plugin** → 选择目录。

首次安装后需重启一次 `dsh web`（客户端模块图在进程启动时合成），然后刷新浏览器页面。

### 环境要求

| 项 | 版本 |
|---|---|
| DSH | ≥ 0.2.2-rc.2 |
| Node | ≥ 22 |

## 使用

在助手回复中包含 Mermaid 围栏：

````markdown
```mermaid
graph TD
  A[开始] --> B{判断}
  B -->|是| C[结束]
  B -->|否| B
```
````

流式输出期间显示原始代码块；消息落定后，围栏被替换为渲染好的图表。

`mermaid` 和 `mmd` 两个语言标识都已被占用。

### 支持的图表类型

Mermaid 12 的全部图表类型均可用——流程图（flowchart）、时序图（sequence）、类图（class）、状态图（state）、ER 图、甘特图（gantt）、饼图（pie）、思维导图（mindmap）、时间线（timeline）、Git 图、用户旅程（journey）、象限图（quadrant）、需求图（requirement）、C4、桑基图（sankey）、XY 图（xychart）、块图（block）、数据包图（packet）、看板（kanban）、架构图（architecture）、雷达图（radar）、矩形树图（treemap）。

## 工作原理

| 半 | 文件 | 职责 |
|---|---|---|
| Host | `index.js` | 在 `GET /api/mermaid-fence/engine.js` 提供预打包的 Mermaid 引擎（gzip，不可变缓存） |
| Client | `client.js` | 向 `conversation.chat.markdown.fence` 注册 `mermaid` / `mmd` 语言层 |

引擎**懒加载**：没有任何图表的页面永远不会下载它。5.2 MB 的原始包 gzip 后为 1.5 MB，首个图表之后永久缓存。

渲染**完全在客户端完成**。Host 半只是一个静态文件服务器；由 Mermaid 在浏览器中解析围栏并生成 SVG。

### 生效范围

只有**助手回复**（以及任何通过 `MarkdownText` 渲染 Markdown 的内容）才会出图。**用户消息**由 `UserText` 按纯文本渲染，所以你输入的 Mermaid 围栏仍是代码块。思考块共用同一个围栏槽位，会正常渲染。

## 行为

| 情况 | 结果 |
|---|---|
| 流式输出中 | 显示原始代码块（半截图表是非法语法） |
| 落定且语法合法 | 渲染 SVG 图表 |
| 落定但语法非法 | 红色错误行：错误信息 + 源码，仍可选中和复制 |
| 围栏超过 500 行 / 25 000 字符 | 显示提示，不渲染（这种规模的图表会卡死页面） |
| 切换主题 | 图表按新配色重新渲染 |

## 安全

引擎以 `securityLevel: 'strict'` 运行，生成的 SVG 在进入 DOM 之前会经过 DOMPurify 清洗。图表属于模型输出，一律视为不可信内容。

## 开发

```bash
# 为指定的 Mermaid 版本重建 vendor 引擎
./scripts/build-vendor.sh 12.3.0

# 或者通过 npm
npm run build:vendor -- 12.3.0
```

该脚本把 `mermaid` 重新打包成一个自包含的 IIFE，显式赋值 `globalThis.__dshMermaid`，并在旁边写一份预压缩的 `.gz`。Host 半优先返回 gzip 副本，客户端不接受 gzip 时回退到原始文件。

> **不要**使用 esbuild 的 `--global-name`：它会把模块命名空间包成 `{ default: … }`，浏览器半读到的就是 `undefined` 而不是 Mermaid 对象。请在入口文件中显式赋值全局变量。

引擎以 `Cache-Control: immutable` 提供，但 Host 半的字节缓存按文件 `mtime` 失效——所以重建 `vendor/` 后只需刷新页面即可生效，无需重启 `dsh web`。

## 已知限制

- **整个引擎只有一个请求。** Mermaid 通过动态 `import()` 懒加载各图表类型；IIFE 格式会把它们全部内联，因此所有图表类型都塞进这 5.2 MB 的单一文件里。要拆分需要通配符 Host 路由，而 fetch 注册表不提供该能力。
- **没有导出功能。** 目前没有 PNG/SVG 下载操作。
- **仅助手回复生效。** 见[生效范围](#生效范围)。

## 许可证

[MIT](./LICENSE) © 2026 785Coder

打包了 [Mermaid](https://github.com/mermaid-js/mermaid)（MIT）及其依赖。内置的许可证声明见 `vendor/mermaid.js`。

## 分支保护与合并策略

`main` 已开启保护，所有变更都必须通过 Pull Request 合入。

### `main` 上的强制规则

| 规则 | 设置 | 效果 |
|---|---|---|
| 必须走 PR | ✅ | 无法直接推送到 `main` |
| 必须通过状态检查 | `Verify (Node 22)`、`Verify (Node 24)` | 两个 CI 任务都必须通过 |
| 分支必须是最新的 | ✅ | 分支落后于 `main` 时，需先变基才能合并 |
| 必须解决对话 | ✅ | 每条审查评论都必须标记为已解决 |
| 过期审查失效 | ✅ | 新提交会使先前的批准失效 |
| 允许强制推送 | ❌ | `git push --force` 会被拒绝 |
| 允许删除分支 | ❌ | `main` 无法被删除 |
| 管理员强制 | ⚠️ 关闭 | 维护者可绕过，GitHub 会记录每次绕过 |

### 合并策略

| 方式 | 允许 | 理由 |
|---|---|---|
| **Squash merge**（压缩合并） | ✅ | 默认方式——每个 PR 对应一个提交 |
| **Rebase merge**（变基合并） | ✅ | 用于每个提交都值得保留的系列改动 |
| **Merge commit**（合并提交） | ❌ | 保持线性历史，不产生菱形图 |
| **合并后删分支** | ✅ | 自动删除源分支 |
| **自动合并** | ✅ | 必需检查通过后自动合并 |

### 提交信息

采用 [Conventional Commits](https://www.conventionalcommits.org/) 规范：

```
<type>(<scope>): <subject>
```

类型：`feat`、`fix`、`docs`、`refactor`、`test`、`chore`、`perf`、`ci`。

## 贡献

欢迎贡献。开发环境搭建和 PR 检查清单见 [CONTRIBUTING.md](./CONTRIBUTING.md)，社区行为规范见 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)。

- **安全问题** —— 请私下报告，见 [SECURITY.md](./SECURITY.md)。
- **缺陷与功能请求** —— 使用 [Issue 模板](https://github.com/785Coder/dsh-mermaid-fence/issues/new/choose)。
