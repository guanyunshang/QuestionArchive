type PendingEditor = { dirty: () => boolean; flush: () => Promise<boolean> };
const editors = new Set<PendingEditor>();
export function registerEditor(editor: PendingEditor) {
  editors.add(editor);
  return () => {
    editors.delete(editor);
  };
}
export function hasPendingEdits() {
  return [...editors].some((editor) => editor.dirty());
}
export async function flushPendingEdits() {
  const results = await Promise.all(
    [...editors].map((editor) => editor.flush()),
  );
  return results.every(Boolean);
}
