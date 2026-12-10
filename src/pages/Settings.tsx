import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageTitle, Field, Button } from "../components/ui";
import { useApp } from "../app/context";
export default function Settings() {
  const { preferences: p, changePreferences } = useApp();
  const [usage, setUsage] = useState<StorageEstimate | null>(null);
  const refresh = () =>
    navigator.storage
      ?.estimate?.()
      .then(setUsage)
      .catch(() => setUsage(null));
  useEffect(() => {
    void refresh();
  }, []);
  return (
    <>
      <PageTitle
        eyebrow="PREFERENCES & SETTINGS"
        title="设置"
        description="让这个思考空间，更符合你的使用习惯。"
      />
      <div className="settings-layout">
        <section className="settings-section">
          <p className="eyebrow">APPEARANCE</p>
          <h2>外观与阅读</h2>
          <p className="muted">象牙白 × 酒红色 · QUESTION ARCHIVE 品牌主题</p>
          <div className="brand-swatches" aria-label="品牌配色">
            <i />
            <i />
            <i />
            <i />
          </div>
          <Field label="显示密度">
            <select
              value={p.density}
              onChange={(e) =>
                void changePreferences({
                  density: e.target.value as typeof p.density,
                })
              }
            >
              <option value="comfortable">舒适</option>
              <option value="compact">紧凑</option>
            </select>
          </Field>
          <Field label="默认档案视图">
            <select
              value={p.defaultView}
              onChange={(e) =>
                void changePreferences({
                  defaultView: e.target.value as typeof p.defaultView,
                })
              }
            >
              <option value="grid">杂志网格</option>
              <option value="list">索引列表</option>
            </select>
          </Field>
          <label className="setting-toggle">
            <span>收起桌面导航</span>
            <input
              type="checkbox"
              checked={p.sidebarCollapsed}
              onChange={(e) =>
                void changePreferences({ sidebarCollapsed: e.target.checked })
              }
            />
          </label>
          <label className="setting-toggle">
            <span>界面动画（尊重系统减少动态效果设置）</span>
            <input
              type="checkbox"
              checked={p.animation}
              onChange={(e) =>
                void changePreferences({ animation: e.target.checked })
              }
            />
          </label>
        </section>
        <section className="settings-section">
          <p className="eyebrow">WRITING</p>
          <h2>编辑与保存</h2>
          <label className="setting-toggle">
            <span>背景、初始想法、后续思考自动保存</span>
            <input
              type="checkbox"
              checked={p.autoSave}
              onChange={(e) =>
                void changePreferences({ autoSave: e.target.checked })
              }
            />
          </label>
          <p className="muted">
            停止输入约 800ms
            后保存。资料、观点和结论等记录在独立表单中确认保存；结论只在主动保存时生成新版本。
          </p>
          <label className="setting-toggle">
            <span>显示自动保存状态</span>
            <input
              type="checkbox"
              checked={p.saveIndicator}
              onChange={(e) =>
                void changePreferences({ saveIndicator: e.target.checked })
              }
            />
          </label>
        </section>
        <section className="settings-section">
          <p className="eyebrow">LOCAL DATA</p>
          <h2>这些记录，属于你。</h2>
          <p>
            档案只保存在当前浏览器，不会自动跨设备同步。清理浏览器站点数据可能造成数据丢失，请定期导出备份。
          </p>
          <p>
            {usage
              ? `本站已使用约 ${(Number(usage.usage || 0) / 1024 / 1024).toFixed(2)} MB；浏览器估算可用配额 ${(Number(usage.quota || 0) / 1024 / 1024).toFixed(0)} MB。`
              : "浏览器暂不支持查询存储配额。"}
          </p>
          <div className="inline-actions">
            <Button variant="secondary" onClick={() => void refresh()}>
              刷新存储信息
            </Button>
            <Link className="button" to="/backup">
              导出全部数据 / 导入备份
            </Link>
          </div>
          <p className="metadata">
            QUESTION ARCHIVE · V1.0 · THE ART OF QUESTIONING.
          </p>
        </section>
      </div>
    </>
  );
}
