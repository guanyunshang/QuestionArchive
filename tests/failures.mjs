import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:4176/QuestionArchive/";
const server = spawn(
  process.execPath,
  [
    "node_modules/vite/bin/vite.js",
    "preview",
    "--host",
    "127.0.0.1",
    "--port",
    "4176",
    "--strictPort",
  ],
  { stdio: "pipe", windowsHide: true },
);
const browser = await chromium.launch({
  headless: true,
  ...(process.platform === "win32" ? { channel: "msedge" } : {}),
});
try {
  for (let i = 0; i < 30; i++) {
    try {
      await fetch(base);
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    }),
    page = await context.newPage();
  page.on("dialog", (d) => d.accept());
  await page.goto(base);
  await page.locator("h1").waitFor();
  await page
    .getByRole("button", { name: "记录一个新问题", exact: true })
    .first()
    .click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("问题标题 *").fill("异常场景中的安全记录");
  await dialog.getByRole("button", { name: "创建档案", exact: true }).click();
  await page
    .getByRole("heading", { name: "异常场景中的安全记录", exact: true })
    .waitFor();
  const questionURL = page.url();
  await page
    .locator('[contenteditable=true][aria-label="问题背景"]')
    .evaluate((element) => {
      const transfer = new DataTransfer();
      transfer.setData(
        "text/html",
        '<p>安全粘贴内容<strong>强调</strong></p><img src="https://example.org/tracker.png"><script>window.__unsafePaste=true</script>',
      );
      transfer.setData("text/plain", "安全粘贴内容强调");
      element.dispatchEvent(
        new ClipboardEvent("paste", {
          clipboardData: transfer,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
  await page.getByRole("button", { name: "保存问题背景", exact: true }).click();
  await page
    .locator("#chapter-background")
    .getByText("已保存。", { exact: true })
    .waitFor();
  assert.equal(await page.locator("#chapter-background img").count(), 0);
  assert.equal(await page.evaluate(() => window.__unsafePaste), undefined);
  console.log("PASS 粘贴脚本与外部图片被过滤，本地富文本可保存");
  await page.goto(base + "#/settings");
  await page.getByRole("heading", { name: "设置", exact: true }).waitFor();
  await page.getByLabel("背景、初始想法、后续思考自动保存").uncheck();
  await page.waitForTimeout(200);
  await page.goto(questionURL);
  await page
    .getByRole("heading", { name: "异常场景中的安全记录", exact: true })
    .waitFor();
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === "questions")
        throw new DOMException("Simulated storage quota", "QuotaExceededError");
      return original.apply(this, args);
    };
  });
  const background = () =>
    page.locator('[contenteditable=true][aria-label="问题背景"]');
  await background().fill("即使保存失败，也必须保留这段输入。");
  await page.getByRole("button", { name: "保存问题背景", exact: true }).click();
  await page
    .locator("#chapter-background")
    .getByRole("status")
    .filter({ hasText: /^保存失败/ })
    .waitFor();
  assert.match(await background().innerText(), /必须保留/);
  await page
    .getByRole("navigation", { name: "主导航", exact: true })
    .getByRole("link", { name: /我的档案/ })
    .click();
  await page.getByText(/尚有内容未能保存/).waitFor();
  assert.equal(page.url(), questionURL);
  console.log("PASS 模拟 QuotaExceededError、保存错误提示、输入保留及离开保护");
  await page.reload();
  await page
    .getByRole("heading", { name: "异常场景中的安全记录", exact: true })
    .waitFor();
  await page.getByText(/已恢复上次未保存的草稿/).waitFor();
  assert.match(await background().innerText(), /必须保留/);
  await page.getByRole("button", { name: "保存问题背景", exact: true }).click();
  await page
    .locator("#chapter-background")
    .getByText("已保存。", { exact: true })
    .waitFor();
  await page.reload();
  await page
    .getByRole("heading", { name: "异常场景中的安全记录", exact: true })
    .waitFor();
  assert.match(await background().innerText(), /必须保留/);
  console.log("PASS 保存失败后的刷新草稿恢复、重试与真实持久化");
  await page.route("**/fonts/NotoSansSC.ttf", (route) =>
    route.fulfill({ status: 500, body: "font failure" }),
  );
  await page.getByRole("button", { name: "导出", exact: true }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("导出格式").selectOption("pdf");
  await dialog.getByRole("button", { name: "生成并下载", exact: true }).click();
  await dialog
    .getByRole("alert")
    .filter({ hasText: "PDF 中文字体加载失败。" })
    .waitFor();
  assert.match(await page.locator("h1").innerText(), /安全记录/);
  await dialog.getByRole("button", { name: "关闭", exact: true }).click();
  console.log("PASS 模拟 PDF 字体下载失败，显示错误且保留档案");
  await page.getByRole("button", { name: "添加资料", exact: true }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("标题 *").fill("错误图片附件");
  await dialog.getByLabel("资料类型").selectOption("image");
  await dialog.getByLabel("本地附件", { exact: true }).setInputFiles({
    name: "not-image.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("text"),
  });
  await dialog.getByRole("button", { name: "保存记录", exact: true }).click();
  await dialog
    .getByRole("alert")
    .filter({ hasText: /图片资料仅支持/ })
    .waitFor();
  assert.equal(await dialog.getByLabel("标题 *").inputValue(), "错误图片附件");
  console.log("PASS 错误图片类型拒绝，表单输入不丢失");
  await context.close();
  const unavailable = await browser.newContext();
  await unavailable.addInitScript(() => {
    IDBFactory.prototype.open = function () {
      throw new DOMException("Simulated storage blocked", "SecurityError");
    };
  });
  const blocked = await unavailable.newPage();
  await blocked.goto(base);
  await blocked
    .getByRole("heading", { name: "本地数据暂时无法访问", exact: true })
    .waitFor();
  console.log("PASS IndexedDB 被浏览器阻止时显示可重试状态");
  await unavailable.close();
  const profile = new URL(
    "../test-results/restart-profile",
    import.meta.url,
  ).pathname.replace(/^\/(?:([A-Za-z]:))/, "$1");
  const options = {
    headless: true,
    ...(process.platform === "win32" ? { channel: "msedge" } : {}),
  };
  const first = await chromium.launchPersistentContext(profile, options),
    firstPage = first.pages()[0];
  const title = `跨浏览器重启的记录 ${Date.now()}`;
  await firstPage.goto(base);
  await firstPage.locator("h1").waitFor();
  await firstPage
    .getByRole("button", { name: "记录一个新问题", exact: true })
    .first()
    .click();
  await firstPage.getByRole("dialog").getByLabel("问题标题 *").fill(title);
  await firstPage
    .getByRole("dialog")
    .getByRole("button", { name: "创建档案", exact: true })
    .click();
  await firstPage.getByRole("heading", { name: title, exact: true }).waitFor();
  const savedURL = firstPage.url();
  await first.close();
  const second = await chromium.launchPersistentContext(profile, options),
    secondPage = second.pages()[0];
  await secondPage.goto(savedURL);
  await secondPage.getByRole("heading", { name: title, exact: true }).waitFor();
  console.log("PASS 完全关闭并重新启动浏览器后 IndexedDB 档案仍存在");
  await second.close();
} finally {
  await browser.close();
  server.kill();
}
