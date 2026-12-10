import {
  Component,
  lazy,
  Suspense,
  useState,
  type ReactNode,
  useEffect,
} from "react";
import {
  HashRouter,
  Routes,
  Route,
  NavLink,
  Link,
  useLocation,
} from "react-router-dom";
import {
  House,
  Archive,
  Sparkles,
  Shapes,
  History,
  ChartNoAxesCombined,
  DatabaseBackup,
  Settings as SettingsIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  Plus,
} from "lucide-react";
import { AppProvider, DatabaseGate, useApp } from "./context";
import { Button, IconButton, Modal, Empty } from "../components/ui";
import { useNavigate } from "react-router-dom";
import { hasPendingEdits, flushPendingEdits } from "../services/pendingEdits";
const Overview = lazy(() => import("../pages/Overview")),
  Archives = lazy(() => import("../pages/Archives")),
  Detail = lazy(() => import("../pages/QuestionDetail")),
  Inbox = lazy(() => import("../pages/Inbox")),
  Categories = lazy(() => import("../pages/Categories")),
  Timeline = lazy(() => import("../pages/Timeline")),
  Insights = lazy(() => import("../pages/Insights")),
  Settings = lazy(() => import("../pages/Settings")),
  Backup = lazy(() => import("../pages/Backup"));
const QuestionForm = lazy(() =>
  import("../features/QuestionForm").then((module) => ({
    default: module.QuestionForm,
  })),
);
const navigation = [
  { to: "/", label: "首页", en: "Overview", icon: House },
  { to: "/archives", label: "我的档案", en: "Archives", icon: Archive },
  { to: "/inbox", label: "灵感收集", en: "Inbox", icon: Sparkles },
  { to: "/categories", label: "主题分类", en: "Categories", icon: Shapes },
  { to: "/timeline", label: "思考时间线", en: "Timeline", icon: History },
  {
    to: "/insights",
    label: "数据洞察",
    en: "Insights",
    icon: ChartNoAxesCombined,
  },
  { to: "/backup", label: "数据备份", en: "Backup", icon: DatabaseBackup },
  { to: "/settings", label: "设置", en: "Settings", icon: SettingsIcon },
];
class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="loading-screen">
        <h1>内容暂时无法读取</h1>
        <p>你的浏览器数据不会被自动清除。请刷新重试，或检查浏览器存储设置。</p>
        <Button onClick={() => location.reload()}>刷新页面</Button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function Shell() {
  const { preferences, changePreferences, notify } = useApp(),
    [mobile, setMobile] = useState(false),
    [creating, setCreating] = useState(false),
    navigate = useNavigate(),
    location = useLocation();
  useEffect(() => {
    const guard = (event: MouseEvent) => {
      const target = (event.target as Element).closest("a");
      if (
        !target ||
        event.ctrlKey ||
        event.metaKey ||
        event.button !== 0 ||
        !hasPendingEdits()
      )
        return;
      const url = new URL(target.href);
      if (
        url.origin !== window.location.origin ||
        !url.hash.startsWith("#/") ||
        target.target === "_blank"
      )
        return;
      event.preventDefault();
      void flushPendingEdits().then((success) => {
        if (success) navigate(url.hash.slice(1));
        else
          notify(
            "尚有内容未能保存，已保留当前输入。请处理保存错误后再离开。",
            true,
          );
      });
    };
    document.addEventListener("click", guard, true);
    return () => document.removeEventListener("click", guard, true);
  }, [navigate, notify]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    setMobile(false);
  }, [location.pathname]);
  const links = (drawer = false) => (
    <nav aria-label={drawer ? "移动端主导航" : "主导航"}>
      {navigation.map(({ to, label, en, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          title={`${label} ${en}`}
          onClick={() => setMobile(false)}
        >
          <Icon size={20} strokeWidth={1.6} />
          <span>
            {label}
            <small>{en}</small>
          </span>
        </NavLink>
      ))}
    </nav>
  );
  return (
    <div
      className={`app-shell ${preferences.sidebarCollapsed ? "sidebar-collapsed" : ""}`}
    >
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        跳到主要内容
      </a>
      <aside className="sidebar">
        <Link className="sidebar-brand" to="/" aria-label="问题档案馆首页">
          <span className="brand-q">Q.</span>
          <span>
            QUESTION
            <br />
            ARCHIVE<small>问题档案馆</small>
          </span>
        </Link>
        <div className="sidebar-label">A PERSONAL THINKING SPACE</div>
        {links()}
        <div className="sidebar-bottom">
          <p>
            每一个问题，
            <br />
            都值得被认真对待。
          </p>
          <IconButton
            label={preferences.sidebarCollapsed ? "展开导航" : "收起导航"}
            onClick={() =>
              void changePreferences({
                sidebarCollapsed: !preferences.sidebarCollapsed,
              })
            }
          >
            {preferences.sidebarCollapsed ? (
              <PanelLeftOpen size={20} />
            ) : (
              <PanelLeftClose size={20} />
            )}
          </IconButton>
        </div>
      </aside>
      <div className="app-body">
        <header className="topbar">
          <div className="topbar-start">
            <IconButton
              className="mobile-menu"
              label="打开导航"
              onClick={() => setMobile(true)}
            >
              <Menu size={22} />
            </IconButton>
            <span>
              问题档案馆 <i>/</i>{" "}
              {navigation.find(
                (n) => n.to !== "/" && location.pathname.startsWith(n.to),
              )?.en || "Overview"}
            </span>
          </div>
          <span className="topbar-motto">THE ART OF QUESTIONING.</span>
          <Button variant="secondary small" onClick={() => setCreating(true)}>
            <Plus size={17} />
            <span>记录问题</span>
          </Button>
        </header>
        <main id="main-content" tabIndex={-1}>
          <div className="route-content" key={location.pathname}>
            <Suspense
              fallback={<p className="loading-screen">正在打开档案空间……</p>}
            >
              <Routes>
                <Route path="/" element={<Overview />} />
                <Route path="/archives" element={<Archives />} />
                <Route path="/archives/:id" element={<Detail />} />
                <Route path="/inbox" element={<Inbox />} />
                <Route path="/categories" element={<Categories />} />
                <Route path="/timeline" element={<Timeline />} />
                <Route path="/insights" element={<Insights />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/backup" element={<Backup />} />
                <Route
                  path="*"
                  element={
                    <Empty action="返回首页" onAction={() => navigate("/")}>
                      这个页面暂时不存在。
                    </Empty>
                  }
                />
              </Routes>
            </Suspense>
          </div>
        </main>
        <footer className="site-footer">
          <span>
            QUESTION ARCHIVE <i>·</i> KEEP ASKING.
          </span>
          <span>本地优先 · 请定期备份</span>
        </footer>
      </div>
      {mobile && (
        <Modal title="问题档案馆" onClose={() => setMobile(false)}>
          {links(true)}
        </Modal>
      )}
      {creating && (
        <Suspense
          fallback={
            <div className="toast" role="status">
              正在打开编辑器……
            </div>
          }
        >
          <QuestionForm
            onClose={() => setCreating(false)}
            onSaved={(q) => {
              setCreating(false);
              navigate(`/archives/${q.id}`);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
export default function App() {
  return (
    <ErrorBoundary>
      <DatabaseGate>
        <AppProvider>
          <HashRouter>
            <Shell />
          </HashRouter>
        </AppProvider>
      </DatabaseGate>
    </ErrorBoundary>
  );
}
