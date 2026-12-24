import {
  hostOf,
  ignored,
  matches,
  pattern,
  winner,
  type Settings,
} from "./rules";
import { read } from "./settings";

browser.history.onVisited.addListener(async ({ url }) => {
  if (url && ignored(hostOf(url), await read()))
    await browser.history.deleteUrl({ url });
});

async function update(tab: browser.tabs.Tab, s: Settings) {
  const tabId = tab.id;
  if (tabId === undefined) return;
  const active = s.indicator && ignored(hostOf(tab.url || ""), s);
  try {
    await browser.action.setBadgeText({ tabId, text: active ? "✓" : "" });
    await browser.action.setTitle({
      tabId,
      title: active ? "History ignored" : "Ignore Site History",
    });
  } catch {
    /* Tab closed while updating. */
  }
}
async function refresh() {
  const s = await read();
  for (const tab of await browser.tabs.query({})) void update(tab, s);
}
browser.tabs.onUpdated.addListener(async (_, change, tab) => {
  if (change.url || change.status === "complete")
    await update(tab, await read());
});
browser.storage.local.onChanged.addListener(refresh);
browser.runtime.onStartup.addListener(refresh);
browser.runtime.onInstalled.addListener(refresh);

browser.runtime.onMessage.addListener((msg) => {
  if (msg?.type === "clear") return clearHistory(msg.pattern);
});
async function clearHistory(key: string) {
  const s = await read();
  const rule = s.rules.find((r) => pattern(r) === key && !r.allow);
  if (!rule) throw new Error("Rule no longer exists.");
  const entries = await browser.history.search({
    text: rule.host,
    startTime: 0,
    maxResults: 2147483647,
  });
  let count = 0;
  for (const { url } of entries) {
    if (
      url &&
      matches(hostOf(url), rule) &&
      winner(hostOf(url), s.rules)?.allow === false
    ) {
      await browser.history.deleteUrl({ url });
      count++;
    }
  }
  return count;
}
