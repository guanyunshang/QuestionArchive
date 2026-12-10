# QUESTION ARCHIVE — TECH_SPEC V1.0

## 1. 技术选型
React + TypeScript + Vite；React Router；CSS Modules + CSS Variables；Lucide React；Dexie.js + IndexedDB；Tiptap；Recharts；Markdown 序列化方案；支持中文字体嵌入的 PDF 方案；html-to-image；JSZip；date-fns；GitHub；GitHub Pages。具体依赖版本初始化时锁定并测试。V1.0 不需要业务后端、登录、云数据库或 AI API。

## 2. 架构原则
UI → Feature/Service → Repository → Dexie.js / IndexedDB。页面不直接散落操作 IndexedDB，统一经 Repository/Service 层。导出和备份服务从本地数据库读取数据。

## 3. 建议目录
```text
question-archive/
├── public/
├── docs/
├── src/
│   ├── app/
│   ├── pages/
│   ├── components/
│   ├── features/
│   ├── database/
│   │   ├── db.ts
│   │   ├── schema.ts
│   │   └── repositories/
│   ├── services/
│   │   ├── export/
│   │   ├── backup/
│   │   ├── search/
│   │   └── validation/
│   ├── hooks/
│   ├── contexts/
│   ├── types/
│   ├── styles/
│   └── utils/
├── tests/
├── AGENTS.md
├── README.md
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 4. 数据库
数据库名 `QuestionArchiveDB`，必须使用版本迁移机制。

```typescript
interface Question {
  id: string;
  fileNumber: number;
  title: string;
  description: string;
  background: JSONContent | null;
  initialThought: JSONContent | null;
  categoryId: string | null;
  status: "unorganized" | "exploring" | "concluded" | "paused";
  isFavorite: boolean;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number | null;
  deletedAt: number | null;
}

interface Opinion {
  id: string;
  questionId: string;
  title: string;
  content: JSONContent;
  sourceType: "personal" | "external" | "ai" | "other";
  sourceName: string | null;
  supportingEvidence: JSONContent | null;
  opposingEvidence: JSONContent | null;
  createdAt: number;
  updatedAt: number;
}

interface SubQuestion {
  id: string;
  questionId: string;
  title: string;
  description: string;
  status: "pending" | "completed";
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

interface Reference {
  id: string;
  questionId: string;
  title: string;
  type: "web" | "paper" | "book" | "excerpt" | "image" | "attachment";
  url: string | null;
  author: string | null;
  publisher: string | null;
  publishedAt: number | null;
  summary: JSONContent | null;
  notes: JSONContent | null;
  attachmentId: string | null;
  createdAt: number;
  updatedAt: number;
}

interface Conversation {
  id: string;
  questionId: string;
  title: string;
  provider: string;
  discussedAt: number;
  userPrompt: JSONContent;
  aiResponse: JSONContent;
  personalReflection: JSONContent | null;
  createdAt: number;
  updatedAt: number;
}

interface Conclusion {
  id: string;
  questionId: string;
  content: JSONContent;
  evidence: JSONContent | null;
  revisedFromInitial: JSONContent | null;
  unresolvedIssues: JSONContent | null;
  version: number;
  isCurrent: boolean;
  createdAt: number;
}

interface Inspiration {
  id: string;
  content: string;
  notes: string | null;
  status: "inbox" | "converted" | "archived";
  linkedQuestionId: string | null;
  createdAt: number;
  updatedAt: number;
}

interface Category {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  sortOrder: number;
  isDefault: boolean;
  createdAt: number;
  updatedAt: number;
}

interface Tag { id: string; name: string; createdAt: number; }

interface Attachment {
  id: string;
  questionId: string;
  fileName: string;
  mimeType: string;
  size: number;
  blob: Blob;
  createdAt: number;
}
```

另设 questionTags 多对多关联；RelatedQuestion 保存档案间关联；Activity 保存创建、修改、添加资料/观点/对话和结论更新；Settings 保存用户偏好。Question 与其观点、子问题、资料、对话、结论、附件和活动均以 questionId 关联。UUID 与展示编号分离，展示编号递增且删除后不复用。

## 5. 富文本和自动保存
Tiptap 内容保存 JSON。支持段落、标题、粗体、斜体、删除线、列表、引用、链接、分隔线、图片和行内代码。每个模块独立编辑。停止输入约 800ms 后保存；切换模块前尝试保存；显示保存中/已保存/失败；失败保留当前输入。避免多标签页静默覆盖。

## 6. 搜索
搜索标题、描述、背景、初始观点、观点、资料标题/摘要、AI 对话标题和结论。中文检索必须选择适合中文的索引策略并实测。支持分类、状态、收藏和时间筛选。

## 7. 备份恢复
ZIP 建议包含 manifest.json、database.json、attachments/。manifest 记录产品名、备份版本、生成时间、数据结构版本、附件数量和校验信息。支持完整替换和合并导入；ID 冲突需明确处理；导入前验证；失败不得破坏现有数据；建议事务或可回滚策略。

## 8. 导出
Markdown 按背景、初始观点、子问题、资料、观点、AI 对话、结论和后续思考组织。PDF 含封面、编号、标题、时间、章节、资料、结论、页码和品牌标识，测试中文字体和分页。PNG 模板为 Archive Cover、Thought Quote、Final Insight、Editorial Poster，使用独立渲染区域。

## 9. 数据洞察
统计真实问题总数、状态/分类分布、每月创建数、活动数、结论形成数和最近关注主题。无数据时显示空状态，不显示虚构图表。

## 10. 性能与安全
列表按需分页或虚拟滚动；图片按需加载；检查存储配额并处理 QuotaExceededError；校验导入文件；富文本展示防止脚本注入；不执行用户输入 HTML/JS；校验外链协议；不在日志输出用户内容；不将用户档案发送第三方或提交 Git。

## 11. 部署
代码先保存在本地，再由 GitHub 管理；GitHub Actions 构建，GitHub Pages 托管静态网站。Vite base 为 `/QuestionArchive/`，后续 React Router 使用 HashRouter，保证静态托管页面刷新可用。验证 HTTPS、资源路径和生产构建；不依赖服务端 SPA rewrite。部署不得清空 IndexedDB。
