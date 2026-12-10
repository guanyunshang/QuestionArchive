import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../database/db";
import { getPreferences, patchPreferences } from "../database/repository";
import { defaultPreferences, type Preferences } from "../types/models";
import { errorMessage } from "../services/content";
type Context = {
  preferences: Preferences;
  changePreferences: (patch: Partial<Preferences>) => Promise<void>;
  notify: (message: string, error?: boolean) => void;
  confirm: (message: string) => Promise<boolean>;
};
const AppContext = createContext<Context | null>(null);
export function useApp() {
  return useContext(AppContext)!;
}
export function AppProvider({ children }: { children: ReactNode }) {
  const persisted = useLiveQuery(getPreferences, [], defaultPreferences);
  const [preferences, setPreferences] = useState(defaultPreferences);
  const pendingPreferences = useRef(0);
  useEffect(() => {
    if (!pendingPreferences.current) setPreferences(persisted);
  }, [persisted]);
  const [toast, setToast] = useState<{
    message: string;
    error: boolean;
  } | null>(null);
  const [confirmation, setConfirmation] = useState<{
    message: string;
    resolve: (answer: boolean) => void;
  } | null>(null);
  const notify = useCallback(
    (message: string, error = false) => setToast({ message, error }),
    [],
  );
  useEffect(() => {
    if (!toast || toast.error) return;
    const id = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(id);
  }, [toast]);
  const changePreferences = async (patch: Partial<Preferences>) => {
    pendingPreferences.current += 1;
    setPreferences((current) => ({ ...current, ...patch }));
    try {
      const saved = await patchPreferences(patch);
      if (pendingPreferences.current === 1) setPreferences(saved);
    } catch (error) {
      notify(errorMessage(error), true);
      try {
        if (pendingPreferences.current === 1)
          setPreferences(await getPreferences());
      } catch {
        /* Keep the visible error until the user retries. */
      }
    } finally {
      pendingPreferences.current -= 1;
    }
  };
  useEffect(() => {
    document.documentElement.dataset.density = preferences.density;
    document.documentElement.dataset.motion = String(preferences.animation);
  }, [preferences]);
  return (
    <AppContext.Provider
      value={{
        preferences,
        changePreferences,
        notify,
        confirm: (message) =>
          new Promise((resolve) => setConfirmation({ message, resolve })),
      }}
    >
      {children}
      {toast && (
        <div
          role={toast.error ? "alert" : "status"}
          className={`toast ${toast.error ? "toast-error" : ""}`}
        >
          {toast.message}
          <button onClick={() => setToast(null)} aria-label="关闭提示">
            ×
          </button>
        </div>
      )}
      {confirmation && (
        <ConfirmDialog
          message={confirmation.message}
          done={(answer) => {
            confirmation.resolve(answer);
            setConfirmation(null);
          }}
        />
      )}
    </AppContext.Provider>
  );
}
import { Modal, Button } from "../components/ui";
function ConfirmDialog({
  message,
  done,
}: {
  message: string;
  done: (answer: boolean) => void;
}) {
  return (
    <Modal title="确认这次操作" onClose={() => done(false)}>
      <p>{message}</p>
      <div className="form-actions">
        <Button variant="secondary" onClick={() => done(false)}>
          取消
        </Button>
        <Button variant="danger" onClick={() => done(true)}>
          确认
        </Button>
      </div>
    </Modal>
  );
}
export function DatabaseGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    db.open()
      .then(() => setState("ready"))
      .catch(() => setState("error"));
  }, []);
  if (state === "loading")
    return <div className="loading-screen">正在打开你的思考档案……</div>;
  if (state === "error")
    return (
      <div className="loading-screen">
        <h1>本地数据暂时无法访问</h1>
        <p>请检查浏览器是否允许 IndexedDB 存储。已有数据不会被清除。</p>
        <Button onClick={() => location.reload()}>重新尝试</Button>
      </div>
    );
  return children;
}
