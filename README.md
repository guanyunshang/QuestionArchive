# 问题档案馆 · QUESTION ARCHIVE

每一个问题，都值得被认真对待。

个人思考档案工具，以问题为中心组织观点、资料、手动记录的 AI 讨论和逐步修订的理解。V1.0 产品及设计基线见 [docs/PRD.md](docs/PRD.md) 和 [docs/DESIGN_SPEC.md](docs/DESIGN_SPEC.md)。

## 当前阶段

部署底座初始化。当前页面为建设中的品牌介绍页，尚未实现档案、编辑、存储、备份或导出功能。代码先保存到本地，验证后推送 GitHub，由 GitHub Actions 构建并发布到 GitHub Pages。

## 开发

React + TypeScript + Vite。Node.js >= 22.12。当前环境提供 pnpm，使用 pnpm 锁文件保证安装一致；package.json 中的脚本仍可用 npm 执行。

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
pnpm typecheck
pnpm build
pnpm preview
```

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

部署现状和未完成的验证见 [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md)。用户档案、附件、备份和密钥不得进入 Git 或部署产物。
