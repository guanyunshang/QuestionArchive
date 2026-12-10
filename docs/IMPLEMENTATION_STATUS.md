# 开发与部署状态

日期：2026-12-10（Asia/Shanghai）。

## 本地准备

- 已阅读用户提供的 V1.0 文档。
- 原工作目录只有未提交的空 Git 仓库，无用户代码被覆盖。
- 本地 origin 已设置为 https://github.com/guanyunshang/QuestionArchive.git。
- 已编写 React / TypeScript / Vite 最小品牌页面及 Vercel 构建、SPA 路由回退配置。
- 页面明确标注正在建设，不提供虚构的档案或统计。
- 使用系统字体回退，无第三方字体请求。
- 包管理器采用当前环境可用的 pnpm；版本和依赖通过 package.json 与 pnpm-lock.yaml 锁定。

## 尚未完成

- GitHub 远程读取：默认协议连接重置；使用 HTTP/1.1 重试成功，确认原远程为空仓库。
- GitHub Git 写入权限：已验证，通过现有本机凭据成功推送，无需额外插件连接。
- 远程 main / dev 分支与首次推送：PASS，两分支均已推送初始化提交 `5949d48`。
- Vercel 账户连接、项目导入、生产和预览部署：尚未执行。
- 自动部署、线上深层路由刷新与回滚：未测试。
- 两个 ChatGPT 分享链接无法经当前读取工具访问；未声称已获取其内容。

## 后续顺序

账户连接 → 读取远程现状 → 合并或推送初始化代码 → main 生产和 dev 预览部署 → 自动部署及回滚验证 → 设计系统与逐模块功能开发。

V1.0 的档案管理、IndexedDB、编辑器、搜索、导出、备份等尚未实现。本阶段不属于产品功能验收通过。

## 已执行验证

- `pnpm run build`：PASS，包含 TypeScript 检查与 Vite 生产构建。
- 已锁定 React 19.3.1、TypeScript 7.0.2、Vite 8.4.2 和 pnpm 11.25.0。
- 构建输出仅包含当前介绍页及其静态资源。
- 本地生产预览：首页和 `/archives` 深层路径均返回 HTTP 200。该路径当前显示同一建设页，尚未实现档案路由。
- 使用本机 Edge 完成 1440、768、390、360px 检查：无横向溢出；页面运行时无错误；页内链接和深层路径加载正常。
- 已目视检查桌面截图。Vercel 线上回退规则仍待实际部署验证。
- Vercel 构建配置显式使用 `npx --yes pnpm@11.25.0`，避免平台默认 pnpm 版本不匹配；参考 https://vercel.com/docs/package-managers 。
