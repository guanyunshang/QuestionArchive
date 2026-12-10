import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Star, Files, MessageSquare, Quote } from "lucide-react";
import type { Question } from "../types/models";
import { statuses } from "../types/models";
import { db } from "../database/db";
import { updateQuestion } from "../database/repository";
import { date, fileNo, errorMessage } from "../services/content";
import { IconButton } from "./ui";
import { useApp } from "../app/context";
export function ArchiveCard({
  question: q,
  featured = false,
  index = 0,
}: {
  question: Question;
  featured?: boolean;
  index?: number;
}) {
  const { notify } = useApp();
  const category = useLiveQuery(
    () => (q.categoryId ? db.categories.get(q.categoryId) : undefined),
    [q.categoryId],
  );
  const counts = useLiveQuery(
    async () =>
      Promise.all(
        [db.references, db.opinions, db.conversations].map((t) =>
          t.where("questionId").equals(q.id).count(),
        ),
      ),
    [q.id],
    [0, 0, 0],
  );
  return (
    <article
      className={`archive-card ${featured ? "featured" : ""} variant-${index % 4}`}
    >
      <div className="card-top">
        <span className="file-number">{fileNo(q.fileNumber)}</span>
        <IconButton
          label={q.isFavorite ? "取消收藏" : "收藏档案"}
          onClick={async () => {
            try {
              await updateQuestion(q.id, { isFavorite: !q.isFavorite });
            } catch (error) {
              notify(errorMessage(error), true);
            }
          }}
        >
          <Star size={18} fill={q.isFavorite ? "currentColor" : "none"} />
        </IconButton>
      </div>
      <Link className="card-link" to={`/archives/${q.id}`}>
        <div className="card-tags">
          <span className={`status status-${q.status}`}>
            {statuses[q.status]}
          </span>
          <span>{category?.name || "未分类"}</span>
        </div>
        <h3>{q.title}</h3>
        <p>{q.description || "一个值得慢慢探索的问题。"}</p>
      </Link>
      <div className="card-bottom">
        <span>{date(q.updatedAt)} 更新</span>
        <div className="card-counts">
          <span title="资料">
            <Files size={14} />
            {counts[0]}
          </span>
          <span title="观点">
            <Quote size={14} />
            {counts[1]}
          </span>
          <span title="AI 讨论">
            <MessageSquare size={14} />
            {counts[2]}
          </span>
        </div>
      </div>
    </article>
  );
}
