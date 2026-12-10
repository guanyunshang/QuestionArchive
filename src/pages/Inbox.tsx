import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, Pencil, Trash2, Archive } from "lucide-react";
import { db } from "../database/db";
import {
  saveInspiration,
  convertInspiration,
  deleteInspiration,
} from "../database/repository";
import type { Inspiration } from "../types/models";
import {
  PageTitle,
  Button,
  Empty,
  Modal,
  Field,
  IconButton,
  ErrorText,
} from "../components/ui";
import { useApp } from "../app/context";
import { date, errorMessage } from "../services/content";
export default function Inbox() {
  const { notify, confirm } = useApp(),
    navigate = useNavigate();
  const [content, setContent] = useState(""),
    [notes, setNotes] = useState(""),
    [busy, setBusy] = useState(false),
    [filter, setFilter] = useState("inbox"),
    [editing, setEditing] = useState<Inspiration | null>(null),
    [error, setError] = useState("");
  const items = useLiveQuery(
    () => db.inspirations.orderBy("createdAt").reverse().toArray(),
    [],
    [],
  );
  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (err) {
      notify(errorMessage(err), true);
    }
  };
  return (
    <>
      <PageTitle
        eyebrow="LITTLE SPARKS / INBOX"
        title="灵感收集"
        description="不必每个想法都立即有答案。先把它们留下来。"
      />
      <div className="inbox-compose">
        <span className="oversized-quote" aria-hidden="true">
          “
        </span>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              await saveInspiration({
                id: crypto.randomUUID(),
                content,
                notes,
                status: "inbox",
                linkedQuestionId: null,
                createdAt: Date.now(),
                updatedAt: Date.now(),
                revision: 0,
              });
              setContent("");
              setNotes("");
              notify("灵感已保存。");
            } catch (err) {
              setError(errorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="此刻，你想到了什么？">
            <textarea
              required
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="一个问题，一句随想，或者一个还未成形的念头……"
            />
          </Field>
          <Field label="补充笔记（可选）">
            <input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" disabled={busy}>
            <Plus size={17} />
            {busy ? "保存中……" : "保存灵感"}
          </Button>
        </form>
      </div>
      <div className="tabs" role="group" aria-label="灵感状态">
        {[
          ["inbox", "未整理"],
          ["converted", "已转为档案"],
          ["archived", "已暂存"],
          ["all", "全部"],
        ].map(([key, label]) => (
          <button
            key={key}
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="spark-grid">
        {items
          .filter((item) => filter === "all" || item.status === filter)
          .map((item, i) => (
            <article className={`spark-note note-${i % 3}`} key={item.id}>
              <header>
                <span className="eyebrow">LITTLE SPARK</span>
                <span>{date(item.createdAt)}</span>
              </header>
              <h2>{item.content}</h2>
              {item.notes && <p className="preserve-lines">{item.notes}</p>}
              <footer>
                <div className="inline-actions">
                  {item.linkedQuestionId ? (
                    <Link
                      className="text-link"
                      to={`/archives/${item.linkedQuestionId}`}
                    >
                      查看问题档案
                    </Link>
                  ) : (
                    <Button
                      variant="secondary small"
                      onClick={() =>
                        void run(async () => {
                          const q = await convertInspiration(item.id);
                          navigate(`/archives/${q.id}`);
                        })
                      }
                    >
                      整理为正式档案
                    </Button>
                  )}
                  {item.status !== "converted" && (
                    <IconButton
                      label={
                        item.status === "archived" ? "移回收集箱" : "暂存灵感"
                      }
                      onClick={() =>
                        void run(() =>
                          saveInspiration({
                            ...item,
                            status:
                              item.status === "archived" ? "inbox" : "archived",
                          }),
                        )
                      }
                    >
                      <Archive size={17} />
                    </IconButton>
                  )}
                </div>
                <div className="inline-actions">
                  <IconButton
                    label="编辑灵感"
                    onClick={() => setEditing({ ...item })}
                  >
                    <Pencil size={16} />
                  </IconButton>
                  <IconButton
                    label="删除灵感"
                    onClick={async () => {
                      if (
                        await confirm(
                          "确定删除这条灵感吗？已转换的问题档案会保留。",
                        )
                      )
                        void run(() => deleteInspiration(item.id));
                    }}
                  >
                    <Trash2 size={16} />
                  </IconButton>
                </div>
              </footer>
            </article>
          ))}
      </div>
      {!items.some((item) => filter === "all" || item.status === filter) && (
        <Empty>灵感暂时还没有出现。保持好奇，随时欢迎新的问题。</Empty>
      )}
      {editing && (
        <Modal title="编辑灵感" onClose={() => setEditing(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await saveInspiration(editing);
                setEditing(null);
                notify("灵感已更新。");
              });
            }}
          >
            <Field label="灵感内容">
              <textarea
                required
                rows={5}
                value={editing.content}
                onChange={(e) =>
                  setEditing({ ...editing, content: e.target.value })
                }
              />
            </Field>
            <Field label="补充笔记">
              <textarea
                value={editing.notes}
                onChange={(e) =>
                  setEditing({ ...editing, notes: e.target.value })
                }
              />
            </Field>
            <div className="form-actions">
              <Button type="submit">保存灵感修改</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
