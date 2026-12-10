import type { Rich, Question, RecordItem } from "../types/models";
import { statuses } from "../types/models";
import { db } from "../database/db";
import { bundle } from "../database/repository";
import { plain, date, fileNo, download, safeUrl } from "./content";
export function markdown(node: Rich, depth = 0): string {
  if (!node) return "";
  if (node.type === "text") {
    let text = (node.text || "").replace(/([\\`*_[\]<>])/g, "\\$1");
    for (const mark of node.marks || []) {
      if (mark.type === "bold") text = `**${text}**`;
      if (mark.type === "italic") text = `*${text}*`;
      if (mark.type === "strike") text = `~~${text}~~`;
      if (mark.type === "code") text = "`" + text + "`";
      if (mark.type === "link" && safeUrl(String(mark.attrs?.href || "")))
        text = `[${text}](${String(mark.attrs?.href).replace(/[()]/g, (c) => encodeURIComponent(c))})`;
    }
    return text;
  }
  const children = (node.content || [])
    .map((child, i) =>
      node.type === "orderedList"
        ? `${"  ".repeat(depth)}${i + 1}. ${markdown(child, depth + 1).trim()}\n`
        : node.type === "bulletList"
          ? `${"  ".repeat(depth)}- ${markdown(child, depth + 1).trim()}\n`
          : markdown(child, depth),
    )
    .join("");
  switch (node.type) {
    case "heading":
      return `${"#".repeat(Math.min(6, Number(node.attrs?.level || 2)))} ${children}\n\n`;
    case "paragraph":
      return children + "\n\n";
    case "blockquote":
      return (
        children
          .trim()
          .split("\n")
          .map((line) => "> " + line)
          .join("\n") + "\n\n"
      );
    case "codeBlock":
      return "```\n" + plain(node).trim() + "\n```\n\n";
    case "horizontalRule":
      return "\n---\n\n";
    case "hardBreak":
      return "  \n";
    case "image":
      return `![${String(node.attrs?.alt || "图片").replace(/[\[\]]/g, "")}](${node.attrs?.src})\n\n`;
    default:
      return children;
  }
}
const safeName = (value: string) =>
  value.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").slice(0, 65) || "archive";
const attachmentPath = (id: string, name: string) =>
  `attachments/${id}-${safeName(name)}`;
export async function questionMarkdown(id: string) {
  const { question: q, entries: e } = await bundle(id),
    category = q.categoryId ? await db.categories.get(q.categoryId) : null;
  const tags = await db.tags.bulkGet(
    (await db.questionTags.where("questionId").equals(id).toArray()).map(
      (j) => j.tagId,
    ),
  );
  let result = `# ${q.title}\n\n${fileNo(q.fileNumber)} · ${statuses[q.status]} · ${category?.name || "未分类"}\n\n创建于 ${date(q.createdAt)} · 更新于 ${date(q.updatedAt)}\n\n${tags
    .filter(Boolean)
    .map((t) => "#" + t!.name)
    .join(" ")}\n\n${q.description}\n\n`;
  result += `## 问题背景\n\n${markdown(q.background)}\n## 最初的想法\n\n${markdown(q.initialThought)}\n## 子问题\n\n`;
  for (const row of e.subQuestions.sort((a, b) => a.sortOrder - b.sortOrder))
    result += `- [${row.status === "completed" ? "x" : " "}] ${row.title}\n  ${row.description}\n`;
  result += "\n## 资料与证据\n\n";
  for (const row of e.references) {
    result += `### ${row.title}\n\n${[row.author, row.publisher, row.publishedAt ? date(row.publishedAt) : "", row.url].filter(Boolean).join(" · ")}\n\n${markdown(row.summary)}\n**个人批注**\n\n${markdown(row.notes)}\n`;
    if (row.attachmentId) {
      const a = await db.attachments.get(row.attachmentId);
      if (a)
        result += `[${a.fileName}](${encodeURI(attachmentPath(a.id, a.fileName))})\n\n`;
    }
  }
  result += "\n## 观点与不同解释\n\n";
  for (const row of e.opinions)
    result += `### ${row.title}\n\n来源：${{ personal: "个人", external: "外部资料", ai: "AI", other: "其他 / 待验证" }[row.sourceType]} ${row.sourceName}\n\n${markdown(row.content)}\n**支持依据**\n\n${markdown(row.supportingEvidence)}\n**反对依据**\n\n${markdown(row.opposingEvidence)}\n`;
  result += "\n## 与 AI 的讨论\n\n";
  for (const row of e.conversations)
    result += `### ${row.title}\n\n${row.provider} · ${date(row.discussedAt)}\n\n**提问**\n\n${markdown(row.userPrompt)}\n**AI 回答**\n\n${markdown(row.aiResponse)}\n**个人反思**\n\n${markdown(row.personalReflection)}\n`;
  result += "\n## 结论与历史版本\n\n";
  for (const row of e.conclusions.sort((a, b) => b.version - a.version))
    result += `### V${row.version} ${row.title}${row.isCurrent ? "（当前）" : ""}\n\n${date(row.createdAt, true)}\n\n${markdown(row.content)}\n**主要依据**\n\n${markdown(row.evidence)}\n**对初始观点的修正**\n\n${markdown(row.revisedFromInitial)}\n**未解决的问题**\n\n${markdown(row.unresolvedIssues)}\n`;
  result += `\n## 后续思考\n\n${markdown(q.nextThought)}\n## 相关问题\n\n`;
  for (const relation of await db.relatedQuestions
    .filter((r) => r.questionId === id || r.relatedId === id)
    .toArray()) {
    const other = await db.questions.get(
      relation.questionId === id ? relation.relatedId : relation.questionId,
    );
    if (other) result += `- ${fileNo(other.fileNumber)} ${other.title}\n`;
  }
  return result + "\n---\nQUESTION ARCHIVE · THE ART OF QUESTIONING.\n";
}
export async function exportMarkdown(id: string) {
  const q = await db.questions.get(id);
  if (!q) throw Error("档案不存在。");
  const attachments = await db.attachments
    .where("questionId")
    .equals(id)
    .toArray();
  const text = await questionMarkdown(id);
  const name = safeName(`${String(q.fileNumber).padStart(4, "0")}-${q.title}`);
  if (!attachments.length) {
    download(
      new Blob([text], { type: "text/markdown;charset=utf-8" }),
      `${name}.md`,
    );
    return;
  }
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  zip.file(`${name}.md`, text);
  for (const a of attachments)
    zip.file(attachmentPath(a.id, a.fileName), a.blob);
  download(await zip.generateAsync({ type: "blob" }), `${name}-Markdown.zip`);
}
export async function exportAllMarkdown() {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const q of await db.questions.toArray()) {
    zip.file(
      `${String(q.fileNumber).padStart(4, "0")}-${safeName(q.title)}.md`,
      await questionMarkdown(q.id),
    );
  }
  for (const a of await db.attachments.toArray())
    zip.file(attachmentPath(a.id, a.fileName), a.blob);
  download(
    await zip.generateAsync({ type: "blob" }),
    "QUESTION-ARCHIVE-Markdown.zip",
  );
}
let fontBytes: Promise<ArrayBuffer> | null = null;
export async function exportPDF(id: string) {
  const [{ PDFDocument, rgb }, { default: fontkit }] = await Promise.all([
    import("pdf-lib"),
    import("@pdf-lib/fontkit"),
  ]);
  const { question: q, entries: e } = await bundle(id);
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  fontBytes ??= fetch(`${import.meta.env.BASE_URL}fonts/NotoSansSC.ttf`)
    .then((response) => {
      if (!response.ok) throw Error("PDF 中文字体加载失败。");
      return response.arrayBuffer();
    })
    .catch((error) => {
      fontBytes = null;
      throw error;
    });
  const font = await pdf.embedFont(await fontBytes, { subset: false });
  const charset = new Set(font.getCharacterSet());
  const printable = (value: string) =>
    Array.from(value)
      .map((char) =>
        char === "\n" || char === "\r" || charset.has(char.codePointAt(0)!)
          ? char
          : `[U+${char.codePointAt(0)!.toString(16).toUpperCase()}]`,
      )
      .join("");
  const width = 595,
    height = 842,
    margin = 48,
    bottom = 58;
  let page = pdf.addPage([width, height]),
    y = height - margin;
  const fresh = () => {
    page = pdf.addPage([width, height]);
    y = height - margin;
  };
  const write = (value: string, size = 11, color = rgb(0.15, 0.14, 0.13)) => {
    const lineHeight = size * 1.7;
    for (const paragraph of printable(value.replace(/\t/g, "  ")).split("\n")) {
      let line = "";
      for (const char of Array.from(paragraph)) {
        if (
          line &&
          font.widthOfTextAtSize(line + char, size) > width - margin * 2
        ) {
          if (y - lineHeight < bottom) fresh();
          page.drawText(line, { x: margin, y: y - size, size, font, color });
          y -= lineHeight;
          line = "";
        }
        line += char;
      }
      if (y - lineHeight < bottom) fresh();
      page.drawText(line, { x: margin, y: y - size, size, font, color });
      y -= lineHeight;
    }
    y -= 6;
  };
  write("QUESTION ARCHIVE", 15, rgb(0.62, 0.22, 0.18));
  y -= 56;
  write(fileNo(q.fileNumber), 12);
  write(q.title, 28, rgb(0.62, 0.22, 0.18));
  write(q.description, 13);
  y -= 20;
  write(
    `${statuses[q.status]}\n创建于 ${date(q.createdAt)}\n更新于 ${date(q.updatedAt)}`,
    11,
  );
  y -= 30;
  write("每一个问题，都值得被认真对待。", 15);
  fresh();
  const section = (name: string, content: string) => {
    if (y < 120) fresh();
    write(name, 17, rgb(0.62, 0.22, 0.18));
    write(content || "尚未记录。");
    y -= 12;
  };
  section("问题背景", plain(q.background));
  section("最初的想法", plain(q.initialThought));
  section(
    "子问题",
    e.subQuestions
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(
        (row) =>
          `${row.status === "completed" ? "[已完成]" : "[待探索]"} ${row.title}\n${row.description}`,
      )
      .join("\n\n"),
  );
  const recordText = (row: RecordItem, fields: [keyof RecordItem, string][]) =>
    `${row.title}\n${fields
      .map(([key, label]) => {
        const value = row[key];
        const display =
          (key === "publishedAt" || key === "discussedAt") &&
          typeof value === "number"
            ? date(value)
            : key === "sourceType"
              ? {
                  personal: "个人观点",
                  external: "外部资料",
                  ai: "AI 观点",
                  other: "其他 / 待验证",
                }[row.sourceType]
              : typeof value === "object"
                ? plain(value as Rich)
                : value || "";
        return `${label}：${display}`;
      })
      .join("\n")}`;
  section(
    "资料与证据",
    e.references
      .map((row) =>
        recordText(row, [
          ["type", "资料类型"],
          ["author", "作者"],
          ["publishedAt", "发布日期"],
          ["publisher", "机构"],
          ["url", "链接"],
          ["summary", "摘要"],
          ["notes", "批注"],
        ]),
      )
      .join("\n\n"),
  );
  section(
    "观点与不同解释",
    e.opinions
      .map((row) =>
        recordText(row, [
          ["sourceType", "来源类型"],
          ["sourceName", "来源"],
          ["content", "观点"],
          ["supportingEvidence", "支持依据"],
          ["opposingEvidence", "反对依据"],
        ]),
      )
      .join("\n\n"),
  );
  section(
    "与 AI 的讨论",
    e.conversations
      .map((row) =>
        recordText(row, [
          ["provider", "工具"],
          ["discussedAt", "讨论日期"],
          ["userPrompt", "提问"],
          ["aiResponse", "AI 回答"],
          ["personalReflection", "个人反思"],
        ]),
      )
      .join("\n\n"),
  );
  section(
    "目前形成的理解 / 历史版本",
    e.conclusions
      .sort((a, b) => b.version - a.version)
      .map(
        (row) =>
          `版本 ${row.version}${row.isCurrent ? "（当前）" : ""} · ${date(row.createdAt)}\n${recordText(
            row,
            [
              ["content", "结论"],
              ["evidence", "主要依据"],
              ["revisedFromInitial", "对初始观点的修正"],
              ["unresolvedIssues", "未解决的问题"],
            ],
          )}`,
      )
      .join("\n\n"),
  );
  section("后续思考", plain(q.nextThought));
  const related = [];
  for (const relation of await db.relatedQuestions
    .filter((r) => r.questionId === id || r.relatedId === id)
    .toArray()) {
    const other = await db.questions.get(
      relation.questionId === id ? relation.relatedId : relation.questionId,
    );
    if (other) related.push(`${fileNo(other.fileNumber)} ${other.title}`);
  }
  section("相关问题", related.join("\n"));
  const allAttachments = await db.attachments
    .where("questionId")
    .equals(id)
    .toArray();
  if (allAttachments.length)
    section(
      "本地附件目录",
      allAttachments
        .map((a) => `${a.fileName} · ${(a.size / 1024).toFixed(1)} KB`)
        .join("\n"),
    );
  const images = allAttachments
    .filter((a) =>
      ["image/png", "image/jpeg", "image/webp"].includes(a.mimeType),
    )
    .map((a) => ({ fileName: a.fileName, mimeType: a.mimeType, blob: a.blob }));
  const collectImages = (node: Rich, caption: string) => {
    if (!node) return;
    if (
      node.type === "image" &&
      typeof node.attrs?.src === "string" &&
      /^data:image\/(png|jpeg|webp);base64,/.test(node.attrs.src)
    ) {
      const [header, encoded] = node.attrs.src.split(",");
      const bytes = Uint8Array.from(atob(encoded), (char) =>
        char.charCodeAt(0),
      );
      const mimeType = header.slice(5, header.indexOf(";"));
      images.push({
        fileName: String(node.attrs.alt || caption),
        mimeType,
        blob: new Blob([bytes], { type: mimeType }),
      });
    }
    for (const child of node.content || []) collectImages(child, caption);
  };
  collectImages(q.background, "问题背景中的图片");
  collectImages(q.initialThought, "最初想法中的图片");
  collectImages(q.nextThought, "后续思考中的图片");
  for (const rows of Object.values(e))
    for (const row of rows)
      for (const value of Object.values(row))
        if (value && typeof value === "object")
          collectImages(value as Rich, `${row.title}中的图片`);
  for (const attachment of images) {
    let bytes = await attachment.blob.arrayBuffer();
    if (attachment.mimeType === "image/webp") {
      const bitmap = await createImageBitmap(attachment.blob);
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
      bitmap.close();
      const png = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(Error("图片转换失败。"))),
          "image/png",
        ),
      );
      bytes = await png.arrayBuffer();
    }
    const image =
      attachment.mimeType !== "image/jpeg"
        ? await pdf.embedPng(bytes)
        : await pdf.embedJpg(bytes);
    fresh();
    write(attachment.fileName, 14);
    const scale = Math.min(
      (width - margin * 2) / image.width,
      (height - 160) / image.height,
      1,
    );
    page.drawImage(image, {
      x: margin,
      y: y - image.height * scale,
      width: image.width * scale,
      height: image.height * scale,
    });
    y -= image.height * scale + 20;
  }
  const pages = pdf.getPages();
  pages.forEach((p, index) => {
    p.drawLine({
      start: { x: margin, y: 40 },
      end: { x: width - margin, y: 40 },
      thickness: 0.5,
      color: rgb(0.84, 0.8, 0.74),
    });
    p.drawText(`QUESTION ARCHIVE   /   ${index + 1} / ${pages.length}`, {
      x: margin,
      y: 25,
      size: 8,
      font,
      color: rgb(0.4, 0.37, 0.33),
    });
  });
  pdf.setTitle(q.title);
  pdf.setAuthor("QUESTION ARCHIVE");
  download(
    new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" }),
    `${safeName(q.title)}.pdf`,
  );
}
export type CardTemplate = "cover" | "quote" | "insight" | "poster";
export type CardRatio = "1:1" | "4:5" | "16:9";
export async function drawCard(
  canvas: HTMLCanvasElement,
  q: Question,
  template: CardTemplate,
  ratio: CardRatio,
  excerpt: string,
) {
  await document.fonts.load('400 48px "Noto Serif SC"', q.title + excerpt);
  await document.fonts.ready;
  const [w, h] =
    ratio === "16:9"
      ? [1600, 900]
      : ratio === "4:5"
        ? [1080, 1350]
        : [1080, 1080];
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  if (!c) throw Error("浏览器不支持图片导出。");
  const palettes = {
    cover: ["#F3EDE2", "#272421", "#9D382F"],
    quote: ["#9D382F", "#F3EDE2", "#D7BD83"],
    insight: ["#A5A58B", "#272421", "#9D382F"],
    poster: ["#D56A45", "#272421", "#F3EDE2"],
  };
  const [bg, ink, accent] = palettes[template];
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  const pad = w * 0.075;
  if (template === "poster") {
    c.fillStyle = accent;
    c.beginPath();
    c.arc(w * 0.88, h * 0.42, w * 0.23, 0, Math.PI * 2);
    c.fill();
  } else {
    c.strokeStyle = accent;
    c.beginPath();
    c.arc(w * 0.94, h * 0.48, w * 0.23, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = ink;
  c.font = `500 ${w * 0.019}px "Space Grotesk",Arial`;
  c.fillText("QUESTION ARCHIVE", pad, pad);
  c.textAlign = "right";
  c.fillText(fileNo(q.fileNumber), w - pad, pad);
  c.textAlign = "left";
  c.strokeStyle = ink;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(pad, pad + 28);
  c.lineTo(w - pad, pad + 28);
  c.stroke();
  const wrap = (text: string, size: number, maxWidth: number) => {
    c.font = `600 ${size}px "Noto Serif SC",serif`;
    const lines: string[] = [];
    for (const para of text.split("\n")) {
      let line = "";
      for (const char of Array.from(para)) {
        if (line && c.measureText(line + char).width > maxWidth) {
          lines.push(line);
          line = "";
        }
        line += char;
      }
      lines.push(line);
    }
    return lines;
  };
  const maxWidth = w - pad * 2,
    top = pad + 90,
    titleBox = h * 0.38,
    bodyBox = h * 0.22;
  let size = w * 0.063;
  let lines = wrap(q.title, size, maxWidth);
  while (lines.length * size * 1.45 > titleBox && size > 12) {
    size -= 1;
    lines = wrap(q.title, size, maxWidth);
  }
  c.fillStyle = ink;
  c.font = `600 ${size}px "Noto Serif SC",serif`;
  lines.forEach((line, index) =>
    c.fillText(line, pad, top + size + index * size * 1.45),
  );
  let bodySize = w * 0.028,
    bodyLines = wrap(excerpt, bodySize, maxWidth);
  while (bodyLines.length * bodySize * 1.6 > bodyBox && bodySize > 10) {
    bodySize -= 1;
    bodyLines = wrap(excerpt, bodySize, maxWidth);
  }
  c.fillStyle = template === "quote" ? "#D7BD83" : ink;
  c.font = `400 ${bodySize}px "Noto Serif SC",serif`;
  const bodyY = top + titleBox + 24;
  bodyLines.forEach((line, index) =>
    c.fillText(line, pad, bodyY + bodySize + index * bodySize * 1.6),
  );
  c.strokeStyle = ink;
  c.beginPath();
  c.moveTo(pad, h - pad - 55);
  c.lineTo(w - pad, h - pad - 55);
  c.stroke();
  c.fillStyle = ink;
  c.font = `400 ${w * 0.017}px "Noto Sans SC",sans-serif`;
  c.fillText(
    {
      cover: "每一个问题，都值得被认真对待。",
      quote: "不同的观点，让理解更加完整。",
      insight: "CURRENT UNDERSTANDING · 当前阶段的理解",
      poster: "THE ART OF QUESTIONING.",
    }[template],
    pad,
    h - pad - 14,
  );
  c.fillText(`${date(q.updatedAt)} · ${statuses[q.status]}`, pad, h - pad + 18);
}
export async function exportPNG(canvas: HTMLCanvasElement, q: Question) {
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (value) => (value ? resolve(value) : reject(Error("图片生成失败。"))),
      "image/png",
    ),
  );
  download(blob, `${safeName(q.title)}-card.png`);
}
