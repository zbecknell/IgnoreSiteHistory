import { parse } from "tldts";
export type Rule = { host: string; tree: boolean; allow: boolean };
export type Settings = { enabled: boolean; indicator: boolean; rules: Rule[] };
export const defaults: Settings = { enabled: true, indicator: true, rules: [] };
const suffixOptions = { allowPrivateDomains: true };
export function hostOf(url: string) {
  try {
    const u = new URL(url);
    if (/^https?:$/.test(u.protocol)) return u.hostname.replace(/\.$/, "");
  } catch {}
  return "";
}
export function domain(host: string) {
  return parse(host, suffixOptions).domain || host;
}
export function makeRule(input: string, tree = false, allow = false): Rule {
  let raw = input.trim();
  if (raw.startsWith("*.")) {
    tree = true;
    raw = raw.slice(2);
  }
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) && !/^https?:\/\//i.test(raw))
    throw new Error("Only HTTP and HTTPS sites are supported.");
  if (!/^https?:\/\//i.test(raw)) raw = "https://" + raw;
  const invalid = new Error("Enter a valid hostname or HTTP(S) URL.");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw invalid;
  }
  const host = hostOf(raw);
  if (
    !host ||
    url.username ||
    url.password ||
    host.includes("*") ||
    host.includes("..") ||
    host.startsWith(".") ||
    /\s|\\/.test(raw.split(/[?#]/)[0].split("/").slice(0, 3).join("/"))
  )
    throw invalid;
  const info = parse(host, suffixOptions);
  if (tree && (info.isIp || ((info.isIcann || info.isPrivate) && !info.domain)))
    throw new Error(
      "Choose a site below the public suffix, or use an exact host.",
    );
  return { host, tree, allow };
}
export const pattern = (r: Rule) => (r.tree ? "*." : "") + r.host;
export const matches = (host: string, r: Rule) =>
  host === r.host || (r.tree && host.endsWith("." + r.host));
export function winner(host: string, rules: Rule[]) {
  let best: Rule | undefined;
  for (const r of rules) {
    if (
      matches(host, r) &&
      (!best ||
        r.host.length > best.host.length ||
        (r.host === best.host && !r.tree))
    )
      best = r;
  }
  return best;
}
export function ignored(host: string, s: Settings) {
  return s.enabled && winner(host, s.rules)?.allow === false;
}
export function upsert(rules: Rule[], r: Rule) {
  return [...rules.filter((x) => pattern(x) !== pattern(r)), r];
}
