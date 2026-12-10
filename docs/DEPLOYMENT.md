# QUESTION ARCHIVE — DEPLOYMENT V1.0

2026-12-10 用户更新：代码先保存在本地，再推送 GitHub；网站使用 GitHub Pages 托管。

## 平台与分支

- 本地工程：D:/桌面/QuestionArchive。先下载 GitHub 最新代码，与已有说明文档整合；本地验证后提交，再推送远程仓库。
- GitHub：https://github.com/guanyunshang/QuestionArchive ，保存源代码、提交和版本。
- GitHub Actions：安装锁定依赖、检查 TypeScript、生产构建、上传并发布 dist。
- GitHub Pages：https://guanyunshang.github.io/QuestionArchive/ 。
- IndexedDB：保存浏览器内个人档案数据，不进入代码仓库或构建产物。
- main：生产分支，构建成功后自动发布。
- dev：日常开发分支，自动构建检查，不发布独立预览地址。
- 功能分支从 dev 建立；本地验证后提交，合并 main 发布。

## 构建和发布

Node.js 24，pnpm 11.25.0，React + TypeScript + Vite。

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm preview
```

Vite base 为 `/QuestionArchive/`，本地预览访问 http://127.0.0.1:4173/QuestionArchive/ 。静态资源和首页链接必须使用该前缀。

仓库 Settings → Pages → Build and deployment → Source 选择 GitHub Actions。工作流 `.github/workflows/pages.yml` 响应 main/dev 推送、面向 main 的 Pull Request 和手动触发。仅 main 可发布。

工作流默认仅授予 contents:read，部署任务单独获得 pages:write 与 id-token:write；发布产物仅包含 dist。构建依赖版本由锁文件固定，外部 Actions 使用提交 SHA 固定。

## 路由

GitHub Pages 不提供应用级 SPA rewrite。后续 React Router 使用 HashRouter，链接形如 `/QuestionArchive/#/archives`，刷新由静态首页接管。不得假定 `/QuestionArchive/archives` 返回首页。

当前只有品牌介绍页，尚未实现产品路由。页面内 `#about` 为介绍段落锚点，未来引入 HashRouter 时相应调整。

## 验证与回滚

每次发布检查 Actions 状态、线上首页、CSS/JS/favicon、子路径和移动端布局。自动构建失败时不进入部署任务。

共享提交使用 `git revert <commit-id>` 回撤，并推送 main 重新构建发布；必要时撤销该回撤恢复版本。禁止强推 main、删除远程分支或重写共享历史。回滚演练只能基于已验证提交执行，未经实际验证不得声明通过。

代码回撤与用户数据恢复相互独立。普通发布不得删除 IndexedDB；数据库变更必须提供迁移；用户备份和附件不得进入仓库或公开站点。

## 参考

- https://vite.dev/guide/static-deploy.html#github-pages
- https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
