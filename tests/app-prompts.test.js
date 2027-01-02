import test from "node:test";
import assert from "node:assert/strict";
import { installKind, markPromptSeen, nextPrompt, seenPrompts, PROMPT_GAP_MS } from "../src/app-prompts.js";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14) Chrome/130";
const win = (userAgent, standalone = false) => ({ navigator: { userAgent, maxTouchPoints: 0 }, matchMedia: () => ({ matches: standalone }) });
const ready = { seen: {}, support: "ready", subscribed: false, install: null };

test("notifications are asked about once", () => {
  assert.equal(nextPrompt(ready), "push");
  assert.equal(nextPrompt({ ...ready, seen: { push: 1 } }), null);
  assert.equal(nextPrompt({ ...ready, subscribed: true }), null);
  assert.equal(nextPrompt({ ...ready, support: "denied" }), null);
});
test("the Home Screen tip comes a day later, once, and alone on iPhone", () => {
  const now = 10 * PROMPT_GAP_MS;
  const android = { ...ready, install: "android", now };
  assert.equal(nextPrompt({ ...android, seen: { push: now - 1000 } }), null);
  assert.equal(nextPrompt({ ...android, seen: { push: now - PROMPT_GAP_MS } }), "install");
  assert.equal(nextPrompt({ ...android, seen: { push: 1, install: 2 } }), null);
  assert.equal(nextPrompt({ ...ready, support: "install", install: "ios", now }), "install");
});
test("the Home Screen tip is for phones that have not added the site", () => {
  assert.equal(installKind(win(IPHONE)), "ios");
  assert.equal(installKind(win(IPHONE, true)), null);
  assert.equal(installKind(win(ANDROID)), "android");
  assert.equal(installKind(win(ANDROID), true), "button");
  assert.equal(installKind(win(IPHONE + " Line/14.0.0")), "in-app");
  assert.equal(installKind(win("Mozilla/5.0 (Windows NT 10.0) Chrome/130"), true), null);
});
test("a browser that cannot remember is never asked", () => {
  const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
  assert.equal(nextPrompt({ ...ready, seen: seenPrompts(broken) }), null);
  assert.equal(markPromptSeen(broken, "push"), false);
  const store = new Map(), storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.equal(markPromptSeen(storage, "push", 5), true);
  assert.equal(markPromptSeen(storage, "install", 6), true);
  assert.deepEqual(seenPrompts(storage), { push: 5, install: 6 });
});
