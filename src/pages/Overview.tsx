import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, Sparkles, BookOpen } from "lucide-react";
import { useState, lazy } from "react";
import { db } from "../database/db";
import { ArchiveCard } from "../components/ArchiveCard";
import { Button, Empty } from "../components/ui";
const QuestionForm = lazy(() =>
  import("../features/QuestionForm").then((module) => ({
    default: module.QuestionForm,
  })),
);
import { date } from "../services/content";
export default function Overview() {
  const navigate = useNavigate(),
    [creating, setCreating] = useState(false);
  const data = useLiveQuery(
    async () => ({
      questions: await db.questions.orderBy("updatedAt").reverse().toArray(),
      sparks: await db.inspirations.where("status").equals("inbox").count(),
      activities: await db.activities
        .orderBy("createdAt")
        .reverse()
        .limit(5)
        .toArray(),
    }),
    [],
    { questions: [], sparks: 0, activities: [] },
  );
  const exploring = data.questions.filter((q) => q.status === "exploring");
  return (
    <>
      <section className="overview-cover">
        <div className="cover-copy">
          <p className="eyebrow">YOUR THINKING SPACE</p>
          <h1>
            最近，你在
            <br />
            思考<em>什么？</em>
          </h1>
          <p>
            把突然出现的疑问留下来，
            <br />
            再慢慢寻找答案。
          </p>
          <div className="cover-actions">
            <Button onClick={() => setCreating(true)}>
              <Plus size={18} />
              记录一个新问题
            </Button>
            <Link className="text-link" to="/archives">
              浏览全部档案
            </Link>
          </div>
          <span className="cover-caption">每一个问题，都值得被认真对待。</span>
        </div>
        <div className="cover-art" aria-hidden="true">
          <div className="art-kicker">
            THE ART OF
            <br />
            QUESTIONING.
          </div>
          <div className="art-orbit" />
          <span className="cover-question">?</span>
          <div className="art-line">
            COLLECT QUESTIONS.
            <br />
            FOLLOW IDEAS.
          </div>
          <span className="art-foot">保持好奇 · STAY CURIOUS</span>
        </div>
      </section>
      <section className="overview-stats">
        <div>
          <span className="eyebrow">YOUR PERSONAL ARCHIVE</span>
          <h2>让思考，有迹可循。</h2>
        </div>
        <Link to="/archives">
          <strong>{data.questions.length.toString().padStart(2, "0")}</strong>
          <span>累计档案</span>
        </Link>
        <Link to="/archives?status=exploring">
          <strong>{exploring.length.toString().padStart(2, "0")}</strong>
          <span>正在探索</span>
        </Link>
        <Link to="/inbox">
          <strong>{data.sparks.toString().padStart(2, "0")}</strong>
          <span>尚未整理的灵感</span>
        </Link>
      </section>
      <section className="section-block">
        <div className="section-heading">
          <div>
            <p className="eyebrow">OPEN QUESTIONS</p>
            <h2>正在探索</h2>
          </div>
          <Link to="/archives?status=exploring">查看探索中的档案</Link>
        </div>
        {exploring.length ? (
          <div className="archive-grid">
            {exploring.slice(0, 3).map((q, i) => (
              <ArchiveCard
                key={q.id}
                question={q}
                featured={i === 0}
                index={i}
              />
            ))}
          </div>
        ) : (
          <Empty action="记录一个新问题" onAction={() => setCreating(true)}>
            还没有正在探索的问题。从一个感兴趣的疑问开始吧。
          </Empty>
        )}
      </section>
      <div className="overview-columns">
        <section className="section-block">
          <div className="section-heading">
            <div>
              <p className="eyebrow">RECENT FILES</p>
              <h2>最近记录</h2>
            </div>
            <BookOpen size={22} />
          </div>
          {data.questions.slice(0, 4).map((q) => (
            <Link className="index-row" key={q.id} to={`/archives/${q.id}`}>
              <span className="file-number">
                {String(q.fileNumber).padStart(4, "0")}
              </span>
              <strong>{q.title}</strong>
              <small>{date(q.updatedAt)}</small>
            </Link>
          ))}
          {!data.questions.length && (
            <p className="muted">
              这里还很安静。当你记录第一个问题，它就会出现在这里。
            </p>
          )}
        </section>
        <aside className="spark-feature">
          <Sparkles size={30} strokeWidth={1} />
          <p className="eyebrow">LITTLE SPARKS</p>
          <h2>
            不必急着
            <br />
            成为一个答案。
          </h2>
          <p>
            一些未成形的想法，
            <br />
            也值得拥有自己的位置。
          </p>
          <Link className="button secondary" to="/inbox">
            收集一个灵感
          </Link>
        </aside>
      </div>
      <section className="section-block">
        <div className="section-heading">
          <div>
            <p className="eyebrow">REVISIT YOUR QUESTIONS</p>
            <h2>重新看看曾经的问题</h2>
          </div>
          <Link to="/archives?sort=oldest">浏览档案索引</Link>
        </div>
        {data.questions.length ? (
          <div className="revisit-grid">
            {[...data.questions]
              .sort(
                (a, b) =>
                  (a.lastOpenedAt || a.createdAt) -
                  (b.lastOpenedAt || b.createdAt),
              )
              .slice(0, 2)
              .map((question, index) => (
                <ArchiveCard
                  key={question.id}
                  question={question}
                  index={index + 2}
                />
              ))}
          </div>
        ) : (
          <p className="muted">
            随着记录慢慢积累，一些问题会在再次阅读时，带来新的理解。
          </p>
        )}
      </section>
      <section className="section-block">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THINKING IN MOTION</p>
            <h2>最近的思考轨迹</h2>
          </div>
          <Link to="/timeline">查看时间线</Link>
        </div>
        {data.activities.length ? (
          <div className="mini-timeline">
            {data.activities.map((a) => (
              <Link key={a.id} to={`/archives/${a.questionId}`}>
                <time>{date(a.createdAt)}</time>
                <span>{a.type}</span>
                <strong>
                  {data.questions.find((q) => q.id === a.questionId)?.title ||
                    "档案"}
                </strong>
              </Link>
            ))}
          </div>
        ) : (
          <p className="muted">
            每一次提问、阅读和修订，都将成为这里的一条线索。
          </p>
        )}
      </section>
      {creating && (
        <QuestionForm
          onClose={() => setCreating(false)}
          onSaved={(q) => navigate(`/archives/${q.id}`)}
        />
      )}
    </>
  );
}
