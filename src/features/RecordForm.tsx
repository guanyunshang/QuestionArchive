import { useState } from "react";
import type { Kind, RecordItem, Rich } from "../types/models";
import { kindNames } from "../types/models";
import { saveRecord } from "../database/repository";
import { Modal, Field, Button, ErrorText } from "../components/ui";
import { RichEditor } from "../components/RichEditor";
import { useApp } from "../app/context";
import { errorMessage } from "../services/content";
const dateInput = (n: number | null) =>
  n
    ? new Date(n - new Date(n).getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 10)
    : "";
export function RecordForm({
  kind,
  item,
  onClose,
}: {
  kind: Kind;
  item: RecordItem;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(item),
    [file, setFile] = useState<File>(),
    [dirty, setDirty] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const { confirm, notify } = useApp();
  const update = <K extends keyof RecordItem>(key: K, value: RecordItem[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setDirty(true);
  };
  const close = async () => {
    if (!dirty || (await confirm("当前填写的内容尚未保存，确定关闭吗？")))
      onClose();
  };
  const rich = (key: keyof RecordItem, label: string) => (
    <div className="field" key={key}>
      <span>{label}</span>
      <RichEditor
        label={label}
        value={draft[key] as Rich}
        onChange={(next) => update(key, next as never)}
      />
    </div>
  );
  return (
    <Modal
      title={`${kind === "conclusions" ? "保存新结论版本" : item.revision ? "编辑" : "添加"}${kind === "conclusions" ? "" : kindNames[kind]}`}
      onClose={() => void close()}
      wide
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await saveRecord(kind, draft, file);
            notify(
              kind === "conclusions"
                ? "新的结论版本已保存，历史版本保持不变。"
                : `${kindNames[kind]}已保存。`,
            );
            onClose();
          } catch (err) {
            setError(errorMessage(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        {kind === "conclusions" && (
          <p className="notice">这次保存将创建新的结论版本，旧版本始终保留。</p>
        )}
        <Field label="标题 *">
          <input
            required
            autoFocus
            value={draft.title}
            maxLength={500}
            onChange={(e) => update("title", e.target.value)}
            placeholder={
              kind === "conclusions" ? "为这次理解写一个标题" : "记录的标题"
            }
          />
        </Field>
        {kind === "subQuestions" && (
          <>
            <Field label="说明">
              <textarea
                rows={4}
                value={draft.description}
                onChange={(e) => update("description", e.target.value)}
              />
            </Field>
            <Field label="完成状态">
              <select
                value={draft.status}
                onChange={(e) =>
                  update("status", e.target.value as RecordItem["status"])
                }
              >
                <option value="pending">待探索</option>
                <option value="completed">已完成</option>
              </select>
            </Field>
          </>
        )}
        {kind === "references" && (
          <>
            <div className="form-grid">
              <Field label="资料类型">
                <select
                  value={draft.type}
                  onChange={(e) =>
                    update("type", e.target.value as RecordItem["type"])
                  }
                >
                  {Object.entries({
                    web: "网页",
                    paper: "论文",
                    book: "书籍",
                    excerpt: "文字摘录",
                    image: "图片",
                    attachment: "本地附件",
                  }).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="发布日期">
                <input
                  type="date"
                  value={dateInput(draft.publishedAt)}
                  onChange={(e) =>
                    update(
                      "publishedAt",
                      e.target.value
                        ? new Date(e.target.value).getTime()
                        : null,
                    )
                  }
                />
              </Field>
            </div>
            <Field label="来源链接">
              <input
                type="url"
                value={draft.url}
                placeholder="https://"
                onChange={(e) => update("url", e.target.value)}
              />
            </Field>
            <div className="form-grid">
              <Field label="作者">
                <input
                  value={draft.author}
                  onChange={(e) => update("author", e.target.value)}
                />
              </Field>
              <Field label="出版方 / 机构">
                <input
                  value={draft.publisher}
                  onChange={(e) => update("publisher", e.target.value)}
                />
              </Field>
            </div>
            <Field
              label="本地附件"
              hint="单文件不超过 20 MB，保存在本机浏览器；选择新文件将替换该记录的旧附件。"
            >
              <input
                type="file"
                accept={
                  draft.type === "image"
                    ? "image/png,image/jpeg,image/webp"
                    : undefined
                }
                onChange={(e) => {
                  setFile(e.target.files?.[0]);
                  setDirty(true);
                }}
              />
            </Field>
            {rich("summary", "资料摘要 / 摘录")}
            {rich("notes", "个人批注")}
          </>
        )}
        {kind === "opinions" && (
          <>
            <div className="form-grid">
              <Field label="观点来源">
                <select
                  value={draft.sourceType}
                  onChange={(e) =>
                    update(
                      "sourceType",
                      e.target.value as RecordItem["sourceType"],
                    )
                  }
                >
                  <option value="personal">个人观点</option>
                  <option value="external">外部资料</option>
                  <option value="ai">AI 观点</option>
                  <option value="other">其他 / 待验证</option>
                </select>
              </Field>
              <Field label="来源名称">
                <input
                  value={draft.sourceName}
                  onChange={(e) => update("sourceName", e.target.value)}
                />
              </Field>
            </div>
            {rich("content", "观点内容")}
            {rich("supportingEvidence", "支持依据")}
            {rich("opposingEvidence", "反对依据")}
          </>
        )}
        {kind === "conversations" && (
          <>
            <p className="notice">
              AI
              生成的内容不等同于经过核实的事实。这里仅保存手动记录，不会发送内容到
              AI 服务。
            </p>
            <div className="form-grid">
              <Field label="AI 工具名称">
                <input
                  value={draft.provider}
                  onChange={(e) => update("provider", e.target.value)}
                  placeholder="例如：ChatGPT"
                />
              </Field>
              <Field label="讨论日期">
                <input
                  type="date"
                  required
                  value={dateInput(draft.discussedAt)}
                  onChange={(e) =>
                    update("discussedAt", new Date(e.target.value).getTime())
                  }
                />
              </Field>
            </div>
            {rich("userPrompt", "提问内容")}
            {rich("aiResponse", "AI 回答")}
            {rich("personalReflection", "个人反思")}
          </>
        )}
        {kind === "conclusions" && (
          <>
            {rich("content", "目前形成的理解")}
            {rich("evidence", "主要依据")}
            {rich("revisedFromInitial", "对初始观点的修正")}
            {rich("unresolvedIssues", "未解决的问题")}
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
            {busy
              ? "正在保存……"
              : kind === "conclusions"
                ? "保存新版本"
                : "保存记录"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
