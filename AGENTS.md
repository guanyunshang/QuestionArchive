# QUESTION ARCHIVE — AGENTS.md

## 1. 开始任务前
先阅读 README.md 及 docs/ 下的 PRD、DESIGN_SPEC、DESIGN_TOKENS、COMPONENT_SPEC、PAGE_CONTENT、TECH_SPEC、ACCEPTANCE、DEPLOYMENT。检查当前代码、Git 分支和工作区，不得覆盖用户未提交的修改。

## 2. 规范优先级
产品范围以 PRD 为准；整体视觉以 DESIGN_SPEC 为准；设计变量以 DESIGN_TOKENS 为准；组件交互以 COMPONENT_SPEC 为准；页面文案以 PAGE_CONTENT 为准；技术实现以 TECH_SPEC 为准；测试以 ACCEPTANCE 为准；部署以 DEPLOYMENT 为准。发现冲突时先指出并提出最小修订建议，不得静默扩大需求。

## 3. V1.0 开发边界
- 本地优先，使用 IndexedDB 保存用户数据。
- AI 对话仅手动记录，不接入 AI API。
- 不建设登录、云端数据库、自动同步或多人协作。
- 导出范围为 Markdown、PDF、PNG。
- 支持手动备份和恢复。
未经用户明确同意，不增加范围外功能。

## 4. 部署优先
主要功能开发前，完成本地初始化、Git 初始化、GitHub 远程仓库连接、main/dev 分支、GitHub Pages 配置、首次部署、自动部署和代码回撤验证。需要用户登录或授权时说明实际阻塞；已有授权可完成的操作继续执行，不得虚构成功状态或链接。

本地工程目录为 `D:/桌面/QuestionArchive`。代码先在本地修改、验证和提交，再推送 GitHub。使用 pnpm 11.25.0 和 pnpm-lock.yaml，安装命令为 `pnpm install --frozen-lockfile`，生产构建为 `pnpm build`。GitHub Actions 发布 main；dev 和 Pull Request 仅构建检查，不提供独立预览站点。Vite base 固定为 `/QuestionArchive/`，后续 React Router 使用 HashRouter；GitHub Pages 不提供服务端 SPA rewrite。部署规则以 docs/DEPLOYMENT.md 和 .github/workflows/pages.yml 为准。

## 5. Git 安全
- main 为生产分支，保持可部署。
- 日常开发使用 dev 或 feature/*。
- 未经授权不得 force-push main、删除远程分支或重写共享历史。
- 大型重构前检查工作区并建立提交检查点。
- 已共享提交优先使用 git revert。
- 不得丢弃用户未提交工作。
建议提交前缀：feat、fix、style、refactor、docs、test。

## 6. 数据保护
用户档案、IndexedDB 数据、备份 ZIP 和附件不得提交 Git 或进入 GitHub Pages 部署产物。普通部署不得清空 IndexedDB。数据库变更必须有迁移方案并测试旧数据兼容。恢复失败不得破坏现有数据。

## 7. 实施流程
检查文档和代码 → 说明任务范围/修改文件/验证方式 → 最小必要改动 → 执行适用检查和构建 → 浏览器验证（条件允许时）→ 汇报结果 → 验证后提交。不得一次性生成整个产品，应按页面和功能模块分阶段交付。

## 8. 设计与组件
不得改成通用 SaaS 后台模板；遵循品牌配色与字体；不得擅自增加主品牌色；不对称布局不得牺牲可读性；所有可见控件必须有真实行为；未实现功能明确标注。

## 9. 完成报告
每个里程碑报告完成内容、修改文件、测试与构建结果、Git 分支和提交 ID、部署状态及经验证的预览地址、已知问题和下一步。不得声称未执行的测试或部署已成功。
