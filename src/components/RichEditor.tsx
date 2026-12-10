import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { useEffect, useRef, useState } from "react";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Heading2,
  Code,
  Link2,
  ImagePlus,
  Minus,
  Strikethrough,
  Undo2,
  Redo2,
} from "lucide-react";
import type { Rich } from "../types/models";
import { safeUrl, errorMessage } from "../services/content";
import { IconButton, Button, Modal, Field, ErrorText } from "./ui";
import { useApp } from "../app/context";
import { registerEditor } from "../services/pendingEdits";
const extensions = [
  StarterKit.configure({
    link: { openOnClick: false, protocols: ["http", "https"], autolink: false },
  }),
  Image.configure({ allowBase64: true }),
];
export function RichEditor({
  value,
  onChange,
  label = "内容",
  readOnly = false,
}: {
  value: Rich;
  onChange?: (value: Rich) => void;
  label?: string;
  readOnly?: boolean;
}) {
  const [linkOpen, setLinkOpen] = useState(false),
    [url, setUrl] = useState("");
  const { notify } = useApp();
  const imageRef = useRef<HTMLInputElement>(null);
  const editor = useEditor({
    extensions,
    content: value || { type: "doc", content: [{ type: "paragraph" }] },
    editable: !readOnly,
    onUpdate: ({ editor }) => onChange?.(editor.getJSON()),
    editorProps: {
      transformPastedHTML: (html) => {
        const template = document.createElement("template");
        template.innerHTML = html;
        template.content
          .querySelectorAll("script,style,iframe,object,embed,link,meta")
          .forEach((node) => node.remove());
        let removed = false;
        template.content.querySelectorAll("img").forEach((image) => {
          if (
            !/^data:image\/(png|jpeg|webp);base64,/.test(
              image.getAttribute("src") || "",
            )
          ) {
            image.remove();
            removed = true;
          }
        });
        if (removed)
          notify("外部图片未自动保存，请使用插入图片或资料附件保存本地副本。");
        return template.innerHTML;
      },
      attributes: {
        "aria-label": label,
        role: "textbox",
        "aria-multiline": "true",
      },
    },
  });
  useEffect(() => {
    if (editor && readOnly)
      editor.commands.setContent(value || { type: "doc", content: [] }, {
        emitUpdate: false,
      });
  }, [value, editor, readOnly]);
  if (!editor) return null;
  return (
    <div className={`rich-editor ${readOnly ? "read-only" : ""}`}>
      {!readOnly && (
        <div
          className="editor-toolbar"
          role="toolbar"
          aria-label={`${label}格式工具`}
        >
          <IconButton
            label="粗体"
            aria-pressed={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold size={16} />
          </IconButton>
          <IconButton
            label="斜体"
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic size={16} />
          </IconButton>
          <IconButton
            label="删除线"
            onClick={() => editor.chain().focus().toggleStrike().run()}
          >
            <Strikethrough size={16} />
          </IconButton>
          <IconButton
            label="标题"
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 2 }).run()
            }
          >
            <Heading2 size={16} />
          </IconButton>
          <IconButton
            label="项目列表"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            <List size={16} />
          </IconButton>
          <IconButton
            label="编号列表"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered size={16} />
          </IconButton>
          <IconButton
            label="引用"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <Quote size={16} />
          </IconButton>
          <IconButton
            label="行内代码"
            onClick={() => editor.chain().focus().toggleCode().run()}
          >
            <Code size={16} />
          </IconButton>
          <IconButton
            label="分隔线"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
          >
            <Minus size={16} />
          </IconButton>
          <IconButton
            label="链接"
            onClick={() => {
              setUrl(editor.getAttributes("link").href || "");
              setLinkOpen(true);
            }}
          >
            <Link2 size={16} />
          </IconButton>
          <IconButton
            label="插入图片"
            onClick={() => imageRef.current?.click()}
          >
            <ImagePlus size={16} />
          </IconButton>
          <IconButton
            label="撤销"
            onClick={() => editor.chain().focus().undo().run()}
          >
            <Undo2 size={16} />
          </IconButton>
          <IconButton
            label="重做"
            onClick={() => editor.chain().focus().redo().run()}
          >
            <Redo2 size={16} />
          </IconButton>
          <input
            ref={imageRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              if (file.size > 5 * 1024 * 1024) {
                notify(
                  "编辑器图片请控制在 5 MB 内；更大的文件可作为资料附件保存。",
                  true,
                );
                return;
              }
              const reader = new FileReader();
              reader.onload = () =>
                editor
                  .chain()
                  .focus()
                  .setImage({ src: String(reader.result), alt: file.name })
                  .run();
              reader.onerror = () => notify("图片读取失败。", true);
              reader.readAsDataURL(file);
              event.target.value = "";
            }}
          />
        </div>
      )}
      <EditorContent editor={editor} />
      {linkOpen && (
        <Modal title="插入链接" onClose={() => setLinkOpen(false)}>
          <Field label="网址（留空移除链接）">
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://"
            />
          </Field>
          <ErrorText>
            {!safeUrl(url) && "只支持 http 或 https 链接。"}
          </ErrorText>
          <div className="form-actions">
            <Button
              disabled={!safeUrl(url)}
              onClick={() => {
                if (url)
                  editor
                    .chain()
                    .focus()
                    .extendMarkRange("link")
                    .setLink({ href: url })
                    .run();
                else editor.chain().focus().unsetLink().run();
                setLinkOpen(false);
              }}
            >
              确认链接
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
export function AutoSaveEditor({
  value,
  save,
  label,
}: {
  value: Rich;
  save: (next: Rich, previous: Rich) => Promise<void>;
  label: string;
}) {
  const { preferences } = useApp();
  const storageKey = useRef(
    `qa-draft:${window.location.hash}:${label}`,
  ).current;
  const [recovered] = useState<{ draft: Rich; base: Rich } | null>(() => {
    try {
      const cached = JSON.parse(sessionStorage.getItem(storageKey) || "null");
      return cached && JSON.stringify(cached.draft) !== JSON.stringify(value)
        ? cached
        : null;
    } catch {
      return null;
    }
  });
  const [draft, setDraft] = useState<Rich>(recovered ? recovered.draft : value),
    [state, setState] = useState(
      recovered ? "已恢复上次未保存的草稿，请核对后保存。" : "已保存。",
    ),
    [dirty, setDirty] = useState(Boolean(recovered));
  const baseline = useRef(recovered ? recovered.base : value),
    latest = useRef(draft),
    inFlight = useRef<Promise<boolean> | null>(null),
    alive = useRef(true),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    saveRef = useRef(save),
    prefsRef = useRef(preferences);
  saveRef.current = save;
  prefsRef.current = preferences;
  const differs = () =>
    JSON.stringify(latest.current) !== JSON.stringify(baseline.current);
  const flush = async (): Promise<boolean> => {
    if (inFlight.current) {
      const success = await inFlight.current;
      return success && differs() ? flush() : success;
    }
    if (!differs()) return true;
    const next = latest.current;
    if (alive.current) setState("正在保存……");
    inFlight.current = (async () => {
      try {
        await saveRef.current(next, baseline.current);
        baseline.current = next;
        try {
          const cached = JSON.parse(
            sessionStorage.getItem(storageKey) || "null",
          );
          if (JSON.stringify(cached?.draft) === JSON.stringify(next))
            sessionStorage.removeItem(storageKey);
        } catch {
          /* The persisted IndexedDB save has succeeded. */
        }
        if (alive.current) {
          setState("已保存。");
          setDirty(differs());
        }
        return true;
      } catch (error) {
        if (alive.current) setState(`保存失败：${errorMessage(error)}`);
        return false;
      }
    })();
    const success = await inFlight.current;
    inFlight.current = null;
    if (success && alive.current && prefsRef.current.autoSave && differs())
      timer.current = setTimeout(() => void flush(), 800);
    return success;
  };
  useEffect(() => {
    alive.current = true;
    const unregister = registerEditor({ dirty: differs, flush });
    return () => {
      unregister();
      alive.current = false;
      if (timer.current) clearTimeout(timer.current);
      void flush();
    };
  }, []);
  useEffect(() => {
    const before = (e: BeforeUnloadEvent) => {
      if (differs()) {
        e.preventDefault();
        void flush();
      }
    };
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, []);
  return (
    <div className="autosave-editor">
      <RichEditor
        label={label}
        value={draft}
        onChange={(next) => {
          latest.current = next;
          setDraft(next);
          setDirty(true);
          setState("尚未保存");
          try {
            sessionStorage.setItem(
              storageKey,
              JSON.stringify({ draft: next, base: baseline.current }),
            );
          } catch {
            /* Input remains in memory even if temporary draft storage is unavailable. */
          }
          if (timer.current) clearTimeout(timer.current);
          if (preferences.autoSave)
            timer.current = setTimeout(() => void flush(), 800);
        }}
      />
      <div className="save-line">
        {(preferences.saveIndicator || state.startsWith("保存失败")) && (
          <span
            role="status"
            className={state.startsWith("保存失败") ? "error-message" : ""}
          >
            {state}
          </span>
        )}
        <Button
          variant="secondary small"
          disabled={!dirty || state === "正在保存……"}
          onClick={() => void flush()}
        >
          保存{label}
        </Button>
      </div>
    </div>
  );
}
