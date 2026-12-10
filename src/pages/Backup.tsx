import { useState, useRef } from "react";
import { Download, Upload, ShieldCheck, FileArchive } from "lucide-react";
import { PageTitle, Button, Field, ErrorText } from "../components/ui";
import {
  downloadBackup,
  inspectBackup,
  restoreBackup,
  type RestorePlan,
} from "../services/backup";
import { exportAllMarkdown } from "../services/export";
import { useApp } from "../app/context";
import { date, errorMessage } from "../services/content";
export default function Backup() {
  const { notify, confirm } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [plan, setPlan] = useState<RestorePlan | null>(null),
    [mode, setMode] = useState<"replace" | "merge">("merge");
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageTitle
        eyebrow="DATA BACKUP & RECOVERY"
        title="数据备份与恢复"
        description="这些记录属于你。请定期备份，避免重要思考意外丢失。"
      />
      <div className="backup-banner">
        <ShieldCheck size={42} strokeWidth={1} />
        <div>
          <h2>为你的思考，留一份副本。</h2>
          <p>
            全部处理在本机浏览器完成。备份不会上传服务器，也不会自动跨设备同步。
          </p>
        </div>
      </div>
      <div className="backup-columns">
        <section className="backup-panel">
          <span className="eyebrow">01 / KEEP A COPY</span>
          <Download size={30} strokeWidth={1} />
          <h2>导出全部数据</h2>
          <p>
            ZIP
            包含全部档案、观点、资料、讨论、结论历史、附件、分类、灵感与设置，以及校验清单。
          </p>
          <Button
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await downloadBackup();
                notify("完整备份已生成。");
              })
            }
          >
            <FileArchive size={18} />
            导出完整 ZIP 备份
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await exportAllMarkdown();
                notify("全部档案 Markdown 已生成。");
              })
            }
          >
            导出全部 Markdown
          </Button>
        </section>
        <section className="backup-panel">
          <span className="eyebrow">02 / RETURN TO YOUR IDEAS</span>
          <Upload size={30} strokeWidth={1} />
          <h2>从备份恢复</h2>
          <p>
            先验证版本、结构、内容校验与附件完整性，再选择恢复方式。校验失败不会写入任何数据。
          </p>
          <input
            hidden
            ref={input}
            type="file"
            accept=".zip,application/zip"
            onChange={(e) => {
              const file = e.target.files?.[0];
              setPlan(null);
              if (file)
                void run(async () => {
                  const result = await inspectBackup(file);
                  setPlan(result);
                  notify("备份验证通过，请选择恢复方式并确认。");
                });
              e.target.value = "";
            }}
          />
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            选择 ZIP 备份文件
          </Button>
          {plan && (
            <div className="restore-options">
              <p>已验证：{date(plan.createdAt, true)} 的备份</p>
              <p>
                {plan.questionCount} 份档案 · {plan.attachmentCount} 个附件
              </p>
              <Field label="恢复方式">
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as typeof mode)}
                >
                  <option value="merge">合并导入</option>
                  <option value="replace">完整替换</option>
                </select>
              </Field>
              <p className="notice">
                {mode === "replace"
                  ? "当前数据将被备份中的数据替代。建议先导出当前备份。"
                  : "同 ID 档案保留现有整份档案，不混合覆盖其内容；同名分类和标签合并，编号冲突的新档案会重新编号。"}
              </p>
              <Button
                disabled={busy}
                onClick={async () => {
                  if (
                    await confirm(
                      mode === "replace"
                        ? "确认完整替换？当前所有档案将被备份中的数据代替。"
                        : "确认合并导入？已有同 ID 档案将保持原样。",
                    )
                  )
                    void run(async () => {
                      const result = await restoreBackup(plan, mode);
                      setPlan(null);
                      notify(
                        `数据恢复完成。新增 ${result.added} 份档案，保留 ${result.skipped} 份同 ID 档案。`,
                      );
                    });
                }}
              >
                确认恢复
              </Button>
            </div>
          )}
        </section>
      </div>
      <ErrorText>{error && `${error} 当前数据未因失败操作被替换。`}</ErrorText>
      {busy && <p role="status">正在处理，请保持此页面打开……</p>}
    </>
  );
}
