import {
  domain,
  hostOf,
  makeRule,
  pattern,
  upsert,
  winner,
  type Rule,
  type Settings,
} from "./rules";
import { read, save } from "./settings";

const el = (id: string) => document.getElementById(id)!;
const input = (id: string) => el(id) as HTMLInputElement;
const popup = document.body.classList.contains("popup");
let state: Settings,
  host = "",
  editing = "";
function notice(text = "") {
  el("notice").textContent = text;
  el("notice").hidden = !text;
}
function report(e: unknown) {
  notice(e instanceof Error ? e.message : String(e));
}
function button(
  parent: HTMLElement,
  label: string,
  action: () => unknown,
  detail = "",
) {
  const b = document.createElement("button");
  b.textContent = label;
  if (detail) {
    const small = document.createElement("small");
    small.textContent = detail;
    b.append(small);
  }
  b.onclick = async () => {
    b.disabled = true;
    try {
      await action();
    } catch (e) {
      report(e);
    } finally {
      b.disabled = false;
    }
  };
  parent.append(b);
  return b;
}
function reset() {
  editing = "";
  if (!popup) {
    document.querySelector("form")!.reset();
    el("add").textContent = "Add rule";
    el("cancel").hidden = true;
  }
  el("prompt").hidden = true;
  el("content").hidden = false;
  input("enabled").disabled = false;
}
async function commit(next: Settings) {
  await save(next);
  state = next;
  reset();
  render();
}
function remove(r: Rule) {
  return commit({
    ...state,
    rules: state.rules.filter((x) => pattern(x) !== pattern(r)),
  });
}
function propose(r: Rule, clearOnly = false) {
  notice();
  const key = pattern(r);
  const rules = upsert(
    state.rules.filter((x) => pattern(x) !== editing),
    r,
  );
  if (r.allow) return commit({ ...state, rules });
  el("content").hidden = true;
  el("prompt").hidden = false;
  input("enabled").disabled = true;
  el("detail").textContent =
    "Remove all past visits matching " +
    key +
    " except allowed sites? This cannot be undone." +
    (clearOnly
      ? ""
      : " If you keep them, revisiting an ignored URL still removes its earlier visits.");
  const choices = el("choices");
  choices.replaceChildren();
  const finish = async (clear: boolean) => {
    if (!clearOnly) await commit({ ...state, rules });
    else reset();
    if (clear) {
      notice("Clearing history…");
      const count = await browser.runtime.sendMessage({
        type: "clear",
        pattern: key,
      });
      notice(
        "Removed " + count + " matching URL" + (count === 1 ? "" : "s") + ".",
      );
    } else notice("Rule saved.");
  };
  if (!clearOnly)
    button(choices, "Keep existing history", () => finish(false)).className =
      "primary";
  button(choices, "Clear existing history", () => finish(true));
  button(choices, "Cancel", reset);
}
function render() {
  input("enabled").checked = state.enabled;
  if (popup) {
    const match = winner(host, state.rules);
    el("host").textContent = host || "No website selected";
    el("status").textContent = !host
      ? "Open an HTTP or HTTPS page to add a rule."
      : (!state.enabled
          ? "Removal paused"
          : match && !match.allow
            ? "History ignored"
            : "History recorded") + (match ? " · " + pattern(match) : "");
    const actions = el("actions");
    actions.replaceChildren();
    if (!host) return;
    if (match && !match.allow) {
      if (match.tree)
        button(
          actions,
          "Allow this host",
          () => propose(makeRule(host, false, true)),
          host,
        );
      button(
        actions,
        "Remove ignore rule",
        () => remove(match),
        pattern(match),
      );
    } else {
      button(actions, "Ignore this host", () => propose(makeRule(host)), host);
    }
    const base = domain(host);
    if (!match || match.host !== base || !match.tree || match.allow) {
      let tree: Rule;
      try {
        tree = makeRule(base, true);
      } catch {
        return;
      }
      button(
        actions,
        "Ignore entire domain",
        () => propose(tree),
        pattern(tree) + " · More specific rules still apply",
      );
    }
    return;
  }
  input("indicator").checked = state.indicator;
  const list = el("rules");
  list.replaceChildren();
  if (!state.rules.length) list.textContent = "No site rules yet.";
  for (const r of [...state.rules].sort((a, b) =>
    a.host.localeCompare(b.host),
  )) {
    const row = document.createElement("div");
    row.className = "row";
    const tag = document.createElement("span");
    tag.textContent = r.allow ? "Allow" : "Ignore";
    if (r.allow) tag.className = "allow";
    const name = document.createElement("strong");
    name.textContent = pattern(r);
    row.append(tag, name);
    if (!r.allow) button(row, "Clear history", () => propose(r, true));
    button(row, "Edit", () => {
      editing = pattern(r);
      input("site").value = r.host;
      scope.selectedIndex = Number(r.tree);
      mode.selectedIndex = Number(r.allow);
      el("add").textContent = "Save";
      el("cancel").hidden = false;
      input("site").focus();
    });
    button(row, "Remove", () => remove(r));
    list.append(row);
  }
}
const scope = el("scope") as HTMLSelectElement,
  mode = el("mode") as HTMLSelectElement;
async function init() {
  if (popup) {
    const [tab] = await browser.tabs.query({
      active: true,
      currentWindow: true,
    });
    host = hostOf(tab?.url || "");
    el("manage").onclick = () => browser.runtime.openOptionsPage();
  } else {
    el("cancel").onclick = reset;
    document.querySelector("form")!.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const r = makeRule(
          input("site").value,
          !!scope.selectedIndex,
          !!mode.selectedIndex,
        );
        if (
          pattern(r) !== editing &&
          state.rules.some((x) => pattern(x) === pattern(r))
        )
          throw new Error(
            "That rule already exists. Select Edit to change it.",
          );
        await propose(r);
      } catch (err) {
        report(err);
      }
    };
    input("indicator").onchange = () =>
      commit({ ...state, indicator: input("indicator").checked }).catch(report);
  }
  input("enabled").onchange = () =>
    commit({ ...state, enabled: input("enabled").checked }).catch(report);
  state = await read();
  render();
  browser.storage.local.onChanged.addListener(async () => {
    state = await read();
    reset();
    render();
  });
}
init().catch(report);
