import { useState, lazy } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, Search, X, LayoutGrid, List } from "lucide-react";
import { db } from "../database/db";
import { searchIndex } from "../database/repository";
import { statuses } from "../types/models";
import { ArchiveCard } from "../components/ArchiveCard";
import { PageTitle, Button, Empty, IconButton } from "../components/ui";
const QuestionForm = lazy(() =>
  import("../features/QuestionForm").then((module) => ({
    default: module.QuestionForm,
  })),
);
import { useApp } from "../app/context";
export default function Archives() {
  const navigate = useNavigate(),
    [params, setParams] = useSearchParams(),
    [creating, setCreating] = useState(false),
    [search, setSearch] = useState(() => params.get("tag") || ""),
    [favorite, setFavorite] = useState(false),
    [sort, setSort] = useState("updated"),
    [page, setPage] = useState(1),
    [since, setSince] = useState("");
  const { preferences, changePreferences } = useApp();
  const data = useLiveQuery(
    async () => ({
      questions: await db.questions.toArray(),
      categories: await db.categories.orderBy("sortOrder").toArray(),
      index: await searchIndex(),
    }),
    [],
    { questions: [], categories: [], index: new Map<string, string>() },
  );
  const status = params.get("status") || "",
    category = params.get("category") || "";
  const filtered = data.questions
    .filter(
      (q) =>
        (!status || q.status === status) &&
        (!category ||
          (category === "none" ? !q.categoryId : q.categoryId === category)) &&
        (!favorite || q.isFavorite) &&
        (!since || q.createdAt >= new Date(`${since}T00:00:00`).getTime()) &&
        search
          .toLocaleLowerCase()
          .trim()
          .split(/\s+/)
          .every((word) =>
            (data.index.get(q.id) || "").toLocaleLowerCase().includes(word),
          ),
    )
    .sort((a, b) =>
      sort === "title"
        ? a.title.localeCompare(b.title, "zh")
        : sort === "oldest"
          ? a.createdAt - b.createdAt
          : sort === "created"
            ? b.createdAt - a.createdAt
            : b.updatedAt - a.updatedAt,
    );
  const reset = () => {
    setParams({});
    setSearch("");
    setFavorite(false);
    setSort("updated");
    setSince("");
    setPage(1);
  };
  return (
    <>
      <PageTitle
        eyebrow="THE ARCHIVE / INDEX"
        title="我的问题档案"
        description="所有曾经提出、正在探索和已经形成理解的问题，都在这里。"
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus size={18} />
            新建问题
          </Button>
        }
      />
      <div className="archive-search">
        <Search size={20} />
        <input
          aria-label="搜索档案"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="搜索问题、观点、资料或结论……"
        />
        {search && (
          <IconButton label="清空搜索" onClick={() => setSearch("")}>
            <X size={18} />
          </IconButton>
        )}
      </div>
      <div className="filter-bar">
        <label>
          <span className="sr-only">状态筛选</span>
          <select
            value={status}
            onChange={(e) => {
              setParams((p) => {
                if (e.target.value) p.set("status", e.target.value);
                else p.delete("status");
                return p;
              });
              setPage(1);
            }}
          >
            <option value="">全部状态</option>
            {Object.entries(statuses).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">分类筛选</span>
          <select
            value={category}
            onChange={(e) => {
              setParams((p) => {
                if (e.target.value) p.set("category", e.target.value);
                else p.delete("category");
                return p;
              });
              setPage(1);
            }}
          >
            <option value="">全部分类</option>
            <option value="none">未分类</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="check-label">
          <input
            type="checkbox"
            checked={favorite}
            onChange={(e) => {
              setFavorite(e.target.checked);
              setPage(1);
            }}
          />
          仅收藏
        </label>
        <label className="date-filter">
          创建于
          <input
            type="date"
            aria-label="创建日期起点"
            value={since}
            onChange={(e) => {
              setSince(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <select
          aria-label="排序方式"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="updated">最近更新</option>
          <option value="created">最近创建</option>
          <option value="oldest">最早创建</option>
          <option value="title">标题排序</option>
        </select>
        <div className="view-switch">
          <IconButton
            label="网格视图"
            aria-pressed={preferences.defaultView === "grid"}
            onClick={() => void changePreferences({ defaultView: "grid" })}
          >
            <LayoutGrid size={18} />
          </IconButton>
          <IconButton
            label="列表视图"
            aria-pressed={preferences.defaultView === "list"}
            onClick={() => void changePreferences({ defaultView: "list" })}
          >
            <List size={18} />
          </IconButton>
        </div>
      </div>
      <div className="results-line">
        <span>{filtered.length} 份档案 · 所有数据来自当前浏览器</span>
        <Button variant="text small" onClick={reset}>
          清除筛选
        </Button>
      </div>
      {filtered.length ? (
        <>
          <div
            className={`archive-grid ${preferences.defaultView === "list" ? "list-view" : ""}`}
          >
            {filtered.slice((page - 1) * 18, page * 18).map((q, i) => (
              <ArchiveCard
                key={q.id}
                question={q}
                index={i}
                featured={preferences.defaultView === "grid" && i === 0}
              />
            ))}
          </div>
          <div className="pagination">
            <Button
              variant="secondary"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              上一页
            </Button>
            <span>
              {page} / {Math.max(1, Math.ceil(filtered.length / 18))}
            </span>
            <Button
              variant="secondary"
              disabled={page * 18 >= filtered.length}
              onClick={() => setPage(page + 1)}
            >
              下一页
            </Button>
          </div>
        </>
      ) : (
        <Empty
          action={data.questions.length ? "清除筛选" : "记录第一个问题"}
          onAction={data.questions.length ? reset : () => setCreating(true)}
        >
          {data.questions.length
            ? "没有找到相关档案。试试其他关键词，或者清除筛选条件。"
            : "你的思考，值得拥有一份独立的档案。"}
        </Empty>
      )}
      {creating && (
        <QuestionForm
          onClose={() => setCreating(false)}
          onSaved={(q) => navigate(`/archives/${q.id}`)}
        />
      )}
    </>
  );
}
