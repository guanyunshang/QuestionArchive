import { db } from "./db";
import type {
  Question,
  Kind,
  RecordItem,
  Inspiration,
  Category,
  Rich,
  Preferences,
} from "../types/models";
import { kinds, defaultPreferences, kindNames } from "../types/models";
import { plain, safeUrl } from "../services/content";
const uid = () => crypto.randomUUID();
export async function activity(questionId: string, type: string) {
  await db.activities.add({
    id: uid(),
    questionId,
    type,
    createdAt: Date.now(),
  });
}
export async function touch(id: string) {
  await db.questions
    .where("id")
    .equals(id)
    .modify((q) => {
      q.updatedAt = Date.now();
      q.revision += 1;
    });
}
export async function getPreferences(): Promise<Preferences> {
  return {
    ...defaultPreferences,
    ...(((await db.settings.get("preferences"))
      ?.value as Partial<Preferences>) || {}),
  };
}
export async function setPreferences(value: Preferences) {
  await db.settings.put({ id: "preferences", value });
}
export async function patchPreferences(patch: Partial<Preferences>) {
  return db.transaction("rw", db.settings, async () => {
    const value = { ...(await getPreferences()), ...patch };
    await setPreferences(value);
    return value;
  });
}
export async function setTags(questionId: string, names: string[]) {
  await db.questionTags.where("questionId").equals(questionId).delete();
  for (const name of [
    ...new Set(names.map((t) => t.trim().slice(0, 60)).filter(Boolean)),
  ]) {
    let tag = await db.tags.where("name").equals(name).first();
    if (!tag) {
      tag = { id: uid(), name: name.slice(0, 60), createdAt: Date.now() };
      await db.tags.add(tag);
    }
    await db.questionTags.add({
      id: `${questionId}:${tag.id}`,
      questionId,
      tagId: tag.id,
    });
  }
}
export type QuestionDraft = Pick<
  Question,
  "title" | "description" | "categoryId" | "background" | "initialThought"
> & { tags: string[] };
async function createInside(draft: QuestionDraft) {
  if (!draft.title.trim()) throw new Error("请先写下你想研究的问题。");
  const last = Number((await db.settings.get("fileCounter"))?.value || 0);
  const highest =
    (await db.questions.orderBy("fileNumber").last())?.fileNumber || 0;
  const now = Date.now();
  const question: Question = {
    id: uid(),
    fileNumber: Math.max(last, highest) + 1,
    title: draft.title.trim().slice(0, 500),
    description: draft.description,
    background: draft.background,
    initialThought: draft.initialThought,
    nextThought: null,
    categoryId: draft.categoryId,
    status: "unorganized",
    isFavorite: false,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: null,
    deletedAt: null,
    revision: 1,
  };
  await db.settings.put({ id: "fileCounter", value: question.fileNumber });
  await db.questions.add(question);
  await setTags(question.id, draft.tags);
  await activity(question.id, "创建问题");
  return question;
}
export async function createQuestion(draft: QuestionDraft) {
  return db.transaction(
    "rw",
    [db.questions, db.settings, db.tags, db.questionTags, db.activities],
    () => createInside(draft),
  );
}
export async function updateQuestion(
  id: string,
  patch: Partial<Question>,
  expectedRevision?: number,
  tags?: string[],
) {
  return db.transaction(
    "rw",
    [db.questions, db.tags, db.questionTags, db.activities],
    async () => {
      const old = await db.questions.get(id);
      if (!old) throw new Error("档案已不存在。");
      if (expectedRevision !== undefined && expectedRevision !== old.revision)
        throw new Error(
          "此档案已在其他窗口或模块更新。当前输入已保留，请复制内容后重新打开。",
        );
      if (patch.title !== undefined && !patch.title.trim())
        throw new Error("标题不能为空。");
      const next = {
        ...old,
        ...patch,
        id: old.id,
        fileNumber: old.fileNumber,
        createdAt: old.createdAt,
        updatedAt: Date.now(),
        revision: old.revision + 1,
      };
      await db.questions.put(next);
      if (tags) await setTags(id, tags);
      await activity(
        id,
        patch.status
          ? `状态：${patch.status === "concluded" ? "已形成结论" : patch.status === "exploring" ? "探索中" : patch.status === "paused" ? "暂时搁置" : "待整理"}`
          : "修改问题",
      );
      return next;
    },
  );
}
export async function saveSection(
  id: string,
  field: "background" | "initialThought" | "nextThought",
  value: Rich,
  previous: Rich,
) {
  return db.transaction("rw", [db.questions, db.activities], async () => {
    const current = await db.questions.get(id);
    if (!current) throw new Error("档案不存在。");
    if (JSON.stringify(current[field]) !== JSON.stringify(previous))
      throw new Error(
        "这部分内容已在其他窗口修改。当前输入仍保留，请复制后重新打开。",
      );
    await db.questions.update(id, {
      [field]: value,
      updatedAt: Date.now(),
      revision: current.revision + 1,
    });
    await activity(id, "修改问题");
  });
}
export async function deleteQuestion(id: string) {
  return db.transaction("rw", db.tables, async () => {
    await db.questions.delete(id);
    for (const kind of kinds)
      await db[kind].where("questionId").equals(id).delete();
    for (const table of [db.attachments, db.questionTags, db.activities])
      await table.where("questionId").equals(id).delete();
    await db.relatedQuestions
      .filter((r) => r.questionId === id || r.relatedId === id)
      .delete();
    await db.inspirations
      .filter((row) => row.linkedQuestionId === id)
      .modify({ linkedQuestionId: null });
  });
}
export async function saveRecord(kind: Kind, value: RecordItem, file?: File) {
  if (!value.title.trim()) throw new Error("请填写标题。");
  if (kind === "references" && !safeUrl(value.url))
    throw new Error("请输入有效的 http 或 https 链接。");
  if (file && file.size > 20 * 1024 * 1024)
    throw new Error("单个附件请控制在 20 MB 以内。");
  if (
    file &&
    value.type === "image" &&
    !/^image\/(png|jpeg|webp)$/.test(file.type)
  )
    throw new Error(
      "图片资料仅支持 PNG、JPEG 或 WebP，请将其他格式作为普通附件保存。",
    );
  return db.transaction(
    "rw",
    [db[kind], db.questions, db.attachments, db.activities],
    async () => {
      const parent = await db.questions.get(value.questionId);
      if (!parent) throw new Error("档案不存在。");
      const old = await db[kind].get(value.id);
      if (!old && value.revision > 0 && kind !== "conclusions")
        throw new Error(
          "此记录已在另一窗口删除。当前输入仍保留，请复制内容后新建记录。",
        );
      if (old && old.revision !== value.revision)
        throw new Error("此记录已在另一窗口修改。当前输入已保留。");
      let attachmentId = value.attachmentId;
      if (file) {
        if (attachmentId) await db.attachments.delete(attachmentId);
        attachmentId = uid();
        await db.attachments.add({
          id: attachmentId,
          questionId: value.questionId,
          fileName: file.name,
          mimeType: file.type,
          size: file.size,
          blob: file,
          createdAt: Date.now(),
        });
      }
      const next = {
        ...value,
        attachmentId,
        title: value.title.trim(),
        revision: value.revision + 1,
        updatedAt: Date.now(),
      };
      if (kind === "conclusions") {
        next.id = uid();
        next.createdAt = Date.now();
        next.isCurrent = true;
        const history = await db.conclusions
          .where("questionId")
          .equals(value.questionId)
          .toArray();
        next.version = Math.max(0, ...history.map((c) => c.version)) + 1;
        await db.conclusions
          .where("questionId")
          .equals(value.questionId)
          .modify({ isCurrent: false });
        await db.conclusions.add(next);
      } else await db[kind].put(next);
      await touch(value.questionId);
      await activity(
        value.questionId,
        `${old ? "修改" : "添加"}${kindNames[kind]}`,
      );
      return next;
    },
  );
}
export async function removeRecord(kind: Kind, item: RecordItem) {
  if (kind === "conclusions") throw new Error("结论历史只读，请创建新版本。");
  return db.transaction(
    "rw",
    [db[kind], db.attachments, db.questions, db.activities],
    async () => {
      await db[kind].delete(item.id);
      if (item.attachmentId) await db.attachments.delete(item.attachmentId);
      await touch(item.questionId);
      await activity(item.questionId, `删除${kindNames[kind]}`);
    },
  );
}
export async function moveSubQuestion(item: RecordItem, direction: -1 | 1) {
  return db.transaction(
    "rw",
    [db.subQuestions, db.questions, db.activities],
    async () => {
      const rows = await db.subQuestions
        .where("questionId")
        .equals(item.questionId)
        .sortBy("sortOrder");
      const i = rows.findIndex((row) => row.id === item.id),
        j = i + direction;
      if (!rows[j]) return;
      [rows[i], rows[j]] = [rows[j], rows[i]];
      await db.subQuestions.bulkPut(
        rows.map((row, index) => ({
          ...row,
          sortOrder: index,
          revision: row.revision + 1,
        })),
      );
      await touch(item.questionId);
      await activity(item.questionId, "调整子问题顺序");
    },
  );
}
export async function saveInspiration(item: Inspiration) {
  if (!item.content.trim()) throw new Error("请先写下一个想法。");
  return db.transaction("rw", db.inspirations, async () => {
    const old = await db.inspirations.get(item.id);
    if (old && old.revision !== item.revision)
      throw new Error("灵感已在另一窗口修改，请重新打开。");
    await db.inspirations.put({
      ...item,
      content: item.content.trim(),
      updatedAt: Date.now(),
      revision: item.revision + 1,
    });
  });
}
export async function convertInspiration(id: string) {
  return db.transaction(
    "rw",
    [
      db.inspirations,
      db.questions,
      db.settings,
      db.tags,
      db.questionTags,
      db.activities,
    ],
    async () => {
      const item = await db.inspirations.get(id);
      if (!item) throw new Error("灵感不存在。");
      if (
        item.linkedQuestionId &&
        (await db.questions.get(item.linkedQuestionId))
      )
        return (await db.questions.get(item.linkedQuestionId))!;
      const question = await createInside({
        title: item.content.slice(0, 500),
        description: item.notes,
        categoryId: null,
        background: null,
        initialThought: null,
        tags: [],
      });
      await db.inspirations.update(id, {
        linkedQuestionId: question.id,
        status: "converted",
        revision: item.revision + 1,
        updatedAt: Date.now(),
      });
      return question;
    },
  );
}
export async function saveCategory(category: Category) {
  if (!category.name.trim()) throw new Error("分类名称不能为空。");
  if (!/^#[0-9a-f]{6}$/i.test(category.color))
    throw new Error("请选择有效颜色。");
  await db.categories.put({
    ...category,
    name: category.name.trim(),
    updatedAt: Date.now(),
  });
}
export async function deleteCategory(id: string) {
  return db.transaction(
    "rw",
    [db.categories, db.questions, db.activities],
    async () => {
      const affected = await db.questions
        .where("categoryId")
        .equals(id)
        .toArray();
      for (const question of affected) {
        await db.questions.update(question.id, {
          categoryId: null,
          revision: question.revision + 1,
          updatedAt: Date.now(),
        });
        await activity(question.id, "调整分类");
      }
      await db.categories.delete(id);
    },
  );
}
export async function linkQuestions(questionId: string, relatedId: string) {
  if (!relatedId || questionId === relatedId)
    throw new Error("请选择另一份档案。");
  await db.transaction(
    "rw",
    [db.relatedQuestions, db.questions, db.activities],
    async () => {
      if (
        !(await db.questions.get(relatedId)) ||
        !(await db.questions.get(questionId))
      )
        throw new Error("关联档案不存在。");
      await db.relatedQuestions.put({
        id: [questionId, relatedId].sort().join(":"),
        questionId,
        relatedId,
      });
      await touch(questionId);
      await activity(questionId, "关联问题");
    },
  );
}
export async function bundle(id: string) {
  const question = await db.questions.get(id);
  if (!question) throw new Error("档案不存在。");
  const entries = await Promise.all(
    kinds.map((kind) => db[kind].where("questionId").equals(id).toArray()),
  );
  return {
    question,
    entries: Object.fromEntries(
      kinds.map((kind, i) => [kind, entries[i]]),
    ) as Record<Kind, RecordItem[]>,
  };
}
export async function markOpened(id: string) {
  await db.questions.update(id, { lastOpenedAt: Date.now() });
}
export async function unlinkQuestions(id: string) {
  await db.transaction(
    "rw",
    [db.relatedQuestions, db.questions, db.activities],
    async () => {
      const relation = await db.relatedQuestions.get(id);
      if (!relation) return;
      await db.relatedQuestions.delete(id);
      for (const questionId of [relation.questionId, relation.relatedId])
        if (await db.questions.get(questionId)) {
          await touch(questionId);
          await activity(questionId, "解除问题关联");
        }
    },
  );
}
export async function deleteInspiration(id: string) {
  await db.inspirations.delete(id);
}
export async function searchIndex(): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  for (const q of await db.questions.toArray())
    result.set(
      q.id,
      [
        q.title,
        q.description,
        plain(q.background),
        plain(q.initialThought),
        plain(q.nextThought),
      ].join(" "),
    );
  for (const kind of kinds)
    for (const item of await db[kind].toArray()) {
      const text = Object.entries(item)
        .map(([key, value]) =>
          ["id", "questionId"].includes(key)
            ? ""
            : typeof value === "string"
              ? value
              : typeof value === "object"
                ? plain(value as Rich)
                : "",
        )
        .join(" ");
      result.set(
        item.questionId,
        (result.get(item.questionId) || "") + " " + text,
      );
    }
  const tags = new Map((await db.tags.toArray()).map((t) => [t.id, t.name]));
  for (const relation of await db.questionTags.toArray())
    result.set(
      relation.questionId,
      (result.get(relation.questionId) || "") +
        " " +
        (tags.get(relation.tagId) || ""),
    );
  return result;
}
