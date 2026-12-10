import JSZip from "jszip";
import { z } from "zod";
import { db, tableNames } from "../database/db";
import { kinds } from "../types/models";
import { safeUrl, download } from "./content";
type Row = Record<string, unknown> & { id: string };
export type Snapshot = Record<(typeof tableNames)[number], Row[]>;
export interface RestorePlan {
  data: Snapshot;
  createdAt: number;
  questionCount: number;
  attachmentCount: number;
}
const id = z
    .string()
    .min(1)
    .max(200)
    .regex(/^[A-Za-z0-9:_-]+$/),
  text = z.string().max(30_000_000),
  timestamp = z.number().finite().nonnegative(),
  rich = z.custom((value) => validateRich(value), "富文本格式无效");
function validateRich(value: unknown): boolean {
  if (value === null) return true;
  let count = 0;
  const inspect = (node: unknown, depth: number): boolean => {
    if (!node || typeof node !== "object" || depth > 30 || ++count > 100000)
      return false;
    const n = node as {
      type?: string;
      text?: unknown;
      attrs?: Record<string, unknown>;
      marks?: { type: string; attrs?: Record<string, unknown> }[];
      content?: unknown[];
    };
    if (
      ![
        "doc",
        "paragraph",
        "text",
        "heading",
        "bulletList",
        "orderedList",
        "listItem",
        "blockquote",
        "codeBlock",
        "hardBreak",
        "horizontalRule",
        "image",
      ].includes(n.type || "")
    )
      return false;
    if (n.text !== undefined && typeof n.text !== "string") return false;
    if (
      n.type === "image" &&
      !(
        typeof n.attrs?.src === "string" &&
        /^data:image\/(png|jpeg|webp);base64,/.test(n.attrs.src)
      )
    )
      return false;
    if (
      n.marks &&
      (!Array.isArray(n.marks) ||
        !n.marks.every(
          (mark) =>
            ["bold", "italic", "strike", "code", "underline", "link"].includes(
              mark.type,
            ) &&
            (mark.type !== "link" ||
              (typeof mark.attrs?.href === "string" &&
                safeUrl(mark.attrs.href))),
        ))
    )
      return false;
    return (
      !n.content ||
      (Array.isArray(n.content) &&
        n.content.every((child) => inspect(child, depth + 1)))
    );
  };
  return inspect(value, 0);
}
const question = z.object({
  id,
  fileNumber: z.number().int().positive(),
  title: z.string().min(1).max(500),
  description: text,
  background: rich,
  initialThought: rich,
  nextThought: rich,
  categoryId: id.nullable(),
  status: z.enum(["unorganized", "exploring", "concluded", "paused"]),
  isFavorite: z.boolean(),
  createdAt: timestamp,
  updatedAt: timestamp,
  lastOpenedAt: timestamp.nullable(),
  deletedAt: timestamp.nullable(),
  revision: z.number().int().nonnegative(),
});
const record = z.object({
  id,
  questionId: id,
  title: z.string().min(1).max(500),
  content: rich,
  description: text,
  status: z.enum(["pending", "completed"]),
  sortOrder: z.number().finite(),
  sourceType: z.enum(["personal", "external", "ai", "other"]),
  sourceName: text,
  supportingEvidence: rich,
  opposingEvidence: rich,
  type: z.enum(["web", "paper", "book", "excerpt", "image", "attachment"]),
  url: z.string().refine(safeUrl),
  author: text,
  publisher: text,
  publishedAt: timestamp.nullable(),
  summary: rich,
  notes: rich,
  attachmentId: id.nullable(),
  provider: text,
  discussedAt: timestamp,
  userPrompt: rich,
  aiResponse: rich,
  personalReflection: rich,
  evidence: rich,
  revisedFromInitial: rich,
  unresolvedIssues: rich,
  version: z.number().int().nonnegative(),
  isCurrent: z.boolean(),
  createdAt: timestamp,
  updatedAt: timestamp,
  revision: z.number().int().nonnegative(),
});
const schemas = {
  questions: question,
  subQuestions: record,
  references: record,
  opinions: record,
  conversations: record,
  conclusions: record,
  inspirations: z.object({
    id,
    content: text,
    notes: text,
    status: z.enum(["inbox", "converted", "archived"]),
    linkedQuestionId: id.nullable(),
    createdAt: timestamp,
    updatedAt: timestamp,
    revision: z.number().int().nonnegative(),
  }),
  categories: z.object({
    id,
    name: z.string().min(1).max(60),
    description: text,
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
    icon: z.string(),
    sortOrder: z.number().finite(),
    isDefault: z.boolean(),
    createdAt: timestamp,
    updatedAt: timestamp,
  }),
  tags: z.object({ id, name: z.string().min(1).max(60), createdAt: timestamp }),
  questionTags: z.object({ id, questionId: id, tagId: id }),
  relatedQuestions: z.object({ id, questionId: id, relatedId: id }),
  attachments: z.object({
    id,
    questionId: id,
    fileName: z.string().max(500),
    mimeType: z.string(),
    size: z
      .number()
      .int()
      .min(0)
      .max(20 * 1024 * 1024),
    createdAt: timestamp,
  }),
  activities: z.object({
    id,
    questionId: id,
    type: z.string().max(200),
    createdAt: timestamp,
  }),
  settings: z.object({ id, value: z.unknown() }),
};
const prefs = z.object({
  density: z.enum(["comfortable", "compact"]),
  sidebarCollapsed: z.boolean(),
  animation: z.boolean(),
  autoSave: z.boolean(),
  saveIndicator: z.boolean(),
  defaultView: z.enum(["grid", "list"]),
});
async function hash(bytes: Uint8Array) {
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new Uint8Array(bytes)),
    ),
  ]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
}
export async function createBackup(): Promise<Blob> {
  const snapshot = (await db.transaction("r", db.tables, async () =>
    Object.fromEntries(
      await Promise.all(
        tableNames.map(async (name) => [name, await db.table(name).toArray()]),
      ),
    ),
  )) as Snapshot;
  const zip = new JSZip(),
    files: Record<string, string> = {};
  const jsonSize = new TextEncoder().encode(JSON.stringify(snapshot)).length;
  if (
    jsonSize > 64 * 1024 * 1024 ||
    jsonSize +
      snapshot.attachments.reduce((sum, row) => sum + Number(row.size), 0) >
      250 * 1024 * 1024
  )
    throw new Error(
      "当前数据超过本轮备份的浏览器内存上限（数据库 64 MB、总计 250 MB）。数据仍保留，请先分别导出档案和附件。",
    );
  for (const row of snapshot.attachments) {
    const bytes = new Uint8Array(await (row.blob as Blob).arrayBuffer());
    const path = `attachments/${row.id}.bin`;
    zip.file(path, bytes);
    files[path] = await hash(bytes);
    delete row.blob;
  }
  const json = new TextEncoder().encode(JSON.stringify(snapshot));
  zip.file("database.json", json);
  zip.file(
    "manifest.json",
    JSON.stringify(
      {
        product: "QUESTION ARCHIVE",
        backupVersion: 1,
        schemaVersion: 1,
        createdAt: Date.now(),
        attachmentCount: snapshot.attachments.length,
        databaseHash: await hash(json),
        files,
      },
      null,
      2,
    ),
  );
  const output = await zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
  });
  if (output.size > 100 * 1024 * 1024)
    throw new Error(
      "压缩备份超过 100 MB 的恢复上限。数据仍保留，请先分别导出档案和附件。",
    );
  return output;
}
export async function downloadBackup() {
  download(
    await createBackup(),
    `QUESTION-ARCHIVE-backup-${new Date().toISOString().slice(0, 10)}.zip`,
  );
}
function preflight(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--)
    if (view.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  if (end < 0) throw new Error("备份不是有效 ZIP 文件。");
  const count = view.getUint16(end + 10, true);
  let cursor = view.getUint32(end + 16, true),
    total = 0;
  if (count > 10000 || count === 65535)
    throw new Error("备份条目过多或版本不受支持。");
  for (let i = 0; i < count; i++) {
    if (
      cursor + 46 > bytes.length ||
      view.getUint32(cursor, true) !== 0x02014b50
    )
      throw new Error("ZIP 目录损坏。");
    const size = view.getUint32(cursor + 24, true);
    total += size;
    if (size > 64 * 1024 * 1024 || total > 250 * 1024 * 1024)
      throw new Error("解压后数据超过安全限制（总计 250 MB，单条 64 MB）。");
    cursor +=
      46 +
      view.getUint16(cursor + 28, true) +
      view.getUint16(cursor + 30, true) +
      view.getUint16(cursor + 32, true);
  }
}
async function inspectBackupData(file: File): Promise<RestorePlan> {
  if (file.size > 100 * 1024 * 1024)
    throw new Error("备份文件超过 100 MB，请选择较小的备份。");
  const bytes = new Uint8Array(await file.arrayBuffer());
  preflight(bytes);
  const zip = await JSZip.loadAsync(bytes, { checkCRC32: true });
  if (!zip.file("manifest.json") || !zip.file("database.json"))
    throw new Error("备份缺少清单或数据库。");
  const manifest = z
    .object({
      product: z.literal("QUESTION ARCHIVE"),
      backupVersion: z.literal(1),
      schemaVersion: z.literal(1),
      createdAt: timestamp,
      attachmentCount: z.number().int().nonnegative(),
      databaseHash: z.string(),
      files: z.record(z.string(), z.string()),
    })
    .parse(JSON.parse(await zip.file("manifest.json")!.async("string")));
  const json = await zip.file("database.json")!.async("uint8array");
  if ((await hash(json)) !== manifest.databaseHash)
    throw new Error("数据库校验不一致，备份可能损坏。");
  const input: Record<string, unknown> = JSON.parse(
    new TextDecoder().decode(json),
  );
  const parsed: Partial<Snapshot> = {};
  for (const name of tableNames) {
    const rows = z.array(schemas[name]).max(100000).parse(input[name]) as Row[];
    if (new Set(rows.map((r) => r.id)).size !== rows.length)
      throw new Error(`存在重复记录：${name}`);
    parsed[name] = rows;
  }
  const data = parsed as Snapshot;
  const ids = (name: (typeof tableNames)[number]) =>
    new Set(data[name].map((row) => row.id));
  const questionIds = ids("questions"),
    categoryIds = ids("categories"),
    tagIds = ids("tags"),
    attachmentIds = ids("attachments");
  for (const name of ["fileNumber"] as const)
    if (
      new Set(data.questions.map((q) => q[name])).size !== data.questions.length
    )
      throw new Error("档案编号重复。");
  for (const name of ["categories", "tags"] as const)
    if (new Set(data[name].map((row) => row.name)).size !== data[name].length)
      throw new Error("分类或标签名称重复。");
  for (const row of data.questions)
    if (row.categoryId && !categoryIds.has(String(row.categoryId)))
      throw new Error("问题引用了不存在的分类。");
  for (const name of [
    ...kinds,
    "questionTags",
    "relatedQuestions",
    "attachments",
    "activities",
  ] as const)
    for (const row of data[name])
      if (!questionIds.has(String(row.questionId)))
        throw new Error("备份中存在失去所属档案的记录。");
  for (const row of data.questionTags)
    if (!tagIds.has(String(row.tagId))) throw new Error("标签关联无效。");
  for (const row of data.relatedQuestions)
    if (
      !questionIds.has(String(row.relatedId)) ||
      row.questionId === row.relatedId
    )
      throw new Error("档案关联无效。");
  for (const row of data.inspirations)
    if (row.linkedQuestionId && !questionIds.has(String(row.linkedQuestionId)))
      throw new Error("灵感关联无效。");
  for (const row of data.references)
    if (row.attachmentId && !attachmentIds.has(String(row.attachmentId)))
      throw new Error("资料附件缺失。");
  for (const q of data.questions) {
    const history = data.conclusions.filter((c) => c.questionId === q.id);
    if (
      history.length &&
      (history.filter((c) => c.isCurrent).length !== 1 ||
        new Set(history.map((c) => c.version)).size !== history.length ||
        history.some((c) => Number(c.version) < 1) ||
        !history.some(
          (c) =>
            c.isCurrent &&
            c.version === Math.max(...history.map((c) => Number(c.version))),
        ))
    )
      throw new Error("结论版本关系无效。");
  }
  for (const row of data.settings) {
    if (row.id === "preferences") prefs.parse(row.value);
    else if (row.id === "fileCounter")
      z.number().int().nonnegative().parse(row.value);
    else throw new Error("备份包含未知设置。");
  }
  if (
    data.attachments.length !== manifest.attachmentCount ||
    Object.keys(manifest.files).length !== data.attachments.length
  )
    throw new Error("附件数量不一致。");
  for (const row of data.attachments) {
    const path = `attachments/${row.id}.bin`;
    const entry = zip.file(path);
    if (!entry) throw new Error("备份中的附件缺失。");
    const content = await entry.async("uint8array");
    if (
      content.length !== row.size ||
      (await hash(content)) !== manifest.files[path]
    )
      throw new Error("附件校验失败。");
    row.blob = new Blob([new Uint8Array(content)], {
      type: String(row.mimeType),
    });
  }
  return {
    data,
    createdAt: manifest.createdAt,
    questionCount: data.questions.length,
    attachmentCount: data.attachments.length,
  };
}
export async function inspectBackup(file: File): Promise<RestorePlan> {
  try {
    return await inspectBackupData(file);
  } catch (error) {
    if (
      error instanceof z.ZodError ||
      error instanceof SyntaxError ||
      error instanceof RangeError
    )
      throw new Error("备份文件的数据格式、版本或目录无效，当前数据保持不变。");
    throw error;
  }
}
export async function restoreBackup(
  plan: RestorePlan,
  mode: "replace" | "merge",
) {
  return db.transaction("rw", db.tables, async () => {
    const priorCounter = Number(
      (await db.settings.get("fileCounter"))?.value || 0,
    );
    const data = structuredClone(plan.data);
    if (mode === "replace") {
      for (const name of tableNames) await db.table(name).clear();
      for (const name of tableNames) await db.table(name).bulkAdd(data[name]);
      await db.settings.put({
        id: "fileCounter",
        value: Math.max(
          priorCounter,
          Number(data.settings.find((r) => r.id === "fileCounter")?.value || 0),
          ...data.questions.map((q) => Number(q.fileNumber)),
          0,
        ),
      });
      return { added: data.questions.length, skipped: 0 };
    }
    const categoryMap = new Map<string, string>(),
      tagMap = new Map<string, string>();
    for (const [name, map] of [
      ["categories", categoryMap],
      ["tags", tagMap],
    ] as const) {
      for (const row of data[name]) {
        const oldId = row.id;
        const sameName = await db
          .table(name)
          .where("name")
          .equals(String(row.name))
          .first();
        if (sameName) {
          map.set(oldId, sameName.id);
          continue;
        }
        if (await db.table(name).get(oldId)) row.id = crypto.randomUUID();
        await db.table(name).add(row);
        map.set(oldId, row.id);
      }
    }
    const existingQuestions = await db.questions.toArray(),
      existingIds = new Set(existingQuestions.map((q) => q.id)),
      numbers = new Set(existingQuestions.map((q) => q.fileNumber));
    let counter = Math.max(priorCounter, ...numbers, 0);
    const importedIds = new Set<string>();
    for (const row of data.questions) {
      if (existingIds.has(row.id)) continue;
      row.categoryId = row.categoryId
        ? categoryMap.get(String(row.categoryId)) || null
        : null;
      if (numbers.has(Number(row.fileNumber))) row.fileNumber = ++counter;
      else counter = Math.max(counter, Number(row.fileNumber));
      numbers.add(Number(row.fileNumber));
      await db.questions.add(
        row as unknown as import("../types/models").Question,
      );
      importedIds.add(row.id);
    }
    const attachmentMap = new Map<string, string>();
    for (const row of data.attachments) {
      if (!importedIds.has(String(row.questionId))) continue;
      const oldId = row.id;
      if (await db.attachments.get(oldId)) row.id = crypto.randomUUID();
      attachmentMap.set(oldId, row.id);
      await db.attachments.add(
        row as unknown as import("../types/models").Attachment,
      );
    }
    for (const name of [
      ...kinds,
      "activities",
      "questionTags",
      "relatedQuestions",
    ] as const) {
      for (const row of data[name]) {
        if (!importedIds.has(String(row.questionId))) continue;
        if (name === "references" && row.attachmentId)
          row.attachmentId =
            attachmentMap.get(String(row.attachmentId)) || row.attachmentId;
        if (name === "questionTags") {
          row.tagId = tagMap.get(String(row.tagId));
          row.id = `${row.questionId}:${row.tagId}`;
        }
        if (await db.table(name).get(row.id)) row.id = crypto.randomUUID();
        await db.table(name).add(row);
      }
    }
    for (const row of data.inspirations)
      if (!(await db.inspirations.get(row.id)))
        await db.inspirations.add(
          row as unknown as import("../types/models").Inspiration,
        );
    await db.settings.put({ id: "fileCounter", value: counter });
    return {
      added: importedIds.size,
      skipped: data.questions.length - importedIds.size,
    };
  });
}
