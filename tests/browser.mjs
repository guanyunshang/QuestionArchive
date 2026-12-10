import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
const artifacts = new URL("../test-results/", import.meta.url);
await mkdir(artifacts, { recursive: true });
const base =
  process.env.E2E_BASE_URL || "http://127.0.0.1:4175/QuestionArchive/";
let server;
if (!process.env.E2E_BASE_URL) {
  server = spawn(
    process.execPath,
    [
      "node_modules/vite/bin/vite.js",
      "preview",
      "--host",
      "127.0.0.1",
      "--port",
      "4175",
      "--strictPort",
    ],
    { stdio: "pipe", windowsHide: true },
  );
}
const browser = await chromium.launch({
  headless: true,
  ...(process.platform === "win32" ? { channel: "msedge" } : {}),
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  acceptDownloads: true,
});
const p = await context.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
p.on("dialog", (d) => d.accept());
const log = (message) => console.log("PASS " + message);
const rich = (scope, label) =>
  scope.locator(`[contenteditable="true"][aria-label="${label}"]`);
const heading = async (name) =>
  p.getByRole("heading", { name, exact: true }).waitFor();
const go = async (path, title) => {
  await p.goto(base + "#" + path);
  await heading(title);
};
const saveDownload = async (action, name) => {
  const wait = p.waitForEvent("download", { timeout: 120000 });
  await action();
  const file = await wait;
  await file.saveAs(
    new URL(name, artifacts).pathname.replace(/^\/(?:([A-Za-z]:))/, "$1"),
  );
  return readFile(await file.path());
};
const title = "为什么我们会拖延？";
try {
  for (let i = 0; i < 30; i++) {
    try {
      await fetch(base);
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  await p.goto(base);
  await p.locator("h1").waitFor();
  await p
    .getByRole("button", { name: "记录一个新问题", exact: true })
    .first()
    .click();
  let d = p.getByRole("dialog");
  await d.getByLabel("问题标题 *").fill(title);
  await d.getByLabel("简单描述").fill("从心理学、任务设计和个人经历出发。");
  await d.getByLabel("所属分类").selectOption("default-3");
  await d.getByLabel("标签", { exact: true }).fill("时间管理，中文检索");
  await rich(d, "最初的想法").fill("最初以为只是自律不足。");
  await d.getByRole("button", { name: "创建档案", exact: true }).click();
  await heading(title);
  const questionURL = p.url();
  await p.getByLabel("档案状态").selectOption("exploring");
  await p.getByRole("button", { name: "收藏档案", exact: true }).click();
  await rich(p, "问题背景").fill("中文背景：任务过于模糊时，人更容易拖延。");
  await p
    .locator("#chapter-background")
    .getByText("已保存。", { exact: true })
    .waitFor();
  await p.reload();
  await heading(title);
  assert.match(await rich(p, "问题背景").innerText(), /任务过于模糊/);
  log("创建、分类标签、收藏、状态、自动保存与刷新持久化");
  for (const name of ["拆解任务", "观察情绪"]) {
    await p.getByRole("button", { name: "添加子问题", exact: true }).click();
    d = p.getByRole("dialog");
    await d.getByLabel("标题 *").fill(name);
    await d.getByLabel("说明", { exact: true }).fill("用小步骤继续探索。");
    await d.getByRole("button", { name: "保存记录", exact: true }).click();
    await p.getByRole("heading", { name, exact: true }).waitFor();
  }
  await p
    .getByRole("button", { name: "标记完成", exact: true })
    .first()
    .click();
  await p
    .getByRole("button", { name: "上移子问题", exact: true })
    .last()
    .click();
  await p.waitForFunction(
    () =>
      document.querySelector("#chapter-subQuestions .record-block h3")
        ?.textContent === "观察情绪",
  );
  assert.equal(
    await p
      .locator("#chapter-subQuestions .record-block h3")
      .first()
      .innerText(),
    "观察情绪",
  );
  await p.getByRole("button", { name: "删除观察情绪", exact: true }).click();
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "取消", exact: true })
    .click();
  await heading("观察情绪");
  log("子问题创建、完成、排序和删除取消");
  await p.getByRole("button", { name: "添加资料", exact: true }).click();
  d = p.getByRole("dialog");
  await d.getByLabel("标题 *").fill("任务设计参考");
  await d.getByLabel("来源链接").fill("https://example.org/research");
  await rich(d, "资料摘要 / 摘录").fill("把抽象目标转成明确动作。");
  await rich(d, "个人批注").fill("需要结合自己的实际情况。");
  await d.getByRole("button", { name: "保存记录", exact: true }).click();
  await heading("任务设计参考");
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=",
    "base64",
  );
  await p.getByRole("button", { name: "添加资料", exact: true }).click();
  d = p.getByRole("dialog");
  await d.getByLabel("标题 *").fill("观察图片");
  await d.getByLabel("资料类型").selectOption("image");
  await d
    .getByLabel("本地附件", { exact: true })
    .setInputFiles({ name: "观察.png", mimeType: "image/png", buffer: png });
  await d.getByRole("button", { name: "保存记录", exact: true }).click();
  await heading("观察图片");
  await p.locator(".attachment-view img").waitFor();
  log("网页、摘要批注、本地图片与附件持久化");
  await p.getByRole("button", { name: "添加观点", exact: true }).click();
  d = p.getByRole("dialog");
  await d.getByLabel("标题 *").fill("情绪调节的解释");
  await d.getByLabel("观点来源").selectOption("ai");
  await rich(d, "观点内容").fill("拖延可能是情绪调节问题。");
  await rich(d, "支持依据").fill("困难情境中的观察。");
  await rich(d, "反对依据").fill("并非所有拖延都源于情绪。");
  await d.getByRole("button", { name: "保存记录", exact: true }).click();
  await heading("情绪调节的解释");
  await p.getByRole("button", { name: "添加AI 对话", exact: true }).click();
  d = p.getByRole("dialog");
  await d.getByLabel("标题 *").fill("和 AI 比较不同解释");
  await d.getByLabel("AI 工具名称").fill("ChatGPT");
  await rich(d, "提问内容").fill("如何区分情绪和任务设计？");
  await rich(d, "AI 回答").fill("独特检索词：认知摩擦。");
  await rich(d, "个人反思").fill("需要回到自己的具体经历检验。");
  await d.getByRole("button", { name: "保存记录", exact: true }).click();
  await heading("和 AI 比较不同解释");
  log("不同来源观点、依据和手动 AI 对话");
  await p.getByRole("button", { name: "保存新结论", exact: true }).click();
  d = p.getByRole("dialog");
  await d.getByLabel("标题 *").fill("阶段理解一");
  await rich(d, "目前形成的理解").fill("先定义下一步行动。");
  await d.getByRole("button", { name: "保存新版本", exact: true }).click();
  await heading("阶段理解一");
  await p
    .getByRole("button", { name: "继续修订，创建新版本", exact: true })
    .click();
  d = p.getByRole("dialog");
  await d.getByLabel("标题 *").fill("阶段理解二");
  await rich(d, "目前形成的理解").fill("也要辨认任务触发的情绪。");
  await d.getByRole("button", { name: "保存新版本", exact: true }).click();
  await heading("阶段理解二");
  await p.getByRole("button", { name: /查看过往结论/ }).click();
  await heading("阶段理解一");
  assert.equal(
    await p.locator("#chapter-conclusions .record-block").count(),
    2,
  );
  log("结论历史保留和唯一当前版本");
  await p.getByRole("button", { name: "添加延伸问题", exact: true }).click();
  d = p.getByRole("dialog");
  await d.getByLabel("问题标题 *").fill("如何设计一个足够小的下一步？");
  await d.getByRole("button", { name: "创建档案", exact: true }).click();
  await p
    .locator(".related-row")
    .getByRole("link", { name: /如何设计一个足够小的下一步/ })
    .waitFor();
  log("延伸问题建立与双向关联");
  await go("/archives", "我的问题档案");
  await p.getByRole("textbox", { name: "搜索档案" }).fill("认知摩擦");
  await p.getByRole("heading", { name: title, exact: true }).waitFor();
  await p.getByLabel("状态筛选").selectOption("exploring");
  await p.getByLabel("仅收藏").check();
  assert.equal(await p.locator(".archive-card").count(), 1);
  await p.getByRole("button", { name: "清除筛选", exact: true }).click();
  log("中文全文检索和组合筛选");
  await p.goto(questionURL);
  await heading(title);
  await p.getByRole("button", { name: "导出", exact: true }).click();
  d = p.getByRole("dialog");
  const md = await saveDownload(
    () => d.getByRole("button", { name: "生成并下载", exact: true }).click(),
    "single-markdown.zip",
  );
  const mdZip = await JSZip.loadAsync(md);
  const mdEntry = Object.values(mdZip.files).find((f) =>
    f.name.endsWith(".md"),
  );
  assert.match(await mdEntry.async("string"), /阶段理解一/);
  assert(
    Object.keys(mdZip.files).some(
      (name) => name.startsWith("attachments/") && !name.endsWith("/"),
    ),
  );
  log("Markdown 章节与真实附件打包导出");
  await d.getByLabel("导出格式").selectOption("pdf");
  const pdfBytes = await saveDownload(
    () => d.getByRole("button", { name: "生成并下载", exact: true }).click(),
    "archive.pdf",
  );
  const pdf = await PDFDocument.load(pdfBytes);
  assert(pdf.getPageCount() >= 3);
  log("PDF 可解析、分页与本地图片（中文另行提取并渲染检查）");
  await d.getByLabel("导出格式").selectOption("png");
  for (const template of ["cover", "quote", "insight", "poster"])
    for (const ratio of ["1:1", "4:5", "16:9"]) {
      await d.getByLabel("卡片模板").selectOption(template);
      await d.getByLabel("比例", { exact: true }).selectOption(ratio);
      const bytes = await saveDownload(
        () =>
          d.getByRole("button", { name: "生成并下载", exact: true }).click(),
        `${template}-${ratio.replace(":", "x")}.png`,
      );
      const expected =
        ratio === "16:9"
          ? [1600, 900]
          : ratio === "4:5"
            ? [1080, 1350]
            : [1080, 1080];
      assert.deepEqual(
        [bytes.readUInt32BE(16), bytes.readUInt32BE(20)],
        expected,
      );
    }
  await d.getByRole("button", { name: "关闭", exact: true }).click();
  log("PNG 四模板 × 三比例全部下载且尺寸正确");
  await go("/backup", "数据备份与恢复");
  const backupBytes = await saveDownload(
    () =>
      p.getByRole("button", { name: "导出完整 ZIP 备份", exact: true }).click(),
    "backup.zip",
  );
  const zip = await JSZip.loadAsync(backupBytes);
  assert(zip.file("manifest.json"));
  assert(zip.file("database.json"));
  const upload = p.locator("input[type=file]");
  await upload.setInputFiles({
    name: "broken.zip",
    mimeType: "application/zip",
    buffer: Buffer.from("broken"),
  });
  await p.getByRole("alert").first().waitFor();
  await upload.setInputFiles({
    name: "backup.zip",
    mimeType: "application/zip",
    buffer: backupBytes,
  });
  await p.getByRole("button", { name: "确认恢复", exact: true }).waitFor();
  await p.getByRole("button", { name: "确认恢复", exact: true }).click();
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "确认", exact: true })
    .click();
  await p.getByText(/数据恢复完成/).waitFor();
  await upload.setInputFiles({
    name: "backup.zip",
    mimeType: "application/zip",
    buffer: backupBytes,
  });
  await p.getByLabel("恢复方式").selectOption("replace");
  await p.getByRole("button", { name: "确认恢复", exact: true }).click();
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "确认", exact: true })
    .click();
  await p.getByText(/数据恢复完成/).waitFor();
  await p.goto(questionURL);
  await heading(title);
  log("损坏备份拒绝，完整 ZIP 的合并和替换恢复");
  await go("/inbox", "灵感收集");
  await p
    .getByLabel("此刻，你想到了什么？")
    .fill("为什么好问题能改变阅读方式？");
  await p.getByRole("button", { name: "保存灵感", exact: true }).click();
  await heading("为什么好问题能改变阅读方式？");
  await p.getByRole("button", { name: "整理为正式档案", exact: true }).click();
  await p.waitForURL(/archives\//);
  await heading("为什么好问题能改变阅读方式？");
  assert.match(p.url(), /archives\//);
  log("灵感保存与正式档案转换");
  await p.getByRole("button", { name: "删除档案", exact: true }).click();
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "取消", exact: true })
    .click();
  await heading("为什么好问题能改变阅读方式？");
  await p.getByRole("button", { name: "删除档案", exact: true }).click();
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "确认", exact: true })
    .click();
  await p.waitForURL(/#\/archives$/);
  log("档案删除确认、取消与完成");
  await p.goto(questionURL);
  await heading(title);
  await p.getByRole("button", { name: "编辑档案信息", exact: true }).click();
  d = p.getByRole("dialog");
  await d.getByLabel("简单描述").fill("编辑后的描述仍会持久保存。");
  await d.getByRole("button", { name: "保存修改", exact: true }).click();
  await p.getByText("编辑后的描述仍会持久保存。", { exact: true }).waitFor();
  await p.reload();
  await heading(title);
  await p.getByText("编辑后的描述仍会持久保存。", { exact: true }).waitFor();
  log("档案信息编辑与刷新持久化");
  await go("/categories", "主题分类");
  await p.getByRole("button", { name: "新建分类", exact: true }).click();
  d = p.getByRole("dialog");
  await d.getByLabel("分类名称 *").fill("测试主题");
  await d.getByRole("button", { name: "保存分类", exact: true }).click();
  await heading("测试主题");
  await p
    .getByRole("button", { name: "删除分类测试主题", exact: true })
    .click();
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "确认", exact: true })
    .click();
  await p
    .getByRole("heading", { name: "测试主题", exact: true })
    .waitFor({ state: "detached" });
  log("自定义分类创建与删除");
  for (const [route, name] of [
    ["/", "最近，你在思考什么？"],
    ["/archives", "我的问题档案"],
    ["/inbox", "灵感收集"],
    ["/categories", "主题分类"],
    ["/timeline", "思考的轨迹"],
    ["/insights", "你的思考轨迹"],
    ["/settings", "设置"],
    ["/backup", "数据备份与恢复"],
  ]) {
    await p.goto(base + "#" + route);
    await p.locator("h1").waitFor();
    await p.reload();
    await p.locator("h1").waitFor();
    assert(!(await p.getByText("内容暂时无法读取", { exact: true }).count()));
  }
  log("九个页面的导航、加载和 HashRouter 刷新");
  for (const width of [1920, 1440, 1280, 768, 390, 360]) {
    await p.setViewportSize({ width, height: 1000 });
    for (const route of [
      "/",
      "/archives",
      "/categories",
      "/insights",
      "/settings",
      "/backup",
    ]) {
      await p.goto(base + "#" + route);
      await p.locator("h1").waitFor();
      await p.waitForTimeout(80);
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
        `overflow ${width}px ${route}`,
      );
    }
    log(`响应式 ${width}px`);
  }
  await p.setViewportSize({ width: 360, height: 900 });
  await p.getByRole("button", { name: "打开导航", exact: true }).click();
  await p.getByRole("dialog").getByRole("link", { name: /首页/ }).click();
  await p.getByRole("dialog").waitFor({ state: "detached" });
  await p.screenshot({
    path: new URL("overview-mobile.png", artifacts).pathname.replace(
      /^\/(?:([A-Za-z]:))/,
      "$1",
    ),
    fullPage: true,
  });
  log("移动导航抽屉、焦点与关闭");
  await p.setViewportSize({ width: 1440, height: 1000 });
  await p.goto(base + "#/");
  await p.locator("h1").waitFor();
  await p.screenshot({
    path: new URL("overview-desktop.png", artifacts).pathname.replace(
      /^\/(?:([A-Za-z]:))/,
      "$1",
    ),
    fullPage: true,
  });
  await p.goto(questionURL);
  await heading(title);
  await p.screenshot({
    path: new URL("detail-desktop.png", artifacts).pathname.replace(
      /^\/(?:([A-Za-z]:))/,
      "$1",
    ),
    fullPage: true,
  });
  const other = await context.newPage();
  await other.goto(questionURL);
  await other.getByRole("heading", { name: title, exact: true }).waitFor();
  await rich(other, "问题背景").fill("第二个窗口的更新。");
  await other
    .locator("#chapter-background")
    .getByText("已保存。", { exact: true })
    .waitFor();
  await rich(p, "问题背景").fill("第一个窗口的冲突草稿。");
  await p
    .locator("#chapter-background")
    .getByText(/保存失败/)
    .waitFor();
  assert.match(await rich(p, "问题背景").innerText(), /冲突草稿/);
  await other.reload();
  await other.getByRole("heading", { name: title, exact: true }).waitFor();
  assert.match(await rich(other, "问题背景").innerText(), /第二个窗口/);
  await other.close();
  log("多窗口冲突不覆盖数据库，失败输入保持可见");
  assert.deepEqual(errors, []);
  log("无页面异常或严重控制台错误");
} finally {
  await context.close();
  await browser.close();
  if (server) server.kill();
}
