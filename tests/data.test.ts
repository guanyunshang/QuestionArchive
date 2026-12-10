import "fake-indexeddb/auto";
import { beforeEach, afterAll, describe, it, expect } from "vitest";
import JSZip from "jszip";
import { db, tableNames } from "../src/database/db";
import {
  createQuestion,
  deleteQuestion,
  updateQuestion,
  saveSection,
  saveRecord,
  convertInspiration,
  saveInspiration,
  deleteCategory,
} from "../src/database/repository";
import { newRecord } from "../src/types/models";
import { textDoc, plain } from "../src/services/content";
import {
  createBackup,
  inspectBackup,
  restoreBackup,
} from "../src/services/backup";
const draft = (title = "中文问题") => ({
  title,
  description: "真实内容",
  categoryId: "default-0",
  background: null,
  initialThought: null,
  tags: ["认知", "中文"],
});
beforeEach(async () => {
  await db.delete();
  await db.open();
});
afterAll(() => db.close());
describe("档案持久化与事务", () => {
  it("并发创建时编号唯一，删除后不复用，关闭重开仍存在", async () => {
    const [a, b] = await Promise.all([
      createQuestion(draft("A")),
      createQuestion(draft("B")),
    ]);
    expect(new Set([a.fileNumber, b.fileNumber]).size).toBe(2);
    await deleteQuestion(b.id);
    const c = await createQuestion(draft("C"));
    expect(c.fileNumber).toBe(3);
    db.close();
    await db.open();
    expect((await db.questions.get(a.id))?.title).toBe("A");
  });
  it("拒绝空标题并保留原数据", async () => {
    const q = await createQuestion(draft());
    await expect(updateQuestion(q.id, { title: "" })).rejects.toThrow();
    expect((await db.questions.get(q.id))?.title).toBe(q.title);
  });
  it("旧修订不能静默覆盖另一窗口的编辑", async () => {
    const q = await createQuestion(draft());
    await updateQuestion(q.id, { description: "窗口 A" }, q.revision);
    await expect(
      updateQuestion(q.id, { description: "窗口 B" }, q.revision),
    ).rejects.toThrow("其他窗口");
    expect((await db.questions.get(q.id))?.description).toBe("窗口 A");
  });
  it("富文本分区保存不覆盖其他分区，拒绝过时基线", async () => {
    const q = await createQuestion(draft());
    await saveSection(q.id, "background", textDoc("背景 A"), null);
    await saveSection(q.id, "initialThought", textDoc("初始想法"), null);
    await expect(
      saveSection(q.id, "background", textDoc("背景 B"), null),
    ).rejects.toThrow("其他窗口");
    const current = await db.questions.get(q.id);
    expect(plain(current!.background)).toContain("背景 A");
    expect(plain(current!.initialThought)).toContain("初始想法");
  });
  it("结论生成递增版本，始终只有一个当前版本", async () => {
    const q = await createQuestion(draft());
    const first = await saveRecord("conclusions", {
      ...newRecord(q.id),
      title: "初次理解",
      content: textDoc("一"),
    });
    await saveRecord("conclusions", {
      ...first,
      title: "修订理解",
      content: textDoc("二"),
    });
    const history = await db.conclusions
      .where("questionId")
      .equals(q.id)
      .sortBy("version");
    expect(history.map((c) => c.version)).toEqual([1, 2]);
    expect(history.filter((c) => c.isCurrent)).toHaveLength(1);
    expect(plain(history[0].content)).toContain("一");
  });
  it("灵感转换保留来源关联，多次转换不重复创建", async () => {
    const id = crypto.randomUUID();
    await saveInspiration({
      id,
      content: "灵感",
      notes: "注释",
      status: "inbox",
      linkedQuestionId: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      revision: 0,
    });
    const a = await convertInspiration(id),
      b = await convertInspiration(id);
    expect(a.id).toBe(b.id);
    expect(await db.questions.count()).toBe(1);
    expect((await db.inspirations.get(id))?.linkedQuestionId).toBe(a.id);
  });
  it("删除分类保留档案；删除档案级联删除资料与附件", async () => {
    const q = await createQuestion(draft());
    await saveRecord(
      "references",
      { ...newRecord(q.id), title: "图片", type: "image" },
      new File(["abc"], "test.png", { type: "image/png" }),
    );
    await deleteCategory("default-0");
    expect((await db.questions.get(q.id))?.categoryId).toBeNull();
    await deleteQuestion(q.id);
    expect(await db.references.count()).toBe(0);
    expect(await db.attachments.count()).toBe(0);
  });
});
describe("备份与恢复的数据安全", () => {
  it("完整 ZIP 包含真实附件，替换恢复可重建相同内容", async () => {
    const q = await createQuestion(draft());
    await saveRecord(
      "references",
      { ...newRecord(q.id), title: "本地资料", type: "attachment" },
      new File(["附件内容"], "中文.txt", { type: "text/plain" }),
    );
    const backup = await createBackup();
    const plan = await inspectBackup(new File([backup], "backup.zip"));
    expect(plan.questionCount).toBe(1);
    expect(plan.attachmentCount).toBe(1);
    await deleteQuestion(q.id);
    await restoreBackup(plan, "replace");
    expect((await db.questions.get(q.id))?.title).toBe(q.title);
    expect(await (await db.attachments.toArray())[0].blob.text()).toBe(
      "附件内容",
    );
  });
  it("损坏文件与校验不匹配均拒绝，现有数据不变", async () => {
    const q = await createQuestion(draft());
    await expect(
      inspectBackup(new File(["not zip"], "broken.zip")),
    ).rejects.toThrow();
    const zip = await JSZip.loadAsync(
      await (await createBackup()).arrayBuffer(),
    );
    zip.file("database.json", "{}");
    await expect(
      inspectBackup(
        new File(
          [await zip.generateAsync({ type: "uint8array" })],
          "broken.zip",
        ),
      ),
    ).rejects.toThrow("校验");
    expect((await db.questions.get(q.id))?.title).toBe(q.title);
  });
  it("合并保留已有同 ID 档案；新档案编号冲突会重新分配", async () => {
    const a = await createQuestion(draft("A"));
    const plan = await inspectBackup(new File([await createBackup()], "a.zip"));
    await updateQuestion(a.id, { title: "本地更新" });
    const incoming = structuredClone(plan.data.questions[0]);
    incoming.id = crypto.randomUUID();
    incoming.title = "新增档案";
    plan.data.questions.push(incoming);
    const result = await restoreBackup(plan, "merge");
    expect(result).toEqual({ added: 1, skipped: 1 });
    expect((await db.questions.get(a.id))?.title).toBe("本地更新");
    const rows = await db.questions.toArray();
    expect(new Set(rows.map((q) => q.fileNumber)).size).toBe(2);
  });
  it("写入中途失败时事务回滚，不清空现有数据", async () => {
    const q = await createQuestion(draft("需要保护的记录"));
    const plan = await inspectBackup(new File([await createBackup()], "a.zip"));
    const fail = () => {
      throw new Error("模拟存储空间不足");
    };
    db.questions.hook("creating", fail);
    try {
      await expect(restoreBackup(plan, "replace")).rejects.toThrow("模拟存储");
    } finally {
      db.questions.hook("creating").unsubscribe(fail);
    }
    expect((await db.questions.get(q.id))?.title).toBe("需要保护的记录");
  });
  it("原始存储中不写入任何云端数据路径或凭据", async () => {
    await createQuestion(draft());
    expect(tableNames).toContain("settings");
    const settings = await db.settings.toArray();
    expect(settings.map((s) => s.id)).toEqual(["fileCounter"]);
  });
  it("合并时跨档案附件 ID 冲突会重映射，不会错用另一档案的附件", async () => {
    const q = await createQuestion(draft());
    await saveRecord(
      "references",
      { ...newRecord(q.id), title: "原始附件", type: "attachment" },
      new File(["original"], "test.txt"),
    );
    const plan = await inspectBackup(new File([await createBackup()], "a.zip"));
    const newId = crypto.randomUUID();
    plan.data.questions[0].id = newId;
    for (const name of [
      "references",
      "attachments",
      "activities",
      "questionTags",
    ] as const)
      for (const row of plan.data[name]) row.questionId = newId;
    await restoreBackup(plan, "merge");
    const references = await db.references.toArray();
    expect(references).toHaveLength(2);
    expect(new Set(references.map((row) => row.attachmentId)).size).toBe(2);
    for (const row of references) {
      expect((await db.attachments.get(row.attachmentId!))?.questionId).toBe(
        row.questionId,
      );
    }
  });
  it("即使校验和被重算，含脚本链接的富文本也不能导入", async () => {
    await createQuestion(draft());
    const zip = await JSZip.loadAsync(
      await (await createBackup()).arrayBuffer(),
    );
    const data = JSON.parse(await zip.file("database.json")!.async("string"));
    data.questions[0].background = {
      type: "doc",
      content: [{ type: "image", attrs: { src: "javascript:alert(1)" } }],
    };
    const bytes = new TextEncoder().encode(JSON.stringify(data));
    zip.file("database.json", bytes);
    const manifest = JSON.parse(
      await zip.file("manifest.json")!.async("string"),
    );
    manifest.databaseHash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    )
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("");
    zip.file("manifest.json", JSON.stringify(manifest));
    await expect(
      inspectBackup(
        new File([await zip.generateAsync({ type: "uint8array" })], "bad.zip"),
      ),
    ).rejects.toThrow();
    expect(await db.questions.count()).toBe(1);
  });
});
