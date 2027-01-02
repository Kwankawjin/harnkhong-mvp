// The two one-time pop-ups: "turn on notifications?" and, on phones and tablets, "add to Home Screen".
// Each is shown once per device. The notification switch stays on /notifications for later.
import { isIos, isStandalone } from "./push.js";

const KEY = "harnkhong-prompts-seen";
/** Leave at least a day between the two, so nobody gets both at once. */
export const PROMPT_GAP_MS = 24 * 60 * 60 * 1000;

/** { push: time, install: time }, or null when this browser cannot remember (then never ask). */
export function seenPrompts(storage) {
  try {
    const seen = JSON.parse(storage.getItem(KEY) || "{}");
    return seen && typeof seen === "object" ? seen : {};
  } catch {
    return null;
  }
}
/** True once it is really saved; only then may the pop-up be shown. */
export function markPromptSeen(storage, name, now = Date.now()) {
  try {
    storage.setItem(KEY, JSON.stringify({ ...seenPrompts(storage), [name]: now }));
    return Boolean(seenPrompts(storage)?.[name]);
  } catch {
    return false;
  }
}

/** Opened inside LINE, Facebook, Instagram or TikTok, which cannot add a site to the Home Screen. */
export const isInAppBrowser = (nav = globalThis.navigator) =>
  /\bLine\/|FBAN|FBAV|Instagram|TikTok|musical_ly|BytedanceWebview/i.test(nav?.userAgent || "");

/** How this device adds the site to its Home Screen; null for computers and when it is already there. */
export function installKind(win = globalThis.window, canPrompt = false) {
  const nav = win?.navigator;
  const ios = isIos(nav), android = /Android/i.test(nav?.userAgent || "");
  if ((!ios && !android) || isStandalone(win)) return null;
  if (isInAppBrowser(nav)) return "in-app";
  return ios ? "ios" : canPrompt ? "button" : "android";
}

/**
 * Which pop-up to show now: "push", "install" or null.
 * support: pushSupport(), "ready" unless blocked or not possible here; install: installKind().
 */
export function nextPrompt({ seen, support, subscribed, install, now = Date.now() }) {
  if (!seen) return null;
  if (support === "ready" && !subscribed && !seen.push) return "push";
  if (install && !seen.install && !(now - (seen.push || 0) < PROMPT_GAP_MS)) return "install";
  return null;
}
