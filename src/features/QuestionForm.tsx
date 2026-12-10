import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../database/db";
import { createQuestion, updateQuestion } from "../database/repository";
import type { Question, Rich } from "../types/models";
import { Modal, Field, Button, ErrorText } from "../components/ui";
import { RichEditor } from "../components/RichEditor";
import { useApp } from "../app/context";
import { errorMessage } from "../services/content";
export function QuestionForm({
  question,
  tags = [],
  onClose,
  onSaved,
}: {
  question?: Question;
  tags?: string[];
  onClose: () => void;
  onSaved: (question: Question) => void;
}) {
  const { confirm, notify } = useApp();
  const categories = useLiveQuery(
    () => db.categories.orderBy("sortOrder").toArray(),
    [],
    [],
  );
  const [title, setTitle] = useState(question?.title || ""),
    [description, setDescription] = useState(question?.description || ""),
    [categoryId, setCategoryId] = useState(question?.categoryId || ""),
    [tagText, setTagText] = useState(tags.join("，"));
  const [background, setBackground] = useState<Rich>(
      question?.background || null,
    ),
    [initialThought, setInitialThought] = useState<Rich>(
      question?.initialThought || null,
    );
  const [dirty, setDirty] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const close = async () => {
    if (
      !dirty ||
      (await confirm("确定放弃这次记录吗？当前填写的内容尚未保存。"))
    )
      onClose();
  };
  return (
    <Modal
      title={question ? "编辑问题档案" : "记录一个新问题"}
      onClose={() => void close()}
      wide
    >
      <p className="muted">从一个疑问开始，建立属于它的档案。</p>
      <form
        onChange={() => setDirty(true)}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            const draft = {
              title,
              description,
              categoryId: categoryId || null,
              background,
              initialThought,
              tags: tagText.split(/[,，、]/),
            };
            const saved = question
              ? await updateQuestion(
                  question.id,
                  { title, description, categoryId: categoryId || null },
                  question.revision,
                  draft.tags,
                )
              : await createQuestion(draft);
            notify(
              question
                ? "档案已更新。"
                : "档案已建立。接下来，可以慢慢完善它。",
            );
            onSaved(saved);
          } catch (err) {
            setError(errorMessage(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="问题标题 *">
          <input
            required
            maxLength={500}
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="你想弄明白什么？"
          />
        </Field>
        <Field label="简单描述">
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="留下一点关于这个疑问的线索……"
          />
        </Field>
        <div className="form-grid">
          <Field label="所属分类">
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">未分类</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="标签" hint="用逗号分隔多个标签">
            <input
              value={tagText}
              onChange={(e) => setTagText(e.target.value)}
              placeholder="例如：认知，生活"
            />
          </Field>
        </div>
        {!question && (
          <>
            <div className="field">
              <span>问题背景</span>
              <RichEditor
                label="问题背景"
                value={background}
                onChange={(next) => {
                  setBackground(next);
                  setDirty(true);
                }}
              />
            </div>
            <div className="field">
              <span>最初的想法</span>
              <RichEditor
                label="最初的想法"
                value={initialThought}
                onChange={(next) => {
                  setInitialThought(next);
                  setDirty(true);
                }}
              />
            </div>
          </>
        )}
        <ErrorText>{error}</ErrorText>
        <div className="form-actions">
          <Button
            type="button"
            variant="secondary"
            onClick={() => void close()}
          >
            取消
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "正在保存……" : question ? "保存修改" : "创建档案"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
