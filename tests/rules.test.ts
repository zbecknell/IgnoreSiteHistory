import { expect, test } from "vitest";
import {
  makeRule,
  hostOf,
  domain,
  ignored,
  defaults,
  upsert,
  pattern,
} from "../src/rules";

test("normalizes paste, port, trailing dot and unicode", () => {
  expect(makeRule("https://BÜCHER.example.:8443/page?q=1").host).toBe(
    "xn--bcher-kva.example",
  );
  expect(hostOf("file:///example.com")).toBe("");
  expect(makeRule("localhost:8000").host).toBe("localhost");
  expect(makeRule("[::1]:3000").host).toBe("[::1]");
});
test("scopes respect DNS boundaries and nested exceptions in either order", () => {
  const rules = [
    makeRule("*.example.com"),
    makeRule("dev.example.com", true, true),
    makeRule("log.dev.example.com"),
    makeRule("example.com", false, true),
  ];
  for (const order of [rules, [...rules].reverse()]) {
    const check = (host: string) =>
      ignored(host, { ...defaults, rules: order });
    expect(
      [
        "example.com",
        "dev.example.com",
        "x.dev.example.com",
        "notexample.com",
        "example.com.net",
        "x.log.dev.example.com",
      ].some(check),
    ).toBe(false);
    expect(
      ["log.dev.example.com", "a.example.com", "a.b.example.com"].every(check),
    ).toBe(true);
  }
  expect(ignored("example.com", { ...defaults, rules: [rules[0]] })).toBe(true);
  expect(ignored("a.example.com", { ...defaults, rules, enabled: false })).toBe(
    false,
  );
});
test("entire domain respects public and private suffixes", () => {
  expect(domain("a.example.co.uk")).toBe("example.co.uk");
  expect(domain("a.user.github.io")).toBe("user.github.io");
  for (const raw of [
    "*.com",
    "*.co.uk",
    "*.github.io",
    "*",
    "file:///x",
    "a@b.com",
    "a..b",
    "*.127.0.0.1",
  ])
    expect(() => makeRule(raw)).toThrow();
});
test("updates only the specified scope", () => {
  const rules = upsert(
    [makeRule("a.com"), makeRule("*.a.com")],
    makeRule("a.com", false, true),
  );
  expect(rules.map(pattern)).toEqual(["*.a.com", "a.com"]);
  expect(rules[1].allow).toBe(true);
});
