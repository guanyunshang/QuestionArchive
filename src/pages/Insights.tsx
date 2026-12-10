import { useLiveQuery } from "dexie-react-hooks";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { db } from "../database/db";
import { statuses } from "../types/models";
import { PageTitle, Empty } from "../components/ui";
import { useApp } from "../app/context";
export default function Insights() {
  const { preferences } = useApp();
  const animate =
    preferences.animation &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const data = useLiveQuery(
    async () => ({
      questions: await db.questions.toArray(),
      categories: await db.categories.toArray(),
      activities: await db.activities.toArray(),
      conclusions: await db.conclusions.toArray(),
    }),
    [],
    { questions: [], categories: [], activities: [], conclusions: [] },
  );
  const months = Array.from({ length: 12 }, (_, i) => {
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    start.setMonth(start.getMonth() - 11 + i);
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);
    return {
      name: `${start.getFullYear()}/${start.getMonth() + 1}`,
      新增: data.questions.filter(
        (q) => q.createdAt >= +start && q.createdAt < +end,
      ).length,
      累计: data.questions.filter((q) => q.createdAt < +end).length,
      活动: data.activities.filter(
        (a) => a.createdAt >= +start && a.createdAt < +end,
      ).length,
      结论: data.conclusions.filter(
        (c) => c.createdAt >= +start && c.createdAt < +end,
      ).length,
    };
  });
  const distribution = Object.entries(statuses).map(([key, name]) => ({
    name,
    value: data.questions.filter((q) => q.status === key).length,
  }));
  const colors = ["#D7BD83", "#9D382F", "#557C75", "#89847A"];
  const subjects = data.categories
    .map((c) => ({
      name: c.name,
      数量: data.questions.filter((q) => q.categoryId === c.id).length,
      color: c.color,
    }))
    .filter((c) => c.数量 > 0);
  if (data.questions.some((q) => !q.categoryId))
    subjects.push({
      name: "未分类",
      数量: data.questions.filter((q) => !q.categoryId).length,
      color: "#89847A",
    });
  return (
    <>
      <PageTitle
        eyebrow="YOUR THINKING, OVER TIME."
        title="你的思考轨迹"
        description="问题的数量并不是全部，重要的是你曾经关注过什么。"
      />
      <div className="insight-stats">
        {[
          ["累计问题", data.questions.length],
          ["探索中", distribution[1].value],
          ["已形成结论", distribution[2].value],
          ["暂时搁置", distribution[3].value],
        ].map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      {!data.questions.length ? (
        <Empty>记录第一个问题后，你的思考轨迹会从这里开始。</Empty>
      ) : (
        <div className="charts-grid">
          <section className="chart-panel chart-wide">
            <p className="eyebrow">THE QUESTIONS WE KEEP</p>
            <h2>问题的积累</h2>
            <div className="chart">
              <ResponsiveContainer>
                <LineChart data={months}>
                  <CartesianGrid stroke="#D8CCBC" strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="累计"
                    stroke="#9D382F"
                    strokeWidth={3}
                    isAnimationActive={animate}
                  />
                  <Line
                    dataKey="新增"
                    stroke="#D56A45"
                    isAnimationActive={animate}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="chart-panel">
            <p className="eyebrow">A STATE OF EXPLORATION</p>
            <h2>探索状态</h2>
            <div className="chart">
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={distribution.filter((d) => d.value)}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="55%"
                    outerRadius="80%"
                    isAnimationActive={animate}
                  >
                    {distribution
                      .filter((d) => d.value)
                      .map((d) => (
                        <Cell
                          key={d.name}
                          fill={
                            colors[
                              distribution.findIndex(
                                (row) => row.name === d.name,
                              )
                            ]
                          }
                        />
                      ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-legend">
              {distribution.map((d, i) => (
                <span key={d.name}>
                  <i style={{ background: colors[i] }} />
                  {d.name} {d.value}
                </span>
              ))}
            </div>
          </section>
          <section className="chart-panel">
            <p className="eyebrow">SUBJECTS OF CURIOSITY</p>
            <h2>主题分布</h2>
            <div className="subject-bars">
              {subjects
                .sort((a, b) => b.数量 - a.数量)
                .map((s) => (
                  <div key={s.name}>
                    <span>{s.name}</span>
                    <strong>{s.数量}</strong>
                    <div>
                      <i
                        style={{
                          width: `${(s.数量 / data.questions.length) * 100}%`,
                          background: s.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          </section>
          <section className="chart-panel chart-wide">
            <p className="eyebrow">WORK IN PROGRESS</p>
            <h2>每月探索活动与结论</h2>
            <div className="chart">
              <ResponsiveContainer>
                <BarChart data={months}>
                  <CartesianGrid stroke="#D8CCBC" strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="活动"
                    fill="#A5A58B"
                    isAnimationActive={animate}
                  />
                  <Bar
                    dataKey="结论"
                    fill="#9D382F"
                    isAnimationActive={animate}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="chart-panel">
            <p className="eyebrow">RECENT ATTENTION</p>
            <h2>最近关注主题</h2>
            {subjects.map((s) => (
              <p key={s.name}>
                {s.name} ·{" "}
                {
                  data.activities.filter(
                    (a) =>
                      a.createdAt > Date.now() - 30 * 86400000 &&
                      data.questions.some(
                        (q) =>
                          q.id === a.questionId &&
                          (data.categories.find((c) => c.id === q.categoryId)
                            ?.name || "未分类") === s.name,
                      ),
                  ).length
                }{" "}
                次近 30 天活动
              </p>
            ))}
          </section>
        </div>
      )}
    </>
  );
}
