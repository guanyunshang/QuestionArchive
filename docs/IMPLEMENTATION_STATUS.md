# 开发与部署状态

日期：2026-12-10（Asia/Shanghai）。

## 已完成

- 本地工程目录更新为 D:/桌面/QuestionArchive；origin 为 https://github.com/guanyunshang/QuestionArchive.git。最新源码已重新从 GitHub 克隆，并与桌面原始说明文档整合。
- GitHub 现有登录凭据可读写仓库；main/dev 已推送初始化工程。
- React / TypeScript / Vite 最小品牌介绍页；页面明确标注正在建设。
- 根据用户最新要求采用 GitHub Pages，统一 README、AGENTS.md、部署文档和验收命令；无其他托管平台配置。
- 通过 GitHub API 成功启用 Pages（HTTP 201），发布来源为 workflow。
- GitHub Pages 已发布：https://guanyunshang.github.io/QuestionArchive/ 。
- Vite base 与首页链接适配 /QuestionArchive/，未来产品路由使用 HashRouter。
- Pages 工作流：main 构建并发布；dev 和 PR 只构建检查。

## 验证

- `pnpm run build`：PASS，TypeScript 检查与 Vite 生产构建通过。
- 构建后 JS、CSS、favicon 路径均包含 /QuestionArchive/。
- 原基础页已在本地 Edge 检查 1440、768、390、360px，无横向溢出或页面运行错误。
- 改为 Pages 路径后再验证 1440、360px：PASS；首页链接、刷新、favicon、JS/CSS 子路径及控制台检查通过。
- GitHub Actions dev 构建：PASS，运行 48581019822。
- GitHub Actions main 首次发布：PASS，手动触发运行 48581582594，提交 16be11f。
- GitHub Actions 后续自动构建与发布：PASS，提交 b07153c，main 运行 48582443330、dev 运行 48582468425。
- 线上 Edge 验证：PASS，HTTPS 首页返回 200；JS/CSS/favicon、首页链接、刷新、1440/360px 布局及控制台检查通过。
- 回滚演练：尚未执行。

## 范围

V1.0 的档案管理、IndexedDB、编辑器、搜索、导出、备份等尚未实现。当前为部署底座，不属于完整产品功能验收通过。两个原 ChatGPT 分享链接仍未能读取，需求依据为本地 V1.0 文档及用户最新要求。
