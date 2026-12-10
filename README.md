# 问题档案馆 · QUESTION ARCHIVE

每一个问题，都值得被认真对待。

个人思考档案工具，以问题为中心组织观点、资料、手动记录的 AI 讨论和逐步修订的理解。V1.0 产品及设计基线见 [docs/PRD.md](docs/PRD.md) 和 [docs/DESIGN_SPEC.md](docs/DESIGN_SPEC.md)。

## 当前阶段

部署底座初始化。当前页面为建设中的品牌介绍页，尚未实现档案、编辑、存储、备份或导出功能。先验证 GitHub → Vercel 链路，再按模块开发。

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

## 部署到 Vercel

- 源仓库：https://github.com/guanyunshang/QuestionArchive
- 先读取远程分支，确认仓库现有内容后再推送；禁止覆盖既有历史。
- Vercel 导入该仓库，Framework Preset 选择 Vite，Root Directory 使用仓库根目录。
- 安装：`npx --yes pnpm@11.25.0 install --frozen-lockfile`；构建：`npx --yes pnpm@11.25.0 run build`；输出：`dist`。显式固定 pnpm 版本，避免平台自带版本与锁文件不匹配。
- 配置见 `vercel.json`；生产分支设为 `main`，后续 `dev` 推送用于预览。
- 首次部署后验证首页、深层路径刷新、静态资源以及自动部署；建立第二个已验证版本后测试回滚。

## 文档

`docs/` 保留用户提供的 V1.0 产品基线。原始部署文档中的 npm 安装命令为初始化建议，本工程选择 pnpm 并提交锁文件；部署命令以本 README 和 vercel.json 为准。

部署现状和未完成的验证见 [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md)。用户档案、附件、备份和密钥不得进入 Git 或部署产物。
