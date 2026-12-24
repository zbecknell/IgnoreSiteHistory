import webExt from "web-ext";
import { createServer } from "node:http";
import {
  cpSync,
  mkdtempSync,
  writeFileSync,
  appendFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";

const dir = mkdtempSync(join(tmpdir(), "ish-test-"));
cpSync("dist", dir, { recursive: true });
const result = Promise.withResolvers();
const server = createServer((req, res) => {
  console.log(req.url);
  if (req.url.startsWith("/result/"))
    result.resolve(decodeURIComponent(req.url.slice(8)));
  res.setHeader("Content-Type", "text/html");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.end(
    '<script>document.title=document.cookie==="test=yes" && localStorage.test==="yes"?"preserved":"fresh"; document.cookie="test=yes"; localStorage.test="yes"</script>',
  );
}).listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
async function check(base) {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const byId = (id) => document.getElementById(id);
  const visits = (url) =>
    browser.history.getVisits({ url }).then((rows) => rows.length);
  const assert = (ok, msg) => {
    if (!ok) throw Error(msg);
  };
  try {
    await sleep(500);
    const old = base + "/old",
      url = base + "/new",
      unrelated = "https://example.org/?127.0.0.1";
    for (const address of [old, unrelated])
      await browser.history.addUrl({ url: address });
    await sleep(300);
    byId("site").value = base;
    byId("add").click();
    assert(!byId("prompt").hidden, "missing prompt");
    byId("choices").firstElementChild.click();
    await sleep(500);
    assert(await visits(old), "keep failed");
    const tab = await browser.tabs.create({ url, active: false });
    await sleep(1200);
    assert(
      (await browser.tabs.get(tab.id)).title === "fresh",
      "first page load",
    );
    assert(!(await visits(url)), "history remained");
    assert(
      (await browser.action.getBadgeText({ tabId: tab.id })) === "✓",
      "badge",
    );
    await browser.tabs.reload(tab.id);
    await sleep(1000);
    assert(
      (await browser.tabs.get(tab.id)).title === "preserved",
      "storage lost",
    );
    assert(!(await visits(url)), "reload history remained");
    byId("rules").querySelector("button").click();
    byId("choices").firstElementChild.click();
    await sleep(1000);
    assert(!(await visits(old)), "clear failed " + byId("notice").textContent);
    assert(await visits(unrelated), "unrelated history lost");
    byId("enabled").click();
    await sleep(300);
    await browser.tabs.update(tab.id, { url: old });
    await sleep(800);
    assert(await visits(old), "pause failed");
    await fetch(base + "/result/pass");
  } catch (e) {
    await fetch(base + "/result/" + encodeURIComponent(String(e)));
  } finally {
    for (const w of await browser.windows.getAll())
      await browser.windows.remove(w.id);
  }
}
appendFileSync(
  join(dir, "background.js"),
  '\n;browser.tabs.create({url:browser.runtime.getURL("options.html")});',
);
appendFileSync(join(dir, "options.html"), '<script src="check.js"></script>');
writeFileSync(
  join(dir, "check.js"),
  "(" + check + ")(" + JSON.stringify(base) + ")",
);
let runner;
try {
  runner = await webExt.cmd.run({
    sourceDir: dir,
    artifactsDir: dir + "-artifacts",
    firefox: process.argv[2],
    args: ["-headless"],
    noReload: true,
    noInput: true,
    pref: {
      "zen.welcome-screen.seen": true,
      "zen.welcome-screen.seen.v2": true,
    },
    target: ["firefox-desktop"],
  });
  const status = await Promise.race([
    result.promise,
    new Promise((r) => setTimeout(() => r("timeout"), 45000).unref()),
  ]);
  if (status !== "pass") throw Error(status);
} finally {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  await runner?.exit();
  server.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 4 });
}
