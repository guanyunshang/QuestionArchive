# 问题档案馆 · QUESTION ARCHIVE

每一个问题，都值得被认真对待。

个人思考档案工具，以问题为中心组织观点、资料、手动记录的 AI 讨论和逐步修订的理解。V1.0 产品及设计基线见 [docs/PRD.md](docs/PRD.md) 和 [docs/DESIGN_SPEC.md](docs/DESIGN_SPEC.md)。

## 当前阶段

部署底座初始化。当前页面为建设中的品牌介绍页，尚未实现档案、编辑、存储、备份或导出功能。代码先保存到本地，验证后推送 GitHub，由 GitHub Actions 构建并发布到 GitHub Pages。

## 开发

本地工程目录：`D:/桌面/QuestionArchive`。该目录包含从 GitHub 获取的源代码、Git 历史和整理后的 V1.0 文档。先在本地修改和验证，再提交并推送。

整合前的桌面文档保存在 `.local-backups/original-documents-20261210/`，仅供本地核对，已从 Git 和网站产物中排除。

React + TypeScript + Vite。Node.js >= 22.12，CI 使用 Node.js 24。使用 pnpm 11.25.0 和锁文件保证安装一致。

```sh
cd D:/桌面/QuestionArchive
npx --yes pnpm@11.25.0 install --frozen-lockfile
# 已安装 pnpm 11.25.0 时，后续命令可直接执行：
pnpm dev
pnpm typecheck
pnpm build
pnpm preview
```

未单独安装 pnpm 时，可使用 `npx --yes pnpm@11.25.0 dev`、`npx --yes pnpm@11.25.0 build` 等等价命令。本地开发地址为 http://127.0.0.1:5173/QuestionArchive/ ，生产预览地址为 http://127.0.0.1:4173/QuestionArchive/ 。

## V1.0 产品边界

| 项目 | 决策 |
|---|---|
| 数据保存 | IndexedDB，本地优先，不自动跨设备同步 |
| 备份恢复 | 手动备份与恢复 |
| 编辑方式 | 问题、观点、资料、结论分区编辑 |
| AI 功能 | 手动记录对话，不接入 AI API |
| 导出 | Markdown、PDF、PNG |
| 后端 | 不建设登录或业务后端 |
| 部署 | GitHub 管理代码，GitHub Actions 构建，GitHub Pages 托管 |

当前只完成基础介绍页和部署；上述档案功能仍待分模块开发。清理浏览器站点数据可能造成数据丢失，产品应提供备份提醒。

## 部署到 GitHub Pages

- 源仓库：https://github.com/guanyunshang/QuestionArchive
- 先读取远程分支，确认仓库现有内容后再推送；禁止覆盖既有历史。
- 站点地址：https://guanyunshang.github.io/QuestionArchive/
- 仓库 Settings → Pages → Source 使用 GitHub Actions。
- 自动发布配置：`.github/workflows/pages.yml`；Node.js 24，pnpm 11.25.0，锁文件安装，输出 `dist`。
- 推送 `main` 自动构建、发布；`dev` 和面向 `main` 的 Pull Request 只执行构建检查，不发布预览站点。
- `vite.config.ts` 的 `base` 固定为 `/QuestionArchive/`。本地开发及预览也使用此路径。
- 后续 React Router 页面采用 HashRouter，例如 `/QuestionArchive/#/archives`，保证静态托管刷新可用；当前只有首页，没有实现档案路由。
- 回滚使用 `git revert` 撤销生产变更并推送 main，触发重新发布。不要 force-push 或重写共享历史。

## 文档

`docs/` 保存 V1.0 产品基线，并根据用户最新决定更新为 GitHub Pages 部署。本工程使用 pnpm 并提交锁文件；部署规则以本 README、docs/DEPLOYMENT.md 和 Pages workflow 为准。

- [PRD](docs/PRD.md)：产品范围与功能
- [DESIGN_SPEC](docs/DESIGN_SPEC.md)：视觉方向
- [DESIGN_TOKENS](docs/DESIGN_TOKENS.md)：设计变量
- [COMPONENT_SPEC](docs/COMPONENT_SPEC.md)：组件交互
- [PAGE_CONTENT](docs/PAGE_CONTENT.md)：页面文案
- [TECH_SPEC](docs/TECH_SPEC.md)：架构与数据模型
- [ACCEPTANCE](docs/ACCEPTANCE.md)：验收标准
- [DEPLOYMENT](docs/DEPLOYMENT.md)：GitHub Pages 部署
- [AGENTS](AGENTS.md)：编码代理规则

部署现状和未完成的验证见 [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md)。用户档案、附件、备份和密钥不得进入 Git 或部署产物。
