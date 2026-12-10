import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../database/db";
import type { RecordItem, Kind, Rich } from "../types/models";
import { RichEditor } from "../components/RichEditor";
import { Button, IconButton } from "../components/ui";
import { date, download, plain, safeUrl } from "../services/content";
import {
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  Check,
  Paperclip,
} from "lucide-react";
const sourceNames = {
  personal: "个人观点",
  external: "外部资料",
  ai: "AI 观点",
  other: "其他 / 待验证",
};
export function RecordView({
  kind,
  item,
  edit,
  remove,
  move,
  canMoveUp = true,
  canMoveDown = true,
  complete,
}: {
  kind: Kind;
  item: RecordItem;
  edit: () => void;
  remove: () => void;
  move?: (direction: -1 | 1) => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  complete?: () => void;
}) {
  const rich = (value: Rich, label: string) =>
    value && plain(value).trim() ? (
      <div className="record-rich">
        <h4>{label}</h4>
        <RichEditor value={value} readOnly label={label} />
      </div>
    ) : null;
  return (
    <article
      className={`record-block source-${kind === "opinions" ? item.sourceType : "neutral"} ${kind === "conclusions" && item.isCurrent ? "current-conclusion" : ""}`}
    >
      <header>
        <div>
          {kind === "opinions" && (
            <span className="tag">
              {sourceNames[item.sourceType]}{" "}
              {item.sourceName && `· ${item.sourceName}`}
            </span>
          )}
          {kind === "conclusions" && (
            <span className="eyebrow">
              VERSION {String(item.version).padStart(2, "0")} ·{" "}
              {item.isCurrent ? "当前结论" : "历史版本 · 只读"}
            </span>
          )}
          <h3>{item.title}</h3>
        </div>
        <div className="inline-actions">
          {kind === "subQuestions" && (
            <>
              <IconButton
                label="上移子问题"
                disabled={!canMoveUp}
                onClick={() => move?.(-1)}
              >
                <ChevronUp size={17} />
              </IconButton>
              <IconButton
                label="下移子问题"
                disabled={!canMoveDown}
                onClick={() => move?.(1)}
              >
                <ChevronDown size={17} />
              </IconButton>
            </>
          )}
          {kind !== "conclusions" && (
            <>
              <IconButton label={`编辑${item.title}`} onClick={edit}>
                <Pencil size={16} />
              </IconButton>
              <IconButton label={`删除${item.title}`} onClick={remove}>
                <Trash2 size={16} />
              </IconButton>
            </>
          )}
        </div>
      </header>
      {kind === "subQuestions" && (
        <>
          <p className="preserve-lines">{item.description}</p>
          <Button variant="secondary small" onClick={complete}>
            <Check size={15} />
            {item.status === "completed" ? "已完成 · 重新开启" : "标记完成"}
          </Button>
        </>
      )}
      {kind === "references" && (
        <>
          <p className="metadata">
            {
              {
                web: "网页",
                paper: "论文",
                book: "书籍",
                excerpt: "摘录",
                image: "图片",
                attachment: "附件",
              }[item.type]
            }
            {item.author && ` · ${item.author}`}
            {item.publisher && ` · ${item.publisher}`}
            {item.publishedAt && ` · ${date(item.publishedAt)}`}
          </p>
          {item.url && safeUrl(item.url) && (
            <a
              className="source-link"
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {item.url}
            </a>
          )}
          {rich(item.summary, "摘要 / 摘录")}
          {rich(item.notes, "个人批注")}
          {item.attachmentId && <AttachmentView id={item.attachmentId} />}
        </>
      )}
      {kind === "opinions" && (
        <>
          {rich(item.content, "观点内容")}
          {rich(item.supportingEvidence, "支持依据")}
          {rich(item.opposingEvidence, "反对依据")}
        </>
      )}
      {kind === "conversations" && (
        <>
          <p className="metadata">
            {item.provider || "AI 工具"} · {date(item.discussedAt)}
          </p>
          {rich(item.userPrompt, "我的提问")}
          {rich(item.aiResponse, "AI 回答")}
          {rich(item.personalReflection, "个人反思")}
          <small>AI 生成的内容不等同于经过核实的事实。</small>
        </>
      )}
      {kind === "conclusions" && (
        <>
          {rich(item.content, "目前形成的理解")}
          {rich(item.evidence, "主要依据")}
          {rich(item.revisedFromInitial, "对初始观点的修正")}
          {rich(item.unresolvedIssues, "未解决的问题")}
          <p className="metadata">{date(item.createdAt, true)}</p>
          <Button variant="secondary small" onClick={edit}>
            {item.isCurrent ? "继续修订，创建新版本" : "以此版本继续修订"}
          </Button>
        </>
      )}
    </article>
  );
}
function AttachmentView({ id }: { id: string }) {
  const attachment = useLiveQuery(() => db.attachments.get(id), [id]);
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!attachment) return;
    const value = URL.createObjectURL(attachment.blob);
    setUrl(value);
    return () => URL.revokeObjectURL(value);
  }, [attachment]);
  if (!attachment) return <p className="error-message">附件暂时无法读取。</p>;
  return (
    <div className="attachment-view">
      {/^image\/(png|jpeg|webp)$/.test(attachment.mimeType) && url && (
        <img src={url} alt={attachment.fileName} />
      )}
      <Button
        variant="secondary small"
        onClick={() => download(attachment.blob, attachment.fileName)}
      >
        <Paperclip size={16} />
        {attachment.fileName} · {(attachment.size / 1024).toFixed(1)} KB
      </Button>
    </div>
  );
}
