import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../database/db";
import { PageTitle, Button, Empty } from "../components/ui";
import { date } from "../services/content";
export default function Timeline() {
  const [limit, setLimit] = useState(50);
  const data = useLiveQuery(
    async () => ({
      activities: await db.activities
        .orderBy("createdAt")
        .reverse()
        .limit(limit)
        .toArray(),
      questions: await db.questions.toArray(),
      total: await db.activities.count(),
    }),
    [limit],
    { activities: [], questions: [], total: 0 },
  );
  let day = "";
  return (
    <>
      <PageTitle
        eyebrow="THE THINKING TIMELINE"
        title="思考的轨迹"
        description="回看问题是如何出现、被探索，又逐渐形成理解的。"
      />
      <div className="timeline-intro">
        <span>
          每一次追问，
          <br />
          都留下了一点变化。
        </span>
        <p>{data.total} 条真实的探索记录</p>
      </div>
      <div className="timeline">
        {data.activities.map((item) => {
          const current = date(item.createdAt);
          const newDay = current !== day;
          day = current;
          const question = data.questions.find((q) => q.id === item.questionId);
          return (
            <div className="timeline-item" key={item.id}>
              {newDay && <h2>{current}</h2>}
              <div className="timeline-event">
                <time>
                  {new Date(item.createdAt).toLocaleTimeString("zh-CN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
                <span className="timeline-marker" />
                <div>
                  <p className="eyebrow">{item.type}</p>
                  {question ? (
                    <Link to={`/archives/${question.id}`}>
                      <h3>{question.title}</h3>
                    </Link>
                  ) : (
                    <h3>档案已删除</h3>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {!data.total && (
        <Empty>这里会记录你提问、阅读、比较和形成理解的过程。</Empty>
      )}
      {limit < data.total && (
        <Button variant="secondary" onClick={() => setLimit(limit + 50)}>
          加载更早的记录
        </Button>
      )}
    </>
  );
}
