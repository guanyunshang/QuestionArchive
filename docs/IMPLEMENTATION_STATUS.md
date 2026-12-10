# 开发与部署状态

日期：2026-12-11（Asia/Shanghai）。

V1.0 第一轮完整产品已实现，验收证据和已知边界见 [TEST_REPORT.md](TEST_REPORT.md)。

## 本地工程

- 用户工程：D:/桌面/QuestionArchive，原文档备份位于 .local-backups/original-documents-20261210/。
- 本轮在从该目录建立的独立功能分支开发；通过检查的提交随后同步回用户工程。
- GitHub：https://github.com/guanyunshang/QuestionArchive 。
- 产品页面：Overview、Archives、Question Detail、Inbox、Categories、Timeline、Insights、Settings、Backup & Recovery。
- 本地持久化、结构化编辑、结论版本、搜索筛选、真实统计、三种导出及事务备份恢复均已实现。
- 不建设账户、云端数据服务、自动同步或 AI API。

## 检查

- 严格 TypeScript 检查和 npm run build：PASS。
- 数据安全测试：14 项 PASS。
- 核心端到端流程、六种视口及浏览器控制台：PASS。
- 异常反馈、失败输入保留、草稿刷新恢复、存储不可用、导出失败、错误附件：PASS。
- 关闭并重新启动浏览器后的真实 IndexedDB 持久化：PASS。
- 中文 PDF 经文本提取和逐页渲染检查，PNG 四模板三比例经实际下载检查。

## 发布

GitHub Pages 来源仍为 GitHub Actions，生产分支 main，dev 只运行检查。站点地址 https://guanyunshang.github.io/QuestionArchive/ 。

完整产品的发布应以本轮提交对应的 Actions 构建/测试/部署成功状态为准。此前基础版本的部署已验证成功；本轮发布结果在最终交付中报告，不在发布完成前虚构状态。

旧版本公开站点回滚演练、其他浏览器及旧业务 schema 迁移样本仍为 NOT TESTED，详见测试报告。
