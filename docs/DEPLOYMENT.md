# QUESTION ARCHIVE — DEPLOYMENT V1.0

## 1. 目标
部署优先：先建立 GitHub 和 Vercel 链路，再开发主要功能。开发全过程持续提交、生成预览、验证并保留回撤能力。

## 2. 平台职责
- GitHub：源代码、提交历史、分支和版本标签。
- Vercel：构建、预览和生产部署。
- IndexedDB：浏览器中的个人档案数据。
代码回撤、网站回滚和用户数据恢复是三件不同的事。

## 3. 分支策略
- main：生产分支，保持可部署。
- dev：日常集成开发分支。
- feature/*：独立功能分支。
- fix/*：问题修复分支。
流程：从 dev 创建 feature → 开发测试 → 合并 dev → 预览验收 → 合并 main → 生产部署。

## 4. 首次初始化
1. 初始化 React + Vite + TypeScript。
2. 检查 .gitignore。
3. 初始化 Git。
4. 创建 GitHub 远程仓库。
5. 首次提交并推送。
6. 建立 main 和 dev。
7. 在 Vercel 导入 GitHub 仓库。
8. 设置 main 为生产分支。
9. 验证 dev 预览部署。
10. 验证 main 生产部署。
11. 验证旧版本恢复流程。
登录、授权和仓库创建由用户本人完成；代理不得虚构结果。

## 5. Vercel 建议配置
Framework Preset：Vite；Build Command：npm run build；Output Directory：dist；Install Command：npm install；Production Branch：main。配置 SPA 回退并在真实项目验证。

## 6. 自动部署
推送 dev 生成开发预览；推送 main 触发生产部署；Pull Request 按 Vercel 项目设置生成预览。重要功能在预览环境检查后再进入生产。

## 7. 提交规则
建议前缀：feat、fix、style、refactor、docs、test。重要里程碑包括项目初始化、部署链路、设计系统、主要页面、数据库、编辑功能、导出备份和发布候选版本。

## 8. 回撤
本地未提交：先检查 git status 和 diff，再选择性撤销，不要无差别执行 git restore .。
已共享错误提交：优先 `git revert <commit-id>`，再推送对应分支。
不要未经授权对 main force-push 或重写共享历史。
线上异常：在 Vercel Deployments 选择上一个已验证成功部署，使用平台支持的回滚/重新部署；同时检查 GitHub 源分支是否需要同步修复。

## 9. 版本标签
可采用 v0.1.0、v0.2.0、v0.5.0、v0.9.0、v1.0.0。标签必须对应真实完成并验收的状态。

## 10. 数据安全
用户档案只保存在浏览器 IndexedDB。不得提交数据库、备份、附件或密钥。普通代码部署不得清空 IndexedDB。数据库升级必须有迁移方案。网站回滚不会自动恢复 IndexedDB 内容。

## 11. 验收
GitHub push 可触发 Vercel 构建；dev 预览和 main 生产部署符合预期；构建失败时现有生产部署仍可用；旧版本可重新部署；刷新路由正常；更新后本地数据仍存在；用户数据未进入仓库或部署产物。
