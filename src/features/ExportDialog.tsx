import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { bundle } from "../database/repository";
import {
  exportMarkdown,
  exportPDF,
  drawCard,
  exportPNG,
  type CardTemplate,
  type CardRatio,
} from "../services/export";
import { Modal, Field, Button, ErrorText } from "../components/ui";
import { plain, errorMessage } from "../services/content";
import { useApp } from "../app/context";
export function ExportDialog({
  questionId,
  onClose,
}: {
  questionId: string;
  onClose: () => void;
}) {
  const data = useLiveQuery(() => bundle(questionId), [questionId]);
  const { notify } = useApp();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [format, setFormat] = useState("markdown"),
    [template, setTemplate] = useState<CardTemplate>("cover"),
    [ratio, setRatio] = useState<CardRatio>("4:5"),
    [excerpt, setExcerpt] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    if (!data) return;
    setExcerpt(
      (template === "quote"
        ? plain(data.entries.opinions[0]?.content || null)
        : template === "insight"
          ? plain(
              data.entries.conclusions.find((c) => c.isCurrent)?.content ||
                null,
            )
          : data.question.description
      ).slice(0, 280),
    );
  }, [template, data?.question.id]);
  useEffect(() => {
    if (format === "png" && canvas.current && data)
      void drawCard(
        canvas.current,
        data.question,
        template,
        ratio,
        excerpt,
      ).catch((err) => setError(errorMessage(err)));
  }, [data, format, template, ratio, excerpt]);
  return (
    <Modal title="导出这份档案" onClose={onClose} wide>
      <p>将你的思考整理成可以保存和分享的成果。导出过程仅在本机执行。</p>
      <Field label="导出格式">
        <select value={format} onChange={(e) => setFormat(e.target.value)}>
          <option value="markdown">Markdown 文档（有附件时打包 ZIP）</option>
          <option value="pdf">PDF 文档 · 中文字体嵌入</option>
          <option value="png">PNG 图片卡片</option>
        </select>
      </Field>
      {format === "png" && (
        <>
          <div className="form-grid">
            <Field label="卡片模板">
              <select
                value={template}
                onChange={(e) => setTemplate(e.target.value as CardTemplate)}
              >
                <option value="cover">档案封面</option>
                <option value="quote">观点摘录</option>
                <option value="insight">当前结论</option>
                <option value="poster">编辑海报</option>
              </select>
            </Field>
            <Field label="比例">
              <select
                value={ratio}
                onChange={(e) => setRatio(e.target.value as CardRatio)}
              >
                <option>1:1</option>
                <option>4:5</option>
                <option>16:9</option>
              </select>
            </Field>
          </div>
          <Field
            label="卡片摘录"
            hint="可编辑，最多 500 字；排版会自动调整字号，预览即导出效果。"
          >
            <textarea
              rows={4}
              maxLength={500}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
            />
          </Field>
          <canvas
            className="export-preview"
            ref={canvas}
            aria-label="图片卡片预览"
          />
        </>
      )}
      <ErrorText>{error}</ErrorText>
      <div className="form-actions">
        <Button variant="secondary" onClick={onClose}>
          关闭
        </Button>
        <Button
          disabled={busy || !data}
          onClick={async () => {
            if (!data) return;
            setBusy(true);
            setError("");
            try {
              if (format === "markdown") await exportMarkdown(questionId);
              else if (format === "pdf") await exportPDF(questionId);
              else if (canvas.current) {
                await drawCard(
                  canvas.current,
                  data.question,
                  template,
                  ratio,
                  excerpt,
                );
                await exportPNG(canvas.current, data.question);
              }
              notify("导出文件已生成。");
            } catch (err) {
              setError(errorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "正在生成……" : "生成并下载"}
        </Button>
      </div>
    </Modal>
  );
}
