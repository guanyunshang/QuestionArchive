import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

function App() {
  return (
    <div className="page">
      <header className="masthead">
        <a className="brand" href={import.meta.env.BASE_URL} aria-label="问题档案馆首页"><span className="monogram">Q.</span><span>QUESTION<br />ARCHIVE</span></a>
        <span className="edition">问题档案馆 · THE ART OF QUESTIONING</span>
      </header>
      <main>
        <section className="introduction" aria-labelledby="title">
          <div className="editorial">
            <p className="eyebrow">A PLACE FOR YOUR QUESTIONS</p>
            <h1 id="title">每一个问题，<br />都值得被<br /><em>认真对待。</em></h1>
            <p className="description">这里不急着给出答案。记录问题的起点，收集探索的资料，保存不同的观点，慢慢形成自己的理解。</p>
            <a className="button" href="#about">认识问题档案馆</a>
          </div>
          <div className="art" aria-hidden="true"><span className="art-label">THE ART<br />OF QUESTIONING.</span><span className="question-mark">?</span><div className="art-footer"><span>保持好奇</span><span>STAY CURIOUS</span></div></div>
        </section>
        <section id="about" className="about" aria-labelledby="about-title">
          <div><p className="eyebrow">FROM A QUESTION TO UNDERSTANDING</p><h2 id="about-title">让思考，有迹可循。</h2></div>
          <p>问题档案馆正在建设中。未来，你可以在这里记录疑问、整理观点、保存资料与讨论，并回看自己如何一步步形成理解。</p>
          <p className="local-note">V1.0 采用本地优先设计，档案将保存在当前浏览器，支持手动备份与恢复。</p>
        </section>
      </main>
      <footer><span>QUESTION ARCHIVE</span><span>Collect questions. Follow ideas.</span></footer>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
