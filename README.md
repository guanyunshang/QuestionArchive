# 问题档案馆 · QUESTION ARCHIVE

每一个问题，都值得被认真对待。

个人思考档案工具，以问题为中心组织观点、资料、手动记录的 AI 讨论和逐步修订的理解。V1.0 产品及设计基线见 [docs/PRD.md](docs/PRD.md) 和 [docs/DESIGN_SPEC.md](docs/DESIGN_SPEC.md)。

## 当前阶段

V1.0 第一轮产品实现：九个页面、问题档案生命周期、独立富文本模块、资料附件、观点与 AI 对话、结论历史、灵感整理、真实数据洞察、Markdown/PDF/PNG 导出及 ZIP 备份恢复。代码先保存到本地，验证后推送 GitHub，由 GitHub Actions 构建并发布到 GitHub Pages。验收证据与已知边界见 [TEST_REPORT](docs/TEST_REPORT.md)。

## 开发

本地工程目录：`D:/桌面/QuestionArchive`。该目录包含从 GitHub 获取的源代码、Git 历史和整理后的 V1.0 文档。先在本地修改和验证，再提交并推送。

整合前的桌面文档保存在 `.local-backups/original-documents-20261210/`，仅供本地核对，已从 Git 和网站产物中排除。

React + TypeScript + Vite。推荐 Node.js 24.15+ LTS（当前验证环境为 24.22.3），兼容版本见 package.json 的 engines；CI 使用 Node.js 24。使用 pnpm 11.25.0 和锁文件保证安装一致。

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

| 项目     | 决策                                                    |
| -------- | ------------------------------------------------------- |
| 数据保存 | IndexedDB，本地优先，不自动跨设备同步                   |
| 备份恢复 | 手动备份与恢复                                          |
| 编辑方式 | 问题、观点、资料、结论分区编辑                          |
| AI 功能  | 手动记录对话，不接入 AI API                             |
| 导出     | Markdown、PDF、PNG                                      |
| 后端     | 不建设登录或业务后端                                    |
| 部署     | GitHub 管理代码，GitHub Actions 构建，GitHub Pages 托管 |

清理浏览器站点数据可能造成数据丢失，请定期在“数据备份”页面导出完整 ZIP。背景、最初想法和后续思考支持约 800ms 自动保存；其他独立记录通过保存按钮确认，结论主动保存时创建新版本。未提交的分区草稿仅保存在当前标签页的 sessionStorage，供刷新恢复，不代替正式备份。

## 验证与测试

```sh
pnpm typecheck
pnpm test
npm run build
pnpm test:e2e
pnpm test:failures
```

浏览器测试会自动启动本地生产预览，并在隔离的临时浏览器上下文中创建测试数据，不读取真实用户档案。Windows 默认使用已安装的 Edge；其他平台先执行 `pnpm exec playwright install chromium`。测试下载与截图存于被 Git 忽略的 test-results/。GitHub Actions 运行构建和数据安全测试。

单个资料附件上限 20 MB，编辑器内图片上限 5 MB。恢复备份输入上限 100 MB，解压总量上限 250 MB，用于保护浏览器内存。合并导入保留本地同 ID 整份档案，分类/标签按名称合并，其他 ID 或展示编号冲突会安全重映射。

PDF 随产品提供静态 400 字重 Noto Sans SC 并完整嵌入，保证中文实际渲染正确；许可证位于 public/fonts/OFL-NotoSansSC.txt。PDF 体积因此较大，稀有缺字使用 Unicode 码点标识。页面字体来自本地 @fontsource 包；无需请求第三方字体服务。PNG 使用独立 Canvas 排版，支持四模板与三比例。

## 部署到 GitHub Pages

- 源仓库：https://github.com/guanyunshang/QuestionArchive
- 先读取远程分支，确认仓库现有内容后再推送；禁止覆盖既有历史。
- 站点地址：https://guanyunshang.github.io/QuestionArchive/
- 仓库 Settings → Pages → Source 使用 GitHub Actions。
- 自动发布配置：`.github/workflows/pages.yml`；Node.js 24，pnpm 11.25.0，锁文件安装，输出 `dist`。
- 推送 `main` 自动构建、发布；`dev` 和面向 `main` 的 Pull Request 只执行构建检查，不发布预览站点。
- `vite.config.ts` 的 `base` 固定为 `/QuestionArchive/`。本地开发及预览也使用此路径。
- React Router 已采用 HashRouter，例如 `/QuestionArchive/#/archives`，静态托管刷新可用。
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
