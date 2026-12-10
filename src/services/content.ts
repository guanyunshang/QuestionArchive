import type { Rich } from "../types/models";
export function plain(node: Rich): string {
  if (!node) return "";
  return (
    (node.text || "") +
    (node.content
      ?.map(
        (child) =>
          plain(child) +
          ([
            "paragraph",
            "heading",
            "listItem",
            "blockquote",
            "codeBlock",
          ].includes(child.type || "")
            ? "\n"
            : ""),
      )
      .join("") || "")
  );
}
export function textDoc(text: string): Rich {
  return {
    type: "doc",
    content: text
      .split("\n")
      .map((line) => ({
        type: "paragraph",
        content: line ? [{ type: "text", text: line }] : [],
      })),
  };
}
export function safeUrl(url: string): boolean {
  if (!url) return true;
  try {
    return ["https:", "http:"].includes(new URL(url).protocol);
  } catch {
    return false;
  }
}
export function date(value: number, time = false) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(time ? ({ hour: "2-digit", minute: "2-digit" } as const) : {}),
  }).format(value);
}
export function fileNo(value: number) {
  return `FILE NO. ${String(value).padStart(4, "0")}`;
}
export function errorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /quota/i.test(message)
    ? "浏览器空间不足。请导出备份并释放存储空间，当前输入仍保留。"
    : message || "操作失败，请重试。";
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
