import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowLeft,
  Plus,
  Star,
  Download,
  Pencil,
  Trash2,
  Link2,
  X,
} from "lucide-react";
import { db } from "../database/db";
import {
  updateQuestion,
  deleteQuestion,
  saveSection,
  saveRecord,
  removeRecord,
  moveSubQuestion,
  markOpened,
  linkQuestions,
  unlinkQuestions,
} from "../database/repository";
import {
  kinds,
  kindNames,
  statuses,
  newRecord,
  type Kind,
  type RecordItem,
  type Status,
} from "../types/models";
import { useApp } from "../app/context";
import { Button, Empty, IconButton, Modal, Field } from "../components/ui";
import { AutoSaveEditor } from "../components/RichEditor";
import { QuestionForm } from "../features/QuestionForm";
import { RecordForm } from "../features/RecordForm";
import { RecordView } from "../features/RecordView";
import { ExportDialog } from "../features/ExportDialog";
import { date, fileNo, errorMessage } from "../services/content";
const chapters = [
  ["background", "THE QUESTION", "问题背景"],
  ["initialThought", "INITIAL THOUGHTS", "最初的想法"],
  ["subQuestions", "BREAK IT DOWN", "把问题拆开"],
  ["references", "REFERENCE ARCHIVE", "资料与证据"],
  ["opinions", "PERSPECTIVES", "观点与不同解释"],
  ["conversations", "AI CONVERSATIONS", "与 AI 的讨论"],
  ["conclusions", "CURRENT UNDERSTANDING", "目前形成的理解"],
  ["nextThought", "WHAT’S NEXT", "后续思考"],
  ["related", "RELATED FILES", "相关问题"],
];
export default function QuestionDetail() {
  const { id = "" } = useParams(),
    navigate = useNavigate(),
    { notify, confirm } = useApp();
  const [editing, setEditing] = useState(false),
    [record, setRecord] = useState<{ kind: Kind; item: RecordItem } | null>(
      null,
    ),
    [exporting, setExporting] = useState(false),
    [history, setHistory] = useState(false),
    [linking, setLinking] = useState(false),
    [relatedId, setRelatedId] = useState(""),
    [extending, setExtending] = useState(false);
  const data = useLiveQuery(async () => {
    const question = await db.questions.get(id);
    const records = await Promise.all(
      kinds.map((kind) => db[kind].where("questionId").equals(id).toArray()),
    );
    const joins = await db.questionTags
      .where("questionId")
      .equals(id)
      .toArray();
    const tags = await db.tags.bulkGet(joins.map((j) => j.tagId));
    return {
      question,
      records: Object.fromEntries(
        kinds.map((k, i) => [
          k,
          records[i].sort((a, b) =>
            k === "subQuestions"
              ? a.sortOrder - b.sortOrder
              : b.createdAt - a.createdAt,
          ),
        ]),
      ) as Record<Kind, RecordItem[]>,
      tags: tags.filter(Boolean).map((t) => t!.name),
      category: question?.categoryId
        ? await db.categories.get(question.categoryId)
        : undefined,
      questions: await db.questions.toArray(),
      related: await db.relatedQuestions
        .filter((r) => r.questionId === id || r.relatedId === id)
        .toArray(),
    };
  }, [id]);
  useEffect(() => {
    void markOpened(id).catch(() => {});
    setHistory(false);
  }, [id]);
  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (error) {
      notify(errorMessage(error), true);
    }
  };
  if (!data) return <p className="loading-screen">正在读取档案……</p>;
  const q = data.question;
  if (!q)
    return (
      <Empty action="返回档案列表" onAction={() => navigate("/archives")}>
        这份档案已不存在。
      </Empty>
    );
  return (
    <div className="detail-page">
      <Link className="back-link" to="/archives">
        <ArrowLeft size={16} />
        返回问题档案
      </Link>
      <header className="detail-cover">
        <div className="detail-file">
          <span>{fileNo(q.fileNumber)}</span>
          <span>QUESTION ARCHIVE</span>
        </div>
        <div className="detail-heading">
          <div>
            <p className="eyebrow">
              {data.category?.name || "未分类"} · {statuses[q.status]}
            </p>
            <h1>{q.title}</h1>
            <p className="detail-description">{q.description}</p>
            <div className="tag-row">
              {data.tags.map((tag) => (
                <Link
                  className="tag"
                  key={tag}
                  to={`/archives?tag=${encodeURIComponent(tag)}`}
                >
                  #{tag}
                </Link>
              ))}
            </div>
          </div>
          <span className="detail-symbol" aria-hidden="true">
            Q.
          </span>
        </div>
        <div className="detail-meta">
          <span>
            创建于 {date(q.createdAt)} · 更新于 {date(q.updatedAt)}
          </span>
          <div className="inline-actions">
            <select
              aria-label="档案状态"
              value={q.status}
              onChange={(e) =>
                void run(() =>
                  updateQuestion(id, { status: e.target.value as Status }),
                )
              }
            >
              {Object.entries(statuses).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <IconButton
              label={q.isFavorite ? "取消收藏" : "收藏档案"}
              onClick={() =>
                void run(() =>
                  updateQuestion(id, { isFavorite: !q.isFavorite }),
                )
              }
            >
              <Star size={19} fill={q.isFavorite ? "currentColor" : "none"} />
            </IconButton>
            <IconButton label="编辑档案信息" onClick={() => setEditing(true)}>
              <Pencil size={18} />
            </IconButton>
            <Button
              variant="secondary small"
              onClick={() => setExporting(true)}
            >
              <Download size={16} />
              导出
            </Button>
            <IconButton
              label="删除档案"
              onClick={async () => {
                if (
                  await confirm(
                    "确定删除这份档案及全部关联内容吗？此操作不可撤销，建议先导出备份。",
                  )
                )
                  void run(async () => {
                    await deleteQuestion(id);
                    navigate("/archives");
                    notify("档案已删除。");
                  });
              }}
            >
              <Trash2 size={18} />
            </IconButton>
          </div>
        </div>
      </header>
      <div className="detail-layout">
        <aside className="detail-toc">
          <p className="eyebrow">IN THIS FILE</p>
          {chapters.map(([key, , name], i) => (
            <button
              key={key}
              onClick={() =>
                document.getElementById(`chapter-${key}`)?.scrollIntoView({
                  behavior: matchMedia("(prefers-reduced-motion: reduce)")
                    .matches
                    ? "instant"
                    : "smooth",
                  block: "start",
                })
              }
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
              {name}
            </button>
          ))}
          <div className="margin-note">
            一个问题的结束，
            <br />
            也可能是另一个
            <br />
            问题的开始。
          </div>
        </aside>
        <div className="detail-content">
          {chapters.map(([key, english, name]) => (
            <section className="detail-section" id={`chapter-${key}`} key={key}>
              <header className="section-heading">
                <div>
                  <p className="eyebrow">{english}</p>
                  <h2>{name}</h2>
                </div>
                {kinds.includes(key as Kind) && (
                  <Button
                    variant="secondary small"
                    onClick={() =>
                      setRecord({ kind: key as Kind, item: newRecord(id) })
                    }
                  >
                    <Plus size={16} />
                    {key === "conclusions"
                      ? "保存新结论"
                      : `添加${kindNames[key as Kind]}`}
                  </Button>
                )}
              </header>
              {["background", "initialThought", "nextThought"].includes(
                key,
              ) && (
                <AutoSaveEditor
                  key={`${id}-${key}`}
                  label={name}
                  value={
                    q[key as "background" | "initialThought" | "nextThought"]
                  }
                  save={(next, previous) =>
                    saveSection(
                      id,
                      key as "background" | "initialThought" | "nextThought",
                      next,
                      previous,
                    )
                  }
                />
              )}
              {kinds.includes(key as Kind) && (
                <>
                  {key === "conclusions" &&
                    data.records.conclusions.length > 1 && (
                      <Button
                        variant="text small"
                        onClick={() => setHistory(!history)}
                      >
                        {history
                          ? "收起过往结论"
                          : `查看过往结论（${data.records.conclusions.length - 1}）`}
                      </Button>
                    )}
                  {data.records[key as Kind]
                    .filter(
                      (item) =>
                        key !== "conclusions" || item.isCurrent || history,
                    )
                    .map((item, index) => (
                      <RecordView
                        key={item.id}
                        kind={key as Kind}
                        item={item}
                        canMoveUp={index > 0}
                        canMoveDown={
                          index < data.records.subQuestions.length - 1
                        }
                        edit={() => setRecord({ kind: key as Kind, item })}
                        remove={async () => {
                          if (await confirm(`确定删除“${item.title}”吗？`))
                            void run(() => removeRecord(key as Kind, item));
                        }}
                        move={(direction) =>
                          void run(() => moveSubQuestion(item, direction))
                        }
                        complete={() =>
                          void run(() =>
                            saveRecord("subQuestions", {
                              ...item,
                              status:
                                item.status === "completed"
                                  ? "pending"
                                  : "completed",
                            }),
                          )
                        }
                      />
                    ))}
                  {!data.records[key as Kind].length && (
                    <p className="section-empty">
                      {
                        {
                          subQuestions:
                            "复杂的问题，可以从几个更小的疑问开始。",
                          references: "收集有关的文章、论文、书籍和其他资料。",
                          opinions: "同一个问题，可能存在不同的解释路径。",
                          conversations: "保存讨论过程，而不只是留下一个答案。",
                          conclusions: "经过反复思考，你现在如何理解这个问题？",
                        }[key as Kind]
                      }
                    </p>
                  )}
                </>
              )}
              {key === "related" && (
                <>
                  <div className="inline-actions">
                    <Button
                      variant="secondary small"
                      onClick={() => setLinking(true)}
                    >
                      <Link2 size={16} />
                      关联其他问题
                    </Button>
                    <Button
                      variant="secondary small"
                      onClick={() => setExtending(true)}
                    >
                      <Plus size={16} />
                      添加延伸问题
                    </Button>
                  </div>
                  {data.related.map((relation) => {
                    const otherId =
                      relation.questionId === id
                        ? relation.relatedId
                        : relation.questionId;
                    const other = data.questions.find(
                      (row) => row.id === otherId,
                    );
                    return other ? (
                      <div className="related-row" key={relation.id}>
                        <Link to={`/archives/${other.id}`}>
                          <span className="file-number">
                            {fileNo(other.fileNumber)}
                          </span>
                          {other.title}
                        </Link>
                        <IconButton
                          label="解除关联"
                          onClick={async () => {
                            if (
                              await confirm(
                                "解除这两个问题的关联？档案本身会保留。",
                              )
                            )
                              void run(() => unlinkQuestions(relation.id));
                          }}
                        >
                          <X size={16} />
                        </IconButton>
                      </div>
                    ) : null;
                  })}
                </>
              )}
            </section>
          ))}
        </div>
      </div>
      {editing && (
        <QuestionForm
          question={q}
          tags={data.tags}
          onClose={() => setEditing(false)}
          onSaved={() => setEditing(false)}
        />
      )}{" "}
      {record && (
        <RecordForm
          kind={record.kind}
          item={record.item}
          onClose={() => setRecord(null)}
        />
      )}{" "}
      {exporting && (
        <ExportDialog questionId={id} onClose={() => setExporting(false)} />
      )}{" "}
      {linking && (
        <Modal title="关联其他问题" onClose={() => setLinking(false)}>
          <Field label="选择档案">
            <select
              value={relatedId}
              onChange={(e) => setRelatedId(e.target.value)}
            >
              <option value="">请选择</option>
              {data.questions
                .filter((row) => row.id !== id)
                .map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.title}
                  </option>
                ))}
            </select>
          </Field>
          <div className="form-actions">
            <Button
              disabled={!relatedId}
              onClick={() =>
                void run(async () => {
                  await linkQuestions(id, relatedId);
                  setLinking(false);
                  setRelatedId("");
                })
              }
            >
              保存关联
            </Button>
          </div>
        </Modal>
      )}
      {extending && (
        <QuestionForm
          onClose={() => setExtending(false)}
          onSaved={(newQ) =>
            void run(async () => {
              await linkQuestions(id, newQ.id);
              setExtending(false);
              notify("延伸问题已建立并关联。");
            })
          }
        />
      )}
    </div>
  );
}
