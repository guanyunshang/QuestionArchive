import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { db } from "../database/db";
import { saveCategory, deleteCategory } from "../database/repository";
import { categoryColors, type Category } from "../types/models";
import {
  PageTitle,
  Button,
  IconButton,
  Modal,
  Field,
  ErrorText,
} from "../components/ui";
import { useApp } from "../app/context";
import { errorMessage } from "../services/content";
export default function Categories() {
  const { confirm, notify } = useApp();
  const [editing, setEditing] = useState<Category | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const data = useLiveQuery(
    async () => ({
      categories: await db.categories.orderBy("sortOrder").toArray(),
      questions: await db.questions.toArray(),
    }),
    [],
    { categories: [], questions: [] },
  );
  return (
    <>
      <PageTitle
        eyebrow="THE SUBJECT INDEX"
        title="主题分类"
        description="不同的问题，最终会汇聚成不同的思考方向。"
        action={
          <Button
            onClick={() => {
              setError("");
              setEditing({
                id: crypto.randomUUID(),
                name: "",
                description: "",
                color: categoryColors[0],
                icon: "folder",
                sortOrder: data.categories.length,
                isDefault: false,
                createdAt: Date.now(),
                updatedAt: Date.now(),
              });
            }}
          >
            <Plus size={18} />
            新建分类
          </Button>
        }
      />
      <div className="category-grid">
        {data.categories.map((category, index) => (
          <article
            className="category-card"
            style={{ "--subject-color": category.color } as React.CSSProperties}
            key={category.id}
          >
            <div className="category-art" aria-hidden="true">
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div />
            </div>
            <div className="category-body">
              <Link to={`/archives?category=${category.id}`}>
                <p className="eyebrow">
                  SUBJECT /{" "}
                  {
                    data.questions.filter((q) => q.categoryId === category.id)
                      .length
                  }{" "}
                  FILES
                </p>
                <h2>{category.name}</h2>
              </Link>
              <p>
                {category.description || "每一个主题，都是理解世界的一种入口。"}
              </p>
              <div className="inline-actions">
                <IconButton
                  label={`编辑${category.name}`}
                  onClick={() => {
                    setError("");
                    setEditing({ ...category });
                  }}
                >
                  <Pencil size={17} />
                </IconButton>
                <IconButton
                  label={`删除分类${category.name}`}
                  onClick={async () => {
                    if (
                      await confirm(
                        "删除分类不会删除其中的问题，相关问题将变为未分类。确定删除吗？",
                      )
                    )
                      try {
                        await deleteCategory(category.id);
                        notify("分类已删除，档案已保留。");
                      } catch (err) {
                        notify(errorMessage(err), true);
                      }
                  }}
                >
                  <Trash2 size={17} />
                </IconButton>
              </div>
            </div>
          </article>
        ))}
      </div>
      <Link className="unfiled-link" to="/archives?category=none">
        另有 {data.questions.filter((q) => !q.categoryId).length} 份档案尚未分类
      </Link>
      {editing && (
        <Modal title="编辑主题分类" onClose={() => setEditing(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                await saveCategory(editing);
                setEditing(null);
                notify("分类已保存。");
              } catch (err) {
                setError(errorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="分类名称 *">
              <input
                required
                maxLength={60}
                value={editing.name}
                onChange={(e) =>
                  setEditing({ ...editing, name: e.target.value })
                }
              />
            </Field>
            <Field label="分类说明">
              <textarea
                rows={3}
                value={editing.description}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
              />
            </Field>
            <Field label="分类色">
              <select
                value={editing.color}
                onChange={(e) =>
                  setEditing({ ...editing, color: e.target.value })
                }
              >
                {categoryColors.map((color, i) => (
                  <option key={color} value={color}>
                    {["雾蓝", "酒红", "青绿", "赭金", "灰紫", "石灰"][i]}
                  </option>
                ))}
              </select>
            </Field>
            <ErrorText>{error}</ErrorText>
            <div className="form-actions">
              <Button type="submit" disabled={busy}>
                {busy ? "保存中……" : "保存分类"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
