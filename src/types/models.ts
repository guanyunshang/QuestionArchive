import type { JSONContent } from "@tiptap/react";
export type Rich = JSONContent | null;
export const statuses = {
  unorganized: "待整理",
  exploring: "探索中",
  concluded: "已形成结论",
  paused: "暂时搁置",
} as const;
export type Status = keyof typeof statuses;
export const kinds = [
  "subQuestions",
  "references",
  "opinions",
  "conversations",
  "conclusions",
] as const;
export type Kind = (typeof kinds)[number];
export const kindNames: Record<Kind, string> = {
  subQuestions: "子问题",
  references: "资料",
  opinions: "观点",
  conversations: "AI 对话",
  conclusions: "结论",
};
export interface Question {
  id: string;
  fileNumber: number;
  title: string;
  description: string;
  background: Rich;
  initialThought: Rich;
  nextThought: Rich;
  categoryId: string | null;
  status: Status;
  isFavorite: boolean;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number | null;
  deletedAt: number | null;
  revision: number;
}
export interface RecordItem {
  id: string;
  questionId: string;
  title: string;
  content: Rich;
  description: string;
  status: "pending" | "completed";
  sortOrder: number;
  sourceType: "personal" | "external" | "ai" | "other";
  sourceName: string;
  supportingEvidence: Rich;
  opposingEvidence: Rich;
  type: "web" | "paper" | "book" | "excerpt" | "image" | "attachment";
  url: string;
  author: string;
  publisher: string;
  publishedAt: number | null;
  summary: Rich;
  notes: Rich;
  attachmentId: string | null;
  provider: string;
  discussedAt: number;
  userPrompt: Rich;
  aiResponse: Rich;
  personalReflection: Rich;
  evidence: Rich;
  revisedFromInitial: Rich;
  unresolvedIssues: Rich;
  version: number;
  isCurrent: boolean;
  createdAt: number;
  updatedAt: number;
  revision: number;
}
export interface Inspiration {
  id: string;
  content: string;
  notes: string;
  status: "inbox" | "converted" | "archived";
  linkedQuestionId: string | null;
  createdAt: number;
  updatedAt: number;
  revision: number;
}
export interface Category {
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
export interface Tag {
  id: string;
  name: string;
  createdAt: number;
}
export interface QuestionTag {
  id: string;
  questionId: string;
  tagId: string;
}
export interface RelatedQuestion {
  id: string;
  questionId: string;
  relatedId: string;
}
export interface Attachment {
  id: string;
  questionId: string;
  fileName: string;
  mimeType: string;
  size: number;
  blob: Blob;
  createdAt: number;
}
export interface Activity {
  id: string;
  questionId: string;
  type: string;
  createdAt: number;
}
export interface Setting {
  id: string;
  value: unknown;
}
export interface Preferences {
  density: "comfortable" | "compact";
  sidebarCollapsed: boolean;
  animation: boolean;
  autoSave: boolean;
  saveIndicator: boolean;
  defaultView: "grid" | "list";
}
export const defaultPreferences: Preferences = {
  density: "comfortable",
  sidebarCollapsed: false,
  animation: true,
  autoSave: true,
  saveIndicator: true,
  defaultView: "grid",
};
export const defaultCategories = [
  ["人工智能", "#536B82"],
  ["社会学与社会现象", "#9D382F"],
  ["科技与互联网", "#557C75"],
  ["个人成长", "#C18B4E"],
  ["文化与艺术", "#94739B"],
  ["其他", "#89847A"],
];
export const categoryColors = defaultCategories.map((c) => c[1]);
export function newRecord(questionId: string): RecordItem {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    questionId,
    title: "",
    content: null,
    description: "",
    status: "pending",
    sortOrder: now,
    sourceType: "personal",
    sourceName: "",
    supportingEvidence: null,
    opposingEvidence: null,
    type: "web",
    url: "",
    author: "",
    publisher: "",
    publishedAt: null,
    summary: null,
    notes: null,
    attachmentId: null,
    provider: "",
    discussedAt: now,
    userPrompt: null,
    aiResponse: null,
    personalReflection: null,
    evidence: null,
    revisedFromInitial: null,
    unresolvedIssues: null,
    version: 0,
    isCurrent: false,
    createdAt: now,
    updatedAt: now,
    revision: 0,
  };
}
