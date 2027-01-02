import "./style.css";
import "./theme.css";
import "./mobile.css";
import "./dark.css";
import { parseGroupLink } from "./group-link.js";
import { moneySummary, groupOver } from "./money-summary.js";
import { paymentReminders, recentCycleHistory, cycleChanges, HISTORY_KEEP_DAYS } from "./reminders.js";
// The QR generator is only needed on payment screens, so it loads when first used.
const loadQRCode = () => import("qrcode").then((module) => module.default || module);
import {
  cheapestByStore,
  firstProducts,
  cleanProducts,
  cleanQuery,
  isSubscriptionSearch,
  normalizeDeal,
  parseDealQuery,
  parseStoreLink,
  readChatMessage,
  storeLinks,
} from "./deal-search.js";
import { knowsProduct, matchLevel } from "./search-words.js";
import { applyMeta, pageMeta } from "./seo.js";
import {
  demoAccount,
  editProfile,
  readLocalImage,
  isLocalImage,
  MAX_GROUP_IMAGES,
} from "./prototype.js";
import {
  listings as seedListings,
  sellers,
  demoNames,
  initialState,
} from "./data.js";
import {
  assertCapacity,
  createGroup,
  recommendGroups,
  costBreakdown,
  totalCost,
  shares,
  joinGroup,
  leaveGroup,
  approve,
  changeCosts,
  parseBaht,
  allApproved,
  transferOwner,
  SEAT_MODE,
  UNIT_MODE,
  AUTO_RECEIPT_DAYS,
  receiptState,
  receiptDone,
  everyoneReceived,
  autoReceiptAt,
  autoReceiptDaysLeft,
  saleMode,
  MAX_STOCK,
  seatPriced,
  unitMode,
  unitsOf,
  takenUnits,
  openUnits,
  groupFull,
  unitHolders,
  unitShares,
  unitJoinPrice,
  MAX_UNITS,
  seatPrice,
  ownerPayout,
} from "./domain.js";
import {
  currentCycle,
  startFirstCycle,
  rollCycles,
  confirmCycle,
  recordCyclePayment,
  waitsForNextCycle,
  nextCycleForecast,
  endAfterCycle,
  monthlyEnded,
  inLastRound,
  emptiedInLastRound,
  closeGroup,
  cyclePayers,
  confirmCycleReceipt,
  cycleReleased,
  redeemPromo,
  commissionWaived,
  LAUNCH_PROMO,
  emptySubscription,
  effectivePlan,
  expireSubscription,
  reportSubscriptionPayment,
  verifySubscriptionPayment,
  groupLimit,
  PLUS_PRICE_SATANG,
} from "./billing.js";
import { messages, translate, formatSatang, bahtInput } from "./i18n.js";
import { testMode,
  supabase,
  supabaseConfigured,
  googleAuthAvailable,
  refreshAuthProviders,
  loadAuthenticatedUser,
  saveAuthenticatedAddress,
} from "./supabase.js";
import { createAuthSessionSync } from "./auth-session.js";
import { createPush, isIos } from "./push.js";
import { installKind, markPromptSeen, nextPrompt, seenPrompts } from "./app-prompts.js";
import { createRequestMarketplace } from "./request-marketplace.js";

const BANK_PAYMENT_QR_SRC = "/images/bank-payment-qr.webp";
const BANK_PAYMENT_RECIPIENT = "จิณห์นิภา บรรจบสมัย";

let doodleFooterRoot = null;
let profileBadgeRoot = null;
// React, the footer and the badge arrive in a separate chunk (src/react-ui.js) after first paint.
let React = null;
let createRoot = null;
let DoodleCrewFooter = null;
let LanyardBadge = null;
let GlassFolder = null;
let pastGroupsFolderRoot = null;
let reactUiPromise = null;
let renderGeneration = 0;
function loadReactUi() {
  reactUiPromise ||= import("./react-ui.js").then((ui) => {
    ({ React, createRoot, DoodleCrewFooter, LanyardBadge, GlassFolder } = ui);
    return ui;
  });
  return reactUiPromise;
}
/** Mount once React has loaded, unless the page re-rendered or the element went away meanwhile. */
function whenReactUi(mount, callback) {
  const generation = renderGeneration;
  loadReactUi()
    .then(() => {
      if (generation === renderGeneration && mount.isConnected) callback();
    })
    .catch((error) => console.error("Could not load the interactive footer or badge", error));
}
let adminPageModule = null;
let adminPageModulePromise = null;
import { loadGroupMessages, sendGroupMessage } from "./group-chat.js";
import {
  loadSupabaseGroups,
  loadSupabaseGroupShowcase,
  resolveSupabaseInvite,
  createSupabaseGroup,
  joinSupabaseGroup,
  leaveSupabaseGroup,
  approveSupabaseGroup,
  reportSupabaseGroupPayment,
  updateSupabaseGroupDetails,
  setSupabaseGroupPayDay,
  loadSupabaseAnnouncements,
  autoVerifySlip,
  loadAdminPayments,
  loadSupabaseNoteReads,
  markSupabaseNotesRead,
  transferSupabaseGroup,
  removeSupabaseGroupMember,
  getSupabaseInvite,
  startSupabaseCycle,
  syncSupabaseCycles,
  confirmSupabaseCycle,
  reportSupabaseCyclePayment,
  loadSupabaseSubscription,
  reportSupabaseSubscriptionPayment,
  confirmSupabaseReceipt,
  confirmSupabaseCycleReceipt,
  redeemSupabasePromo,
  loadSupabasePayoutAccount,
  saveSupabasePayoutQr,
  markSupabaseShipped,
  sendSupabaseParcel,
  setSupabaseMeetup,
  answerSupabaseMeetup,
  closeSupabaseGroup,
  hideSupabaseGroup,
  endSupabaseGroupAfterCycle,
  reportSupabaseProblem,
  submitSupabaseAppProblem,
  saveSupabasePayoutAccount,
  openPayoutSlip,
  deleteSupabaseGroup,
} from "./supabase-groups.js";
import {
  createOrder,
  activateOrder,
  migrateOrders,
  lockOrderedGroups,
  orderPermissions,
  reportPayment,
  updatePayment,
  transitionOrder,
  updateShipment,
  openDispute,
  proposeResolution,
  respondToResolution,
  DISPUTE_REASONS,
  sellerIdFor,
} from "./orders.js";
import {
  createSupabaseSecondhandListing,
  updateSupabaseSecondhandListing,
  deleteSupabaseSecondhandListing,
  boostSupabaseSecondhandListing,
} from "./supabase-listings.js";
import {
  loadSecondhandConversations,
  loadSecondhandMessages,
  sendSecondhandMessage,
  startSecondhandConversation,
} from "./secondhand-chat.js";
import { createSupabaseSecondhandOrder } from "./secondhand-orders.js";

const LOCALE_KEY = "harnkhong-locale";
let locale = "th";
try {
  if (localStorage.getItem(LOCALE_KEY) === "en") locale = "en";
} catch {
  /* Keep Thai when storage is unavailable. */
}
const THEME_KEY = "harnkhong-theme";
let theme = "light";
try {
  if (localStorage.getItem(THEME_KEY) === "dark") theme = "dark";
} catch {
  /* Keep the light theme when storage is unavailable. */
}
let mobileMenuOpen = false;
let profileMenuOpen = false;
let listingMenuOpen = false;
let heroHeadlineTimeout = null;
let heroHeadlineIndex = 0;
let heroHeadlineAnimation = null;
let heroHeadlineResizeHandler = null;
let heroHeadlineObserver = null;
function startHeroHeadlineLoop() {
  clearTimeout(heroHeadlineTimeout);
  heroHeadlineObserver?.disconnect();
  heroHeadlineObserver = null;
  heroHeadlineAnimation?.cancel();
  heroHeadlineAnimation = null;
  if (heroHeadlineResizeHandler)
    window.removeEventListener("resize", heroHeadlineResizeHandler);
  const visible = document.querySelector("[data-text-loop]");
  if (!visible) return;
  let phrases = [];
  try {
    phrases = JSON.parse(visible.dataset.textLoop || "[]");
  } catch {
    return;
  }
  if (phrases.length < 2) return;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const accessible = document.querySelector("[data-headline-accessible]");
  const staticText = visible.dataset.staticText || "";
  const current = visible.querySelector(".headline-rotator-current");
  const windowElement = visible.querySelector(".headline-rotator-window");
  const measure = visible.querySelector(".headline-rotator-measure");
  const staticElement = visible.querySelector(".hero-headline-static");
  const cursor = visible.querySelector(".headline-rotator-cursor");
  const heading = visible.closest("h1");
  heroHeadlineResizeHandler = () => {
    if (!heading || !staticElement || !windowElement || !measure) return;
    // Phone: the h1 shrinks to fit its own text, so measuring it fed back into
    // itself on every resize (iOS fires one when the toolbar collapses) until
    // the blue box was clamped to 80px. Measure the hero column instead.
    const mobileColumn =
      window.innerWidth < 960 ? heading.parentElement?.clientWidth || 0 : 0;
    if (window.innerWidth < 960 && !mobileColumn) {
      windowElement.style.maxWidth = "";
      measure.style.maxWidth = "";
      return;
    }
    const headingWidth =
      window.innerWidth >= 960 ? window.innerWidth - 32 : mobileColumn;
    const available = Math.max(
      80,
      headingWidth -
        staticElement.getBoundingClientRect().width -
        (cursor?.offsetWidth || 0) -
        12,
    );
    windowElement.style.maxWidth = `${available}px`;
    measure.style.maxWidth = `${available}px`;
  };
  heroHeadlineResizeHandler();
  window.addEventListener("resize", heroHeadlineResizeHandler, {
    passive: true,
  });
  if (window.innerWidth < 960 && heading) {
    const refit = heroHeadlineResizeHandler;
    if (typeof ResizeObserver !== "undefined") {
      heroHeadlineObserver = new ResizeObserver(() => refit());
      if (heading.parentElement) heroHeadlineObserver.observe(heading.parentElement);
    }
    document.fonts?.ready.then(() => {
      if (visible.isConnected) refit();
    });
  }
  const cycle = async () => {
    heroHeadlineIndex = (heroHeadlineIndex + 1) % phrases.length;
    const phrase = phrases[heroHeadlineIndex];
    if (!current || !windowElement || !measure) return;
    if (reduceMotion) {
      current.textContent = phrase;
      if (accessible) accessible.textContent = `${staticText} ${phrase}`;
      heroHeadlineTimeout = setTimeout(cycle, 3000);
      return;
    }
    if (window.innerWidth < 960) heroHeadlineResizeHandler();
    const previousWidth = windowElement.getBoundingClientRect().width;
    heroHeadlineAnimation = windowElement.animate(
      [
        { width: `${previousWidth}px`, opacity: 1 },
        { width: "0px", opacity: 0 },
      ],
      { duration: 220, easing: "ease-in", fill: "forwards" },
    );
    await heroHeadlineAnimation.finished.catch(() => {});
    if (!visible.isConnected) return;
    heroHeadlineAnimation.cancel();
    current.textContent = phrase;
    const reservedText = measure.textContent;
    measure.textContent = phrase;
    const nextWidth = measure.getBoundingClientRect().width + 4;
    measure.textContent = reservedText;
    windowElement.style.width = "0px";
    windowElement.style.opacity = "0";
    windowElement.getBoundingClientRect();
    heroHeadlineAnimation = windowElement.animate(
      [
        { width: "0px", opacity: 0 },
        { width: `${nextWidth}px`, opacity: 1 },
      ],
      { duration: 580, easing: "cubic-bezier(0.16,1,0.3,1)", fill: "forwards" },
    );
    await heroHeadlineAnimation.finished.catch(() => {});
    if (!visible.isConnected) return;
    heroHeadlineAnimation.cancel();
    windowElement.style.width = "auto";
    windowElement.style.opacity = "1";
    if (accessible) accessible.textContent = `${staticText} ${phrase}`;
    heroHeadlineTimeout = setTimeout(cycle, 2200);
  };
  heroHeadlineTimeout = setTimeout(cycle, 3000);
}

let heroParallaxCleanup = null;
function initHeroPhoneParallax() {
  if (heroParallaxCleanup) {
    heroParallaxCleanup();
    heroParallaxCleanup = null;
  }
  if (typeof document === "undefined") return;
  const showcase = document.querySelector(".hero-phone-showcase");
  if (!showcase) return;
  const frame = showcase.querySelector(".hero-phone-frame");
  if (!frame) return;
  const visual = showcase.closest(".hero-visual") || showcase;
  const cardCalc = showcase.querySelector(".card-calc");
  const cardNotice = showcase.querySelector(".card-notice");
  const cardBadge = showcase.querySelector(".card-badge");

  if (
    typeof matchMedia !== "undefined" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let isHovered = false;
  let rafId = null;

  const baseRx = 6;
  const baseRy = -10;
  const maxTiltX = 14;
  const maxTiltY = 18;

  const update = () => {
    currentX += (targetX - currentX) * 0.12;
    currentY += (targetY - currentY) * 0.12;

    const rx = baseRx - currentY * maxTiltX;
    const ry = baseRy + currentX * maxTiltY;
    const scale = isHovered ? 1.025 : 1;
    const lift = isHovered ? -6 : 0;

    frame.style.transform = `perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(${lift}px) scale(${scale})`;

    const glareAngle = 135 + currentX * 25;
    frame.style.setProperty("--glare-angle", `${glareAngle.toFixed(1)}deg`);

    if (cardCalc) {
      cardCalc.style.setProperty(
        "--parallax-x",
        `${(currentX * 14).toFixed(1)}px`,
      );
      cardCalc.style.setProperty(
        "--parallax-y",
        `${(currentY * 12).toFixed(1)}px`,
      );
    }
    if (cardNotice) {
      cardNotice.style.setProperty(
        "--parallax-x",
        `${(currentX * -16).toFixed(1)}px`,
      );
      cardNotice.style.setProperty(
        "--parallax-y",
        `${(currentY * -14).toFixed(1)}px`,
      );
    }
    if (cardBadge) {
      cardBadge.style.setProperty(
        "--parallax-x",
        `${(currentX * 10).toFixed(1)}px`,
      );
      cardBadge.style.setProperty(
        "--parallax-y",
        `${(currentY * 8).toFixed(1)}px`,
      );
    }

    if (
      isHovered ||
      Math.abs(targetX - currentX) > 0.001 ||
      Math.abs(targetY - currentY) > 0.001
    ) {
      rafId = requestAnimationFrame(update);
    } else {
      rafId = null;
      frame.style.transform = "";
      frame.style.removeProperty("--glare-angle");
      if (cardCalc) {
        cardCalc.style.removeProperty("--parallax-x");
        cardCalc.style.removeProperty("--parallax-y");
      }
      if (cardNotice) {
        cardNotice.style.removeProperty("--parallax-x");
        cardNotice.style.removeProperty("--parallax-y");
      }
      if (cardBadge) {
        cardBadge.style.removeProperty("--parallax-x");
        cardBadge.style.removeProperty("--parallax-y");
      }
    }
  };

  const onMouseMove = (e) => {
    const rect = showcase.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    targetX = Math.max(-1.2, Math.min(1.2, (px - 0.5) * 2));
    targetY = Math.max(-1.2, Math.min(1.2, (py - 0.5) * 2));
    if (!rafId) rafId = requestAnimationFrame(update);
  };

  const onMouseEnter = () => {
    isHovered = true;
    frame.style.transition = "none";
    if (!rafId) rafId = requestAnimationFrame(update);
  };

  const onMouseLeave = () => {
    isHovered = false;
    targetX = 0;
    targetY = 0;
    frame.style.transition =
      "transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.5s ease";
    if (!rafId) rafId = requestAnimationFrame(update);
  };

  visual.addEventListener("mousemove", onMouseMove, { passive: true });
  visual.addEventListener("mouseenter", onMouseEnter, { passive: true });
  visual.addEventListener("mouseleave", onMouseLeave, { passive: true });

  heroParallaxCleanup = () => {
    if (rafId) cancelAnimationFrame(rafId);
    visual.removeEventListener("mousemove", onMouseMove);
    visual.removeEventListener("mouseenter", onMouseEnter);
    visual.removeEventListener("mouseleave", onMouseLeave);
  };
}

const t = (key, values) => translate(locale, key, values);
const errorMessage = (error) =>
  messages[locale][error.code] ??
  error.message ??
  t("เกิดข้อผิดพลาด กรุณาลองใหม่");

const KEY = "harnkhong-demo-v1";
let state;
try {
  state = {
    ...initialState(),
    ...JSON.parse(localStorage.getItem(KEY) || "{}"),
  };
} catch {
  state = initialState();
}
if (supabaseConfigured)
  state = {
    ...state,
    user: null,
    profiles: {},
    groups: [],
    remoteListings: [],
    remoteSellers: [],
    orders: [],
    notifications: [],
    conversations: {},
  };
const save = (next = state) => {
  if (!supabaseConfigured) localStorage.setItem(KEY, JSON.stringify(next));
  state = next;
};
// Test mode: three ready-made people, already signed in, switchable from the banner.
const TEST_USERS = [
  { id: "test-a", name: "ผู้ทดสอบ A", email: "test-a@example.com" },
  { id: "test-b", name: "ผู้ทดสอบ B", email: "test-b@example.com" },
  { id: "test-c", name: "ผู้ทดสอบ C", email: "test-c@example.com" },
].map((user) => ({ ...user, role: "member", address: { name: user.name, phone: "0800000000", line1: "ที่อยู่ทดสอบ", province: "กรุงเทพมหานคร", postcode: "10110" } }));
function switchTestUser(id) {
  const user = TEST_USERS.find((item) => item.id === id) || TEST_USERS[0];
  const profiles = { ...state.profiles };
  for (const item of TEST_USERS) profiles[item.id] = { ...item, ...(state.profiles?.[item.id] || {}), id: item.id };
  save({ ...state, user: profiles[user.id], profiles });
}
if (testMode && (!state.user || !TEST_USERS.some((user) => user.id === state.user.id))) switchTestUser("test-a");
const testBanner = () =>
  testMode
    ? `<div class="test-mode-banner" role="status"><strong>${t("โหมดทดสอบ")}</strong><span>${t("ไม่ต้องล็อกอิน ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น")}</span><label>${t("ใช้งานเป็น")}<select data-test-user>${TEST_USERS.map((user) => `<option value="${user.id}" ${state.user?.id === user.id ? "selected" : ""}>${escape(user.name)}</option>`).join("")}</select></label><button type="button" data-test-reset>${t("ล้างข้อมูลทดสอบ")}</button></div>`
    : "";
const restoredOrders = migrateOrders(state.orders, state.groups, [
  ...seedListings,
  ...state.customListings,
]);
const restoredGroups = lockOrderedGroups(state.groups, restoredOrders).map(
  (g) => {
    if (g.orderId || g.costs?.mode === "per_member_v2" || seatPriced(g.costs)) return g;
    return {
      ...g,
      costs: {
        product: g.costs.product,
        delivery: g.costs.delivery,
        mode: "per_member_v2",
      },
      revision: g.revision + 1,
      approvals: {},
      status: "awaiting_approval",
      history: [
        ...g.history,
        {
          revision: g.revision + 1,
          reason: "ปรับวิธีคิดค่าส่งและค่าธรรมเนียม",
          at: new Date().toISOString(),
        },
      ],
    };
  },
);
if (
  restoredOrders.some((o, i) => o !== state.orders[i]) ||
  restoredGroups.some((g, i) => g !== state.groups[i])
) {
  // Keep the original stored data if upgrading cannot be saved.
  try {
    save({ ...state, orders: restoredOrders, groups: restoredGroups });
  } catch {
    state = { ...state, orders: restoredOrders, groups: restoredGroups };
  }
}
const listings = () =>
  supabaseConfigured
    ? [...state.remoteListings, ...state.customListings]
    : [...seedListings, ...state.customListings];
const listing = (id) => listings().find((x) => x.id === id);
/** Join page link; keeps the invite token so link-only groups still load there. */
const joinHref = (id) => {
  const invite = new URLSearchParams(location.search).get("invite");
  return `/groups/${id}/join${invite ? `?invite=${encodeURIComponent(invite)}` : ""}`;
};
const seller = (id) =>
  (supabaseConfigured ? state.remoteSellers : sellers).find(
    (x) => x.id === id,
  ) || {
    id,
    name: t("ร้านตัวอย่าง"),
    intro: t("ผู้ขายในโหมดเดโม"),
    initials: "DE",
  };
const group = (id) => state.groups.find((x) => x.id === id);
const name = (id) =>
  id === state.user?.id
    ? state.user.name
    : state.profiles?.[id]?.name || demoNames[id] || t("สมาชิกเดโม");
const money = (n) => formatSatang(n, locale);
/** The member's Plus subscription: from Supabase, or the demo copy kept in local state. */
function mySubscription(userId = state.user?.id) {
  if (!userId) return null;
  if (supabaseConfigured) return state.remoteSubscription || null;
  return expireSubscription(state.subscriptions?.[userId] || emptySubscription(userId));
}
/** The launch promo (HARN-WITH-JINN): no 2% commission until this date, or null. */
function myFeeWaiverUntil(userId = state.user?.id) {
  if (!userId) return null;
  const until = supabaseConfigured ? state.remoteSubscription?.feeWaiverUntil : state.promos?.[userId]?.waiverUntil;
  return until && new Date(until) > new Date() ? until : null;
}
/** Where the admin sends this person's payouts as a group owner, or null. */
function myPayoutAccount(userId = state.user?.id) {
  if (!userId) return null;
  return supabaseConfigured ? state.remotePayoutAccount || null : state.payoutAccounts?.[userId] || null;
}
const THAI_BANKS = ["กสิกรไทย", "กรุงเทพ", "กรุงไทย", "ไทยพาณิชย์", "กรุงศรีอยุธยา", "ทหารไทยธนชาต (ttb)", "ออมสิน", "ธ.ก.ส.", "อาคารสงเคราะห์", "ยูโอบี", "ซีไอเอ็มบี ไทย", "เกียรตินาคินภัทร", "แลนด์ แอนด์ เฮ้าส์", "ไอซีบีซี (ไทย)", "ทิสโก้"];
const maskNumber = (value = "") => (value.length > 4 ? `${"•".repeat(Math.max(0, value.length - 4))}${value.slice(-4)}` : value);
function payoutAccountSummary(account) {
  if (!account) return "";
  const qr = payoutQrSrc(account) ? ` · ${t("แนบ QR แล้ว")}` : "";
  return account.method === "promptpay"
    ? `PromptPay ${maskNumber(account.promptpay_id)} · ${escape(account.account_name)}${qr}`
    : `${escape(account.bank_name)} ${maskNumber(account.account_number)} · ${escape(account.account_name)}${qr}`;
}
/** Transfers the admin already made to this owner, each with its slip. */
function payoutsReceivedList(g) {
  const rows = g.payoutsReceived || [];
  if (!rows.length) return "";
  return `<div class="payouts-received"><strong>${t("โอนให้คุณแล้ว")}</strong><ul>${rows.map((row) => `<li><span>${shortDate(row.paid_at)}</span><b>${money(Number(row.net_satang))}</b>${row.slip_path ? `<button type="button" class="link-button" data-action="open-payout-slip" data-path="${escape(row.slip_path)}">${t("ดูสลิป")}</button>` : ""}</li>`).join("")}</ul></div>`;
}
/** Reminder shown to group owners who have money coming but no account to receive it. */
const payoutAccountReminder = () =>
  myPayoutAccount() ? "" : `<p class="warning summary-warning"><span class="warning-icon">${icon("alert-circle", 20)}</span><span>${t("ยังไม่มีบัญชีรับเงิน")} ${a("/profile#payout-account", t("เพิ่มบัญชีรับเงิน"))}</span></p>`;
function payoutAccountCard() {
  const account = myPayoutAccount() || {};
  const method = account.method || "promptpay";
  return `<section class="account-card payout-account-card" id="payout-account" aria-labelledby="payout-account-title"><div class="account-card-heading"><div><h2 id="payout-account-title">${t("บัญชีรับเงิน")}</h2><p>${t("สำหรับเจ้าของกลุ่ม แอดมินจะโอนเงินจากกองกลางเข้าบัญชีนี้หลังหักค่าคอม 2% เห็นได้เฉพาะคุณกับแอดมิน")}</p></div>${account.method ? `<span class="chip">${t("บันทึกแล้ว")}</span>` : ""}</div>
    ${account.method ? `<p class="payout-account-current">${icon("check", 16)} ${payoutAccountSummary(account)}</p>` : ""}
    <form id="payout-account-form" class="payout-account-form" data-method="${method}">
      <fieldset class="visibility-picker"><legend>${t("รับเงินผ่าน")}</legend><label><input type="radio" name="method" value="promptpay" ${method === "promptpay" ? "checked" : ""}/><span>PromptPay</span></label><label><input type="radio" name="method" value="bank" ${method === "bank" ? "checked" : ""}/><span>${t("บัญชีธนาคาร")}</span></label></fieldset>
      <label data-payout-field="promptpay">${t("เบอร์โทรหรือเลขบัตรประชาชนที่ผูก PromptPay")}<input name="promptpayId" inputmode="numeric" autocomplete="off" maxlength="17" value="${escape(account.promptpay_id || "")}" placeholder="08x-xxx-xxxx"/></label>
      <label data-payout-field="bank">${t("ธนาคาร")}<select name="bankName">${THAI_BANKS.map((bank) => `<option value="${escape(bank)}" ${account.bank_name === bank ? "selected" : ""}>${escape(bank)}</option>`).join("")}</select></label>
      <label data-payout-field="bank">${t("เลขบัญชี")}<input name="accountNumber" inputmode="numeric" autocomplete="off" maxlength="20" value="${escape(account.account_number || "")}" placeholder="xxx-x-xxxxx-x"/></label>
      <label>${t("ชื่อบัญชี")}<input name="accountName" maxlength="100" autocomplete="name" value="${escape(account.account_name || state.user?.name || "")}" required/></label>
      ${payoutQrField(account)}
      <button type="submit" class="button primary">${account.method ? t("บันทึกการเปลี่ยนแปลง") : t("บันทึกบัญชีรับเงิน")}</button>
    </form></section>`;
}
const PAYOUT_QR_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PAYOUT_QR_MAX_BYTES = 5 * 1024 * 1024;
/** Where the saved payout QR image can be shown from, or "". */
const payoutQrSrc = (account) => (supabaseConfigured ? account?.qr_url : account?.qr_data) || "";
/** The QR image I picked but have not saved yet; kept here because a re-render empties the file input. */
let payoutQrDraft = null;
const myPayoutQrDraft = () => (payoutQrDraft?.userId === state.user?.id ? payoutQrDraft : null);
function clearPayoutQrDraft() {
  if (payoutQrDraft) URL.revokeObjectURL(payoutQrDraft.url);
  payoutQrDraft = null;
}
/** Optional QR image (PromptPay or bank app QR) the admin can scan when paying the owner. */
function payoutQrField(account, error = "") {
  const saved = payoutQrSrc(account), draft = myPayoutQrDraft(), src = draft?.url || saved;
  const attached = src
    ? `<div class="payout-qr-attached ${draft ? "is-draft" : ""}" role="status"><img class="payout-qr-preview" src="${escape(src)}" alt="${t("QR รับเงินของคุณ")}"/><div><strong>${icon("check", 18)} ${t("แนบรูปสำเร็จแล้ว")}</strong><small>${draft ? t("กดปุ่มบันทึกด้านล่างเพื่อใช้ QR นี้") : t("บันทึกแล้ว แอดมินใช้ QR นี้โอนเงินให้คุณ")}</small></div></div>`
    : "";
  return `<div class="payout-qr-field" data-payout-qr-field><span class="payout-qr-label">${t("QR รับเงิน (ไม่บังคับ)")}</span><small>${t("แนบรูป QR PromptPay หรือ QR จากแอปธนาคาร เพื่อให้แอดมินสแกนโอนได้ทันที")}</small>
    ${attached}
    ${error ? `<p class="payout-qr-error" role="alert">${error}</p>` : ""}
    <label class="checkout-slip-file">${icon("copy", 16)}<span>${src ? t("เปลี่ยนรูป QR") : t("แนบรูป QR (JPG, PNG, WebP ไม่เกิน 5 MB)")}</span><input type="file" name="qr" accept="${PAYOUT_QR_TYPES.join(",")}" data-payout-qr-input/></label>
    ${saved && !draft ? `<label class="payout-qr-remove"><input type="checkbox" name="removeQr"/> ${t("ลบ QR นี้")}</label>` : ""}</div>`;
}
const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
/** "plus" while a paid month is running, otherwise "free". */
function subscriptionFor(userId = state.user?.id) {
  const sub = mySubscription(userId);
  if (!sub) return "free";
  return supabaseConfigured ? sub.plan || "free" : effectivePlan(sub);
}
const escape = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icon = (id, size = 22) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const icons = `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden"><symbol id="i-eye" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></symbol><symbol id="i-home" viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-7h6v7"/></symbol><symbol id="i-search" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="7"/><path d="m16 16 5 5"/></symbol><symbol id="i-users" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></symbol><symbol id="i-edit" viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></symbol><symbol id="i-trash" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></symbol><symbol id="i-info" viewBox="0 0 24 24"><circle cx="12" cy="10" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></symbol><symbol id="i-alert-circle" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></symbol><symbol id="i-chat" viewBox="0 0 24 24"><path d="M4 4h16v13H8l-4 3z"/><path d="M8 9h8M8 13h5"/></symbol><symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></symbol><symbol id="i-bell" viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9ZM10 21h4"/></symbol><symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></symbol><symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></symbol><symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 4v16M4 12h16"/></symbol><symbol id="i-back" viewBox="0 0 24 24"><path d="m14 5-7 7 7 7"/></symbol><symbol id="i-lock" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></symbol><symbol id="i-link" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"/></symbol><symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></symbol><symbol id="i-sparkles" viewBox="0 0 24 24"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3z"/></symbol><symbol id="i-calc" viewBox="0 0 24 24"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="16" y1="14" x2="16" y2="18"/><path d="M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M12 18h.01M8 18h.01"/></symbol><symbol id="i-trending" viewBox="0 0 24 24"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></symbol><symbol id="i-fire" viewBox="0 0 24 24"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></symbol><symbol id="i-truck" viewBox="0 0 24 24"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-5l-3-4h-5v10Z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></symbol><symbol id="i-package" viewBox="0 0 24 24"><path d="m16.5 9.4-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></symbol><symbol id="i-copy" viewBox="0 0 24 24"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></symbol><symbol id="i-map-pin" viewBox="0 0 24 24"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></symbol><symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></symbol><symbol id="i-wallet" viewBox="0 0 24 24"><path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/><path d="M3 7h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2h7"/><circle cx="16" cy="12" r="0.6" fill="currentColor"/></symbol><symbol id="i-tag" viewBox="0 0 24 24"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.2"/></symbol><symbol id="i-percent" viewBox="0 0 24 24"><path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></symbol><symbol id="i-bank" viewBox="0 0 24 24"><path d="M3 21h18M4 10h16M12 3l9 5H3l9-5Z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/></symbol><symbol id="i-cart" viewBox="0 0 24 24"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 1.9-1.5L21 8H6"/></symbol><symbol id="i-chevron" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></symbol></svg>`;
const a = (href, label, cls = "") =>
  `<a href="${href}" data-link class="${cls}">${label}</a>`;
/** An invite link typed into a search box opens that group. Returns false for ordinary searches. */
function openPastedGroupLink(text) {
  const path = parseGroupLink(text);
  if (!path) return false;
  // A group that is not loaded yet (link-only) needs the same full load as opening the link itself.
  if (group(path.match(/^\/groups\/([^?]+)/)[1])) go(path);
  else location.assign(path);
  return true;
}
function go(path) {
  requestMarketplace.onNavigate(path.split("?")[0]);
  profileMenuOpen = false;
  listingMenuOpen = false;
  // Leaving or entering the create form starts it blank.
  if (
    (location.pathname === "/groups/create") !==
    (path.split("?")[0] === "/groups/create")
  ) {
    groupImages = [];
    selectedCreateCategories = [];
  }
  if (!/^\/seller\/products\/[^/]+\/edit$/.test(path)) listingImages = [];
  history.pushState({}, "", path);
  render();
  window.scrollTo(0, 0);
}
let authModalActive = false;
let passwordRecoveryPending = false;
let mockupCurrentStep = 1;
let tempSignupData = {};
let groupImages = [];
let selectedCreateCategories = [];
let createGroupStep = 1;
let selectedHomeGroupCategory = "ทั้งหมด";
let listingImages = [];
let listingMap = null;
let secondhandDetailMap = null;
let listingMapMarker = null;
let leafletLoaderPromise = null;
let listingMapReady = false;
let listingMapRequestId = 0;
let lastOsmRequestAt = 0;
const SAMUT_PRAKAN_MARKET_ALIASES = [
  {
    match: /ทิพย์เกสร|ทิพเกสร/i,
    queries: ["Tipgaysorn Plaza", "Tipgaysorn Market"],
  },
];
let imagesLoading = false;
let profileAvatar = "";
let avatarLoading = false;
let groupsLoading = supabaseConfigured;
let groupsError = null;
const groupMessageCache = new Map();
const groupMessageLoadState = new Map();
const groupMessageErrors = new Map();
let groupChatPollTimer = null;
let groupChatPollId = null;
const secondhandChatMessages = new Map();
let secondhandConversationRows = [];
let secondhandChatPollTimer = null;
let secondhandChatPollId = null;
let secondhandConversationListLoadingFor = null;
let secondhandConversationListLoadedFor = null;
let secondhandPendingTimer = null;
const secondhandChatCacheKey = (conversationId) =>
  `${state.user?.id || "guest"}:${conversationId}`;
let syncSupabaseSession = async () => {};
let authSessionSync = null;
let activeSupabaseSession = null;

function isAuthRequired(href) {
  if (!href) return false;
  const path = href.split("?")[0];
  if (
    [
      "/my-groups",
      "/my-orders",
      "/chat",
      "/profile",
      "/notifications",
      "/groups/create",
      "/seller/dashboard",
      "/seller/products/new",
    ].includes(path)
  ) {
    return true;
  }
  if (/^\/chat\/[^/]+$/.test(path)) return true;
  if (/^\/checkout\/secondhand\/[^/]+$/.test(path)) return true;
  if (/^\/groups\/[^/]+\/join$/.test(path)) return true;
  if (/^\/orders\/[^/]+$/.test(path)) return true;
  if (/^\/seller\/products\/[^/]+\/edit$/.test(path)) return true;
  return false;
}

function openAuthModal(step = 1) {
  mockupCurrentStep = step;
  authModalActive = true;
  render();
}

function closeAuthModal() {
  authModalActive = false;
  tempSignupData = {};
  if (isAuthRequired(location.pathname)) {
    go("/");
  } else {
    render();
  }
}

function clearFieldError(inputEl) {
  if (!inputEl) return;
  inputEl.classList.remove("input-error");
  inputEl.removeAttribute("aria-invalid");
  inputEl.removeAttribute("aria-describedby");
  const wrapper = inputEl.closest(".auth-input");
  if (wrapper) wrapper.classList.remove("has-error");
  const label = inputEl.closest("label");
  if (label) {
    label.querySelectorAll(".auth-field-error").forEach((el) => el.remove());
  }
}

function clearFormErrors(form) {
  if (!form) return;
  form
    .querySelectorAll(".input-error")
    .forEach((input) => clearFieldError(input));
  form.querySelectorAll(".auth-field-error").forEach((el) => el.remove());
}

function setFieldError(inputEl, message) {
  if (!inputEl) return;
  clearFieldError(inputEl);
  inputEl.classList.add("input-error");
  inputEl.setAttribute("aria-invalid", "true");
  const errId = inputEl.id
    ? inputEl.id + "-error"
    : "err-" + Math.random().toString(36).slice(2, 7);
  inputEl.setAttribute("aria-describedby", errId);
  const wrapper = inputEl.closest(".auth-input");
  if (wrapper) wrapper.classList.add("has-error");
  const errSpan = document.createElement("span");
  errSpan.className = "auth-field-error";
  errSpan.id = errId;
  errSpan.setAttribute("role", "alert");
  errSpan.innerHTML = `<span class="field-error-icon" aria-hidden="true">⚠️</span><span>${escape(message)}</span>`;
  if (wrapper && wrapper.parentNode) {
    wrapper.insertAdjacentElement("afterend", errSpan);
  } else if (inputEl.parentNode) {
    inputEl.insertAdjacentElement("afterend", errSpan);
  }
}

function setMockupStep(step, triggerElement = null) {
  if (step === 3 && !tempSignupData.email) step = 2;
  mockupCurrentStep = step;
  const root = triggerElement?.closest(".auth-switch");
  (root ? [root] : document.querySelectorAll(".auth-switch")).forEach(
    (panel) => {
      clearFormErrors(panel);
      panel.classList.toggle("is-signup", step !== 1);
      panel.querySelectorAll(".mockup-screen").forEach((screen, index) => {
        screen.hidden = index + 1 !== step;
        screen.classList.toggle("active", index + 1 === step);
      });
      panel.querySelector(".mockup-screen.active h2")?.focus();
    },
  );
}
function fillMockupDemo() {
  const values = {
    "mockup-login-email": "somchai.demo@example.com",
    "mockup-login-pw": "Password123!",
    "mockup-signup-name": "สมชาย ใจดี",
    "mockup-signup-email": "somchai.demo@example.com",
    "mockup-signup-pw": "Password123!",
    "mockup-signup-confirm-pw": "Password123!",
    "mockup-id-card": "",
    "mockup-house-no": "128/45",
    "mockup-village-no": "3",
    "mockup-province": "กรุงเทพมหานคร",
    "mockup-district": "ปทุมวัน",
    "mockup-subdistrict": "ลุมพินี",
    "mockup-alley": "ซอยร่วมฤดี",
    "mockup-road": "เพลินจิต",
    "mockup-postal-code": "10330",
    "mockup-phone": "089-123-4567",
  };
  Object.entries(values).forEach(([id, value]) => {
    const el = document.getElementById(id);
    if (el) el.value = value;
  });

  alertMessage(t("กรอกข้อมูลตัวอย่างใน Mockup เรียบร้อยแล้ว"));
}
function finishAuth(user) {
  if (supabaseConfigured) state = { ...state, user };
  else
    save({ ...state, user, profiles: { ...state.profiles, [user.id]: user } });
  tempSignupData = {};
  authModalActive = false;
  mockupCurrentStep = 1;
  const back = sessionStorage.getItem("harn-return") || "/";
  sessionStorage.removeItem("harn-return");
  go(["/login", "/register"].includes(back.split("?")[0]) ? "/" : back);
  alertMessage(
    t("เข้าสู่ระบบสำเร็จ! ยินดีต้อนรับ {name}", { name: user.name }),
  );
}
function renderPhoneMockup(initialStep = 1, isModal = true) {
  if (!isModal && authModalActive) return "";
  mockupCurrentStep = initialStep;
  const step = initialStep === 3 && !tempSignupData.email ? 2 : initialStep;
  const input = (id, label, type = "text", extra = "") =>
    `<label>${label}<span class="auth-input"><input id="${id}" type="${type}" required ${extra}/>${type === "password" ? `<button type="button" data-action="toggle-mockup-pw" data-target="${id}" aria-label="${t("แสดงหรือซ่อนรหัสผ่าน")}">${icon("eye", 17)}</button>` : ""}</span></label>`;
  const google = supabaseConfigured
    ? `${googleAuthAvailable ? `<button type="button" class="button google-button full" data-action="supabase-google"><b aria-hidden="true">G</b> ${t("เข้าด้วย Google ใน 1 คลิก (แนะนำ)")}</button>` : `<button type="button" class="button google-button full" disabled><b aria-hidden="true">G</b> ${t("ยังไม่ได้เปิดใช้ Google OAuth")}</button>`}<div class="auth-divider"><span>${t("หรือใช้อีเมล")}</span></div>`
    : `<button type="button" class="button google-button full" data-action="mockup-social" data-provider="Google"><b aria-hidden="true">G</b> ${t("เข้าด้วย Google ใน 1 คลิก (เดโม)")}</button><div class="auth-divider"><span>${t("หรือใช้อีเมล")}</span></div>`;
  const addressFields = [
    ["house-no", "บ้านเลขที่", true],
    ["village-no", "หมู่", false],
    ["province", "จังหวัด", true],
    ["district", "อำเภอ", true],
    ["subdistrict", "ตำบล", true],
    ["alley", "ซอย", false],
    ["road", "ถนน", false],
    ["postal-code", "รหัสไปรษณีย์", true],
    ["phone", "เบอร์มือถือ", true],
  ];
  return `<div class="auth-switch ${step !== 1 ? "is-signup" : ""}">
    ${isModal ? `<button class="dialog-close" type="button" data-action="close-auth" aria-label="${t("ปิดหน้าต่าง")}">✕</button>` : ""}
    <aside class="auth-welcome"><span class="auth-wordmark">Harn<span>Khong</span></span><div><h2>${t("หารของด้วยกัน")}</h2><p>${t("หารแอปและสินค้าแบบพักเงินตัวกลาง ไม่ต้องเสี่ยงโดนเท")}</p><span class="auth-welcome-line"></span><p>${t(supabaseConfigured ? "ยืนยันตัวตนด้วย Supabase Auth" : "บัญชีทดลอง · ไม่มีการยืนยันตัวตนจริง")}</p></div><span>${t("เข้าตี้ได้ทันทีไม่ต้องกรอกที่อยู่")}</span></aside>
    <div class="auth-forms">
      <section class="mockup-screen ${step === 1 ? "active" : ""}" ${step !== 1 ? "hidden" : ""}>
        <h2 tabindex="-1">${t("ยินดีต้อนรับกลับ")}</h2><p>${t(supabaseConfigured ? "เข้าสู่ระบบเพื่อไปต่อกับกลุ่มของคุณ" : "เข้าสู่ระบบเดโมเพื่อไปต่อกับกลุ่มของคุณ")}</p>${google}
        <form id="mockup-login-form" class="auth-form" novalidate>
          ${input("mockup-login-email", t("อีเมล"), "email", 'autocomplete="email" maxlength="254"')}
          ${input("mockup-login-pw", t("รหัสผ่าน"), "password", 'autocomplete="current-password"')}
          <button class="button primary full" type="submit">${t("เข้าสู่ระบบ")}</button>
        </form>${supabaseConfigured ? `<button type="button" class="auth-forgot-password" data-action="request-password-reset">${t("ลืมรหัสผ่าน? ตั้งรหัสผ่านทางอีเมล")}</button>` : ""}<p class="auth-switch-prompt">${t("ยังไม่มีบัญชี?")} <button type="button" data-action="mockup-step" data-step="2">${t("สมัครสมาชิก")}</button></p>
      </section>
      <section class="mockup-screen ${step === 2 ? "active" : ""}" ${step !== 2 ? "hidden" : ""}>
        <h2 tabindex="-1">${t("สร้างบัญชีของคุณ")}</h2><p>${t(supabaseConfigured ? "เข้าด้วย Google ได้ทันที หรือสมัครด้วยอีเมล" : "สมัครเสร็จแล้วเข้าตี้ได้ทันที ไม่ต้องกรอกที่อยู่")}</p>${google}
        <form id="mockup-signup-form" class="auth-form" novalidate>
          ${input("mockup-signup-name", t("ชื่อ"), "text", 'autocomplete="name" maxlength="70"')}
          ${input("mockup-signup-email", t("อีเมล"), "email", 'autocomplete="email" maxlength="254"')}
          ${input("mockup-signup-pw", t("รหัสผ่าน"), "password", 'autocomplete="new-password" minlength="4"')}
          ${input("mockup-signup-confirm-pw", t("ยืนยันรหัสผ่าน"), "password", 'autocomplete="new-password"')}
          <button class="button primary full" type="submit">${t("สมัครสมาชิกและเริ่มใช้งาน")} ${icon("arrow", 18)}</button>
        </form><p class="auth-switch-prompt">${t("มีบัญชีอยู่แล้ว?")} <button type="button" data-action="mockup-step" data-step="1">${t("เข้าสู่ระบบ")}</button></p>
      </section>
      <section class="mockup-screen ${step === 3 ? "active" : ""}" ${step !== 3 ? "hidden" : ""}>
        <small>${t("ไม่บังคับสำหรับกลุ่มหารแอป")}</small><h2 tabindex="-1">${t("กรอกที่อยู่")}</h2><p>${t(supabaseConfigured ? "ที่อยู่ส่วนนี้เห็นได้เฉพาะคุณ ใช้เมื่อสั่งสินค้าที่มีจัดส่งเท่านั้น" : "ใช้ข้อมูลตัวอย่างเท่านั้น ข้อมูลบันทึกในเบราว์เซอร์นี้")}</p>
        <form id="mockup-address-form" class="auth-form" novalidate><div class="form-grid">${addressFields.map(([id, label, required]) => `<label>${t(label)}<input id="mockup-${id}" ${required ? "required" : ""} ${id === "phone" ? 'type="tel" maxlength="12" pattern="[0-9 -]{9,12}" autocomplete="tel"' : id === "postal-code" ? 'inputmode="numeric" pattern="[0-9]{5}" maxlength="5" autocomplete="postal-code"' : 'maxlength="100"'}/></label>`).join("")}</div>${supabaseConfigured ? "" : `<label>${t("เลขบัตรประชาชน (ไม่บังคับ ใช้ข้อมูลจำลองเท่านั้น)")}<input id="mockup-id-card" maxlength="17" inputmode="numeric" autocomplete="off"/></label>`}<button class="button primary full" type="submit">${t("ยืนยันข้อมูล")}</button><button class="button subtle full" type="button" data-action="mockup-step" data-step="2">${t("กลับไปแก้ข้อมูลบัญชี")}</button></form>

      </section>
      <section class="mockup-screen ${step === 4 ? "active" : ""}" ${step !== 4 ? "hidden" : ""}>
        <h2 tabindex="-1">${t("ตั้งรหัสผ่านใหม่")}</h2><p>${t("ตั้งรหัสผ่านเพื่อเข้าใช้ด้วยอีเมลได้ โดยบัญชี Google เดิมยังใช้ได้")}</p>
        <form id="mockup-reset-password-form" class="auth-form" novalidate>
          ${input("mockup-reset-password", t("รหัสผ่านใหม่"), "password", 'autocomplete="new-password" minlength="8"')}
          ${input("mockup-reset-password-confirm", t("ยืนยันรหัสผ่านใหม่"), "password", 'autocomplete="new-password" minlength="8"')}
          <button class="button primary full" type="submit">${t("บันทึกรหัสผ่านใหม่")}</button>
        </form><p class="auth-switch-prompt"><button type="button" data-action="mockup-step" data-step="1">${t("กลับไปเข้าสู่ระบบ")}</button></p>
      </section>
      <footer class="auth-demo-note"><span>${t(supabaseConfigured ? "รหัสผ่านจัดการโดย Supabase Auth" : "เดโมเท่านั้น ไม่เก็บรหัสผ่าน ไม่เชื่อม Google หรือฐานข้อมูล")}</span>${supabaseConfigured ? "" : `<button type="button" data-action="mockup-autofill">${t("ข้อมูลตัวอย่าง")}</button>`}</footer>
    </div>
  </div>`;
}

function requireAuth(path) {
  if (!state.user) {
    sessionStorage.setItem("harn-return", path);
    return false;
  }
  return true;
}

function authRequiredView(
  title = t("เข้าสู่ระบบเพื่อดำเนินการต่อ"),
  desc = t("หน้านี้ต้องการการเข้าสู่ระบบเพื่อใช้งาน"),
) {
  return `
    <div class="auth-required-container">
      <div class="auth-required-header">
        <span class="auth-lock-badge">${icon("lock", 24)}</span>
        <h1>${escape(title)}</h1>
        <p>${escape(desc)}</p>
      </div>
      <div class="auth-page-wrapper" style="padding-top:0;">
        ${renderPhoneMockup(1, false)}
      </div>
      <div class="auth-return-center">
        <a href="/" data-link class="auth-return-link">← ${t("กลับสู่หน้าหลัก HarnKhong")}</a>
      </div>
    </div>
  `;
}
function notice(
  title,
  body,
  href = "/notifications",
  recipient = state.user?.id,
) {
  if (!recipient) return;
  state.notifications.unshift({
    id: crypto.randomUUID(),
    recipient,
    title,
    body,
    href,
    read: false,
    at: new Date().toISOString(),
  });
  save();
}
function updateGroup(next) {
  const previous = state.groups.find((g) => g.id === next.id);
  const changes = cycleChanges(previous, next);
  // Demo keeps cycle history the way the database trigger does: 3 days, then gone.
  if (changes.length || next.cycleHistory?.length)
    next = { ...next, cycleHistory: recentCycleHistory([...(next.cycleHistory || []), ...changes]) };
  state.groups = state.groups.map((g) => (g.id === next.id ? next : g));
  save();
}
const orderFor = (id) => state.orders.find((o) => o.groupId === id);
function updateOrder(next) {
  const orders = state.orders.some((o) => o.id === next.id)
    ? state.orders.map((o) => (o.id === next.id ? next : o))
    : [...state.orders, next];
  const last = next.history.at(-1),
    recipients = [
      ...new Set([
        ...next.members,
        ...(next.sellerId === "s1"
          ? ["demo-seller"]
          : next.sellerId === "s2"
            ? ["demo-seller-s2"]
            : []),
      ]),
    ];
  const notifications = recipients.map((recipient) => ({
    id: crypto.randomUUID(),
    recipient,
    title: t("orderEvent_" + last.type),
    body: orderStatus(next.status) + " · " + t("จำลองเท่านั้น"),
    href: `/orders/${next.groupId}`,
    read: false,
    at: last.at,
  }));
  save({
    ...state,
    orders,
    groups: lockOrderedGroups(state.groups, orders),
    notifications: [...notifications, ...state.notifications],
  });
}
function orderChanged(next, feedback) {
  updateOrder(next);
  render();
  alertMessage(feedback);
}
const dateTime = (at) =>
  at
    ? new Date(at).toLocaleString(locale === "en" ? "en-GB" : "th-TH")
    : t("ไม่ทราบเวลาเดิม");
const actorName = (id) =>
  id === state.user?.id
    ? state.user.name
    : state.profiles?.[id]?.name ||
      demoNames[id] ||
      (id === "demo-seller"
        ? seller("s1").name
        : id === "demo-seller-s2"
          ? seller("s2").name
          : id || t("ระบบนำเข้าข้อมูลเดิม"));
const orderStatus = (status) => t("orderStatus_" + status);
const paymentStatus = (status) => t("paymentStatus_" + status);
/**
 * Web notifications: a toast that drops in at the top of the screen.
 * type: "success" (default), "error", "info" or "warning". Errors stay longer and use role="alert".
 * The stack lives in a manual popover so it shows above open dialogs too.
 */
const TOAST_ICONS = { success: "check", error: "alert-circle", warning: "alert-circle", info: "info" };
function toastStack() {
  let stack = document.querySelector("#toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.id = "toast-stack";
    stack.className = "toast-stack";
    if ("popover" in HTMLElement.prototype) stack.setAttribute("popover", "manual");
    document.body.append(stack);
  }
  // Re-open on top so it sits above any dialog opened after it.
  if (stack.showPopover) {
    try { if (stack.matches(":popover-open")) stack.hidePopover(); stack.showPopover(); } catch { /* not supported */ }
  }
  return stack;
}
function dismissToast(toast) {
  if (!toast || toast.dataset.leaving) return;
  toast.dataset.leaving = "1";
  toast.classList.add("is-leaving");
  setTimeout(() => {
    toast.remove();
    const stack = document.querySelector("#toast-stack");
    if (stack && !stack.children.length) {
      try { stack.hidePopover?.(); } catch { /* not supported */ }
    }
  }, 220);
}
function alertMessage(msg, type = "success") {
  const text = String(msg ?? "").trim();
  if (!text) return;
  const kind = TOAST_ICONS[type] ? type : "success";
  const stack = toastStack();
  // The same message again just restarts its timer instead of stacking a copy.
  const existing = [...stack.children].find((node) => node.dataset.message === text && !node.dataset.leaving);
  if (existing) existing.remove();
  const toast = document.createElement("div");
  toast.className = `app-toast is-${kind}`;
  toast.dataset.message = text;
  toast.setAttribute("role", kind === "error" || kind === "warning" ? "alert" : "status");
  const duration = kind === "error" || kind === "warning" ? 6000 : 3800;
  toast.style.setProperty("--toast-duration", `${duration}ms`);
  toast.innerHTML = `<span class="app-toast-icon">${icon(TOAST_ICONS[kind], 18)}</span><p class="app-toast-text">${escape(text)}</p><button type="button" class="app-toast-close" aria-label="${t("ปิดการแจ้งเตือน")}">✕</button><span class="app-toast-bar" aria-hidden="true"></span>`;
  toast.querySelector(".app-toast-close").addEventListener("click", () => dismissToast(toast));
  stack.prepend(toast);
  // Keep at most 4 toasts. dismissToast removes a toast only after its exit animation, so drop the
  // extras right away; looping until the count drops would never end and freeze the page.
  [...stack.children].filter((node) => !node.dataset.leaving).slice(4).forEach((node) => node.remove());
  let timer = setTimeout(() => dismissToast(toast), duration);
  toast.addEventListener("mouseenter", () => clearTimeout(timer));
  toast.addEventListener("mouseleave", () => { clearTimeout(timer); timer = setTimeout(() => dismissToast(toast), 1800); });
}
const alertError = (msg) => alertMessage(msg, "error");
const alertWarning = (msg) => alertMessage(msg, "warning");
const title = (heading, sub = "") =>
  `<div class="page-heading"><h1>${heading}</h1>${sub ? `<p>${sub}</p>` : ""}</div>`;
const art = (item) =>
  `<div class="product-art ${escape(item.art)}">${item.mark ? `<span>${escape(item.mark)}</span>` : ""}<small>${escape(t(item.category))}</small></div>`;
function gallery(images = [], editable = false) {
  images = images.filter(isLocalImage);
  if (!images.length) return "";
  return `<div class="group-gallery ${editable ? "editable" : ""}" aria-label="${t("รูปกลุ่ม")}"><div class="gallery-main"><img src="${images[0]}" alt="${t("รูปกลุ่ม")} 1"/><span class="gallery-counter">1 / ${images.length}</span></div><div class="gallery-thumbnails">${images.map((image, index) => `<div><button type="button" data-action="gallery-select" data-index="${index}" ${editable ? 'data-editable="true"' : ""} aria-label="${t("ดูรูปที่ {number}", { number: index + 1 })}" aria-pressed="${index === 0}"><img src="${image}" alt=""/></button>${editable ? `<button class="image-remove" type="button" data-action="image-remove" data-index="${index}" aria-label="${t("ลบรูปที่ {number}", { number: index + 1 })}">✕</button>` : ""}</div>`).join("")}</div>${editable ? `<small>${t("รูปแรกเป็นภาพปก แตะรูปย่อเพื่อเลือกภาพปก")}</small>` : ""}</div>`;
}
function profileDialog() {
  const user = state.user;
  return `<dialog id="profile-dialog" class="profile-dialog" aria-labelledby="profile-dialog-title"><form id="profile-form" class="auth-form"><header><div><h2 id="profile-dialog-title">${t("แก้ไขโปรไฟล์")}</h2><p>${t(supabaseConfigured ? "แก้ไขชื่อและข้อมูลแนะนำตัว" : "ปรับข้อมูลที่แสดงในบัญชีเดโมของคุณ")}</p></div><button type="button" class="dialog-close" data-action="close-dialog" aria-label="${t("ปิดหน้าต่าง")}">✕</button></header><div class="profile-cover"></div><div class="profile-avatar-editor"><span class="avatar large" id="profile-avatar-preview">${profileAvatarMarkup(user)}</span><label class="button outline">${t("เปลี่ยนรูป")}<input id="profile-avatar" type="file" accept="image/jpeg,image/png,image/webp"/></label><button class="button subtle" type="button" data-action="avatar-remove">${t("ลบรูป")}</button></div><p id="avatar-status" role="status"></p><p class="field-help">${t(supabaseConfigured ? "JPG, PNG, WebP ไม่เกิน 5 MB · บันทึกกับโปรไฟล์" : "JPG, PNG, WebP ไม่เกิน 5 MB · บันทึกเฉพาะในเครื่อง")}</p><label>${t("ชื่อ")}<input name="name" value="${escape(user.name)}" maxlength="70" required autocomplete="name"/></label><label>${t("อีเมล")}<input name="email" type="email" value="${escape(user.email || "")}" maxlength="254" autocomplete="email" ${supabaseConfigured ? "readonly" : ""}/></label>${supabaseConfigured ? `<small class="field-help">อีเมลนี้มาจากบัญชี Google ที่เข้าสู่ระบบ หากต้องการใช้อีเมลอื่น ให้ออกจากระบบแล้วเข้าสู่ระบบด้วยบัญชี Google นั้น</small>` : ""}<label>${t("เกี่ยวกับฉัน")}<textarea name="bio" maxlength="160" rows="3">${escape(user.bio || "")}</textarea></label><small id="bio-counter">${(user.bio || "").length} / 160</small><footer class="dialog-footer"><button type="button" class="button outline" data-action="close-dialog">${t("ยกเลิก")}</button><button type="submit" class="button primary">${t("บันทึกการเปลี่ยนแปลง")}</button></footer></form></dialog>`;
}
function profileAvatarSrc(value) {
  if (isLocalImage(value)) return value;
  if (typeof value !== "string" || !value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (supabaseConfigured && value.includes("/"))
    return supabase.storage.from("avatars").getPublicUrl(value).data.publicUrl;
  return "";
}
function profileAvatarMarkup(user) {
  const src = profileAvatarSrc(user?.avatar);
  return src
    ? `<img src="${escape(src)}" alt=""/>`
    : escape(user?.name?.slice(0, 1) || "?");
}
const demoReference = () =>
  `REF-${new Date()
    .toISOString()
    .replace(/[-:TZ.]/g, "")
    .slice(0, 14)}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
const demoAcceptUrl = (
  reference,
  amount,
  { expires, group, revision, secondhandListing, orderNumber } = {},
) => {
  const url = new URL("/demo-accept", location.origin);
  url.searchParams.set("ref", reference);
  url.searchParams.set("amount", String(amount));
  if (expires) url.searchParams.set("expires", String(expires));
  if (group) url.searchParams.set("group", group);
  if (revision !== undefined)
    url.searchParams.set("revision", String(revision));
  if (secondhandListing) {
    url.searchParams.set("secondhand", secondhandListing);
    url.searchParams.set("order", orderNumber || "");
  }
  return url;
};
function startDemoCountdown(container, expiresAt) {
  const display = container?.querySelector(".demo-countdown");
  if (!display || !Number.isFinite(expiresAt)) return;
  let timer = null;
  const tick = () => {
    if (!display.isConnected) {
      if (timer) clearInterval(timer);
      return;
    }
    const remaining = Math.max(0, expiresAt - Date.now()),
      seconds = Math.floor(remaining / 1000);
    display.textContent = `${String(Math.floor(seconds / 3600)).padStart(2, "0")} : ${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")} : ${String(seconds % 60).padStart(2, "0")}`;
    if (!remaining) {
      container
        .querySelector('[data-action="accept-demo-amount"]')
        ?.setAttribute("disabled", "");
      const notice = container.querySelector(".demo-expired-message");
      if (notice) notice.hidden = false;
      if (timer) clearInterval(timer);
    }
  };
  tick();
  timer = setInterval(tick, 1000);
  container.addEventListener("close", () => clearInterval(timer), {
    once: true,
  });
}
async function refreshSecondhandCheckoutQr(form) {
  const qr = form?.querySelector("#secondhand-checkout-qr");
  if (!qr) return;
  const quantity = Math.max(
    1,
    Number(form.querySelector('[name="quantity"]')?.value) || 1,
  );
  const delivery = form.querySelector('[name="delivery"]')?.value;
  const shippingFee =
    delivery === "จัดส่ง" ? Number(form.dataset.shippingFee) || 0 : 0;
  const amount = Number(form.dataset.price) * quantity + shippingFee;
  qr.dataset.amount = String(amount);
  try {
    qr.src = await (await loadQRCode()).toDataURL(
      demoAcceptUrl(qr.dataset.reference, amount, {
        expires: Number(qr.dataset.expires),
        secondhandListing: form.dataset.id,
        orderNumber: form.dataset.orderNumber,
      }).href,
      {
        errorCorrectionLevel: "M",
        margin: 2,
        width: 420,
        color: { dark: "#092847", light: "#ffffff" },
      },
    );
  } catch {
    /* Keep checkout usable if QR generation is temporarily unavailable. */
  }
}
function initializeSecondhandCheckout() {
  const form = document.querySelector("#secondhand-checkout-form");
  if (!form) return;
  const product = listing(form.dataset.id);
  const shippingFee = Number(product?.deliveryFee) || 0;
  form.dataset.shippingFee = String(shippingFee);
  const deliverySelect = form.querySelector('[name="delivery"]');
  for (const option of deliverySelect?.options || []) {
    option.textContent =
      option.value === "จัดส่ง"
        ? t("จัดส่ง · ค่าส่ง {amount}", { amount: money(shippingFee) })
        : t("รับสินค้าเอง · ไม่มีค่าส่ง");
  }
  const amountBox = form.querySelector(".checkout-amount");
  if (amountBox && !form.querySelector(".checkout-shipping-breakdown")) {
    amountBox.insertAdjacentHTML(
      "beforebegin",
      `<div class="checkout-shipping-breakdown"><span>${t("ค่าสินค้า")}</span><b data-checkout-subtotal></b><span>${t("ค่าจัดส่ง")}</span><b data-checkout-shipping></b></div>`,
    );
  }
  updateSecondhandCheckoutSummary(form);
  void refreshSecondhandCheckoutQr(form);
  startDemoCountdown(form, Number(form.dataset.expires));
}
function updateSecondhandCheckoutSummary(form) {
  if (!form) return;
  const quantity = Math.max(
    1,
    Number(form.querySelector('[name="quantity"]')?.value) || 1,
  );
  const subtotal = Number(form.dataset.price) * quantity;
  const shippingFee =
    form.querySelector('[name="delivery"]')?.value === "จัดส่ง"
      ? Number(form.dataset.shippingFee) || 0
      : 0;
  const total = subtotal + shippingFee;
  const subtotalEl = form.querySelector("[data-checkout-subtotal]");
  const shippingEl = form.querySelector("[data-checkout-shipping]");
  if (subtotalEl) subtotalEl.textContent = money(subtotal);
  if (shippingEl) shippingEl.textContent = money(shippingFee);
  const totalEl = form.querySelector("#secondhand-checkout-total");
  if (totalEl) totalEl.textContent = money(total);
  const qr = form.querySelector("#secondhand-checkout-qr");
  if (qr) qr.dataset.amount = String(total);
}
function paymentDialog(order, reference) {
  const amount = order.payments[state.user.id].amountSatang;
  const expires = Date.now() + 5 * 60 * 60 * 1000;
  return `<dialog id="payment-dialog" class="payment-dialog share-approval-dialog" aria-labelledby="payment-title"><div class="payment-head"><span class="chip">${t("จำลองเท่านั้น")}</span><button type="button" class="dialog-close" data-action="close-dialog" aria-label="${t("ปิดหน้าต่าง")}">✕</button></div><h2 id="payment-title">${t("สแกน QR เพื่อยืนยันยอด")}</h2><p>${t("สแกนด้วยโทรศัพท์เพื่อตรวจสอบและยอมรับยอด")}</p><div class="demo-qr"><img id="payment-qr" data-reference="${escape(reference)}" data-amount="${amount}" data-expires="${expires}" alt="${t("QR สำหรับยอมรับยอดจำลอง")}"/></div><div class="approval-amount-panel"><small>${t("ยอดชำระจำลอง")}</small><strong class="payment-amount">${money(amount)}</strong></div><div class="demo-expiry-box"><span>${t("กรุณายอมรับภายใน")}<b>5 ${t("ชั่วโมง")}</b></span><strong class="demo-countdown">05 : 00 : 00</strong></div><small class="demo-expired-message" hidden>${t("หมดเวลายอมรับ กรุณาสร้าง QR ใหม่")}</small><div class="demo-reference-row"><span>${t("รหัสอ้างอิง")}</span><b>${escape(reference)}</b></div><div class="demo-pending-status"><span>${t("สถานะการยืนยัน")}</span><b>${t("รอยืนยัน")}</b></div><div class="demo-only-note">${t("การยืนยันนี้เป็นการยอมรับจำนวนเงินจำลองเท่านั้น ไม่มีการชำระหรือเก็บเงินจริง")}</div></dialog>`;
}
/** Small slip picker for the checkout dialog: the slip goes to the admin payment queue. */
function checkoutSlipField() {
  const localNow = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  return `<div class="checkout-slip"><label class="checkout-slip-file">${icon("copy", 16)}<span data-payment-slip-status>${supabaseConfigured ? t("แนบสลิป (JPG, PNG, WebP ไม่เกิน 8 MB)") : t("แนบสลิป (ไม่บังคับในโหมดเดโม)")}</span><input type="file" accept="image/jpeg,image/png,image/webp" data-payment-slip-input/></label><label class="checkout-slip-time"><small>${t("เวลาที่โอน")}</small><input type="datetime-local" data-payment-transfer-time value="${localNow}"/></label></div>`;
}
/** Upload a slip for the current group revision and file it for admin review. */
async function reportGroupSlip(id, revision, rawFile, transferredAt) {
  const file = await compressSlipImage(rawFile);
  const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" })[file.type] || "jpg";
  const slipPath = `${state.user.id}/${id}/${revision}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage.from("group-payment-slips").upload(slipPath, file, {
    cacheControl: "3600", upsert: false, contentType: file.type,
  });
  if (uploadError) throw uploadError;
  try {
    await reportSupabaseGroupPayment(id, revision, slipPath, transferredAt.toISOString());
  } catch (error) {
    await supabase.storage.from("group-payment-slips").remove([slipPath]);
    throw error;
  }
}
async function compressSlipImage(file, maxWidth = 1200, quality = 0.72) {
  if (!file || typeof document === "undefined" || typeof createImageBitmap === "undefined")
    return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (!blob || blob.size >= file.size) return file;
    const baseName = String(file.name || "slip").replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("readFailed"));
    reader.readAsDataURL(file);
  });
}
async function verifySlipViaServer(file, expectedAmountSatang) {
  if (!file || !Number.isFinite(expectedAmountSatang) || expectedAmountSatang <= 0) {
    return { verified: false, fallback: true };
  }
  let res;
  try {
    const imageBase64 = await fileToBase64(file);
    res = await fetch("/api/verify-slip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageBase64,
        mimeType: file.type || "image/jpeg",
        filename: file.name || "slip.jpg",
        expectedAmountSatang,
      }),
    });
  } catch {
    return { verified: false, fallback: true };
  }
  if (!res.ok && res.status !== 400) return { verified: false, fallback: true };
  const data = await res.json().catch(() => null);
  if (!data || data.configured === false || data.transient) {
    return { verified: false, fallback: true, message: data?.message || "" };
  }
  if (!data.verified) {
    throw new Error(t("สลิปไม่ผ่านการตรวจสอบ: {reason}", { reason: data.message || t("กรุณาตรวจสอบยอดและบัญชีปลายทาง") }));
  }
  return data;
}
/** After the slip is stored the server checks it; the browser only shows what was decided. */
function showSlipResult({ status, reason }) {
  if (status === "verified") alertMessage(t("สลิปผ่านแล้ว"));
  else if (status === "rejected") alertError(`${t("สลิปไม่ผ่าน กรุณาแนบใหม่")}: ${t(reason)}`);
  else alertMessage(t("ส่งสลิปแล้ว แอดมินจะตรวจสอบยอดเงินจริง"));
}
function slipFromPanel(panel, { required }) {
  const file = panel?.querySelector("[data-payment-slip-input]")?.files?.[0] || null,
    transferTime = panel?.querySelector("[data-payment-transfer-time]")?.value,
    transferredAt = new Date(transferTime || "");
  if (!file && !required) return null;
  if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024)
    throw new Error(t("กรุณาแนบสลิป JPG, PNG หรือ WebP ขนาดไม่เกิน 8 MB"));
  if (!transferTime || Number.isNaN(transferredAt.valueOf()) || transferredAt > new Date(Date.now() + 10 * 60 * 1000))
    throw new Error(t("กรุณาระบุวันและเวลาที่โอนให้ถูกต้อง"));
  return { file, transferredAt };
}
/** Checkout dialog for a share; with `cycle` it is this month's payment of a monthly group. */
function shareApprovalDialog(amount, g, p, cycle = null) {
  const addr = state.user?.address || {};
  const addressParts = [
    [t("บ้านเลขที่"), addr.houseNo],
    [t("หมู่"), addr.villageNo],
    [t("ซอย"), addr.alley],
    [t("ถนน"), addr.road],
    [t("ตำบล"), addr.subdistrict],
    [t("อำเภอ"), addr.district],
    [t("จังหวัด"), addr.province],
    [t("รหัสไปรษณีย์"), addr.postalCode],
  ].filter(([, value]) => String(value || "").trim());
  const isDigitalProduct =
    p?.productDetails?.type === "digital" ||
    g.billing === "monthly" ||
    (g.category || p?.category) === "แอปพลิเคชันและเว็บไซต์" ||
    (g.category || p?.category) === "สินค้าดิจิทัล";
  const coverImage = isDigitalProduct
    ? p?.images?.[0] || p?.image
    : p?.images?.[0] || p?.image || g?.images?.[0];
  const itemImage = coverImage
    ? `<img src="${escape(coverImage)}" alt="${escape(p?.title || g.name)}"/>`
    : `<div class="checkout-product-art ${isDigitalProduct ? "is-digital" : ""}">${art({ ...p, category: g.category || p?.category })}</div>`;
  const addressOrProtectionPanel = isDigitalProduct
    ? `<section class="checkout-panel"><h3>${icon("shield", 20)} ${t("กติกาพักเงิน & คุ้มครองผู้ร่วมตี้")}</h3><ul class="checkout-protection-list"><li>${t("1. เงินโอนเข้ากองกลางตัวกลาง ไม่ได้โอนตรงให้หัวตี้ทันที")}</li><li>${t("2. หัวตี้จะได้รับเงินเมื่อคุณยืนยันรับสิทธิ์ (หรือครบ {days} วันโดยไม่มีข้อพิพาท)", { days: AUTO_RECEIPT_DAYS })}</li><li>${t("3. หากเข้าใช้งานไม่ได้หรือมีปัญหา กดแจ้งข้อพิพาทในหน้ากลุ่มได้ทันที")}</li></ul></section>`
    : `<section class="checkout-panel"><h3>${icon("map-pin", 20)} ${t("ที่อยู่ในการจัดส่ง")}</h3><div class="checkout-address"><div class="checkout-address-contact"><strong>${escape(state.user?.name || "—")}</strong><span>${escape(addr.phone || "—")}</span></div>${addressParts.length ? `<div class="checkout-address-details">${addressParts.map(([label, value]) => `<span><small>${escape(label)}</small><b>${escape(value)}</b></span>`).join("")}</div>` : `<p>${t("ยังไม่ได้ระบุที่อยู่")}</p>`}</div></section>`;
  return `<dialog id="share-approval-dialog" class="payment-dialog share-approval-dialog" aria-labelledby="share-approval-title"><div class="checkout-page-head"><div><h2 id="share-approval-title">${cycle ? t("ชำระค่าเดือนนี้ (หารของ)") : t("สั่งซื้อ (หารของ)")}</h2></div><button type="button" class="dialog-close" data-action="close-dialog" aria-label="${t("ปิดหน้าต่าง")}">✕</button></div><div class="checkout-steps"><span class="active">1 · ${t("เข้าตี้")}</span><i></i><span class="active">2 · ${t("โอน PromptPay")}</span><i></i><span>3 · ${t("รับสิทธิ์ & คุ้มครอง")}</span></div><div class="checkout-layout"><div class="checkout-info-column">${addressOrProtectionPanel}<section class="checkout-panel"><h3>${icon("package", 20)} ${t("รายละเอียดสินค้า")}</h3><div class="checkout-product">${itemImage}<div><strong>${escape(p?.title || g.name)}</strong><span>${t("กลุ่มหาร")}: ${escape(g.name)}</span><span>${cycle ? t("รอบที่ {number}: {start} ถึง {end}", { number: cycle.number, start: shortDate(cycle.start), end: shortDate(cycle.end) }) : escape(p?.description || t("สินค้าในกลุ่มหารของ"))}</span></div><b>${money(amount)}</b></div></section><section class="checkout-panel checkout-note"><h3>${icon("edit", 20)} ${t("หมายเหตุถึงผู้จัดกลุ่ม")}</h3><textarea maxlength="200" placeholder="${t("เช่น อีเมลรับคำเชิญ / รายละเอียดเพิ่มเติม...")}" aria-label="${t("หมายเหตุถึงผู้จัดกลุ่ม")}"></textarea><small>0 / 200</small></section></div><section class="checkout-panel checkout-pay-panel"><h3>${icon("package", 22)} ${t("ชำระเงิน")}</h3><p>${t("สแกน QR เพื่อชำระเงิน")}</p><div class="checkout-qr-row bank-transfer-qr-row share-approval-bank-qr"><div class="bank-payment-qr-frame"><img src="${BANK_PAYMENT_QR_SRC}" alt="${t("QR สำหรับโอนเงินเข้าบัญชี")}"/></div><div class="checkout-bank"><strong>${t("QR บัญชีรับเงิน")}</strong><span>${t("ชื่อบัญชีรับโอน")}</span><b>${BANK_PAYMENT_RECIPIENT}</b><small>${t("ยอดส่วนของคุณ")}: ${money(amount)}</small></div></div><div class="checkout-amount"><span>${t("ยอดชำระ")} (${t("ส่วนของคุณ")})</span><strong>${money(amount)}</strong></div><p class="checkout-payment-report-note">${t("หลังโอนเงินจริงแล้ว แนบสลิป (ระบบย่อขนาดให้อัตโนมัติ) แล้วกดปุ่มด้านล่าง")}</p>${checkoutSlipField()}<button class="button primary full" type="button" data-action="${cycle ? "confirm-cycle-amount" : "confirm-share-amount"}" data-slip-submit data-id="${escape(g.id)}" ${cycle ? `data-cycle="${Number(cycle.number)}"` : `data-revision="${Number(g.revision)}"`} ${supabaseConfigured ? "disabled" : ""}>${t("โอนแล้ว แจ้งแอดมินตรวจยอด")}</button></section></div></dialog>`;
}
function demoApprovalPage(success = false) {
  const params = new URLSearchParams(location.search),
    reference = (params.get("ref") || "").slice(0, 80),
    amount = Number(params.get("amount"));
  if (!reference || !Number.isSafeInteger(amount) || amount < 0)
    return `<section class="demo-approval-page"><div class="demo-approval-card"><h1>${t("QR ไม่ถูกต้อง")}</h1>${a("/explore", t("กลับหน้าหลัก"), "button primary full")}</div></section>`;
  const expires = Number(params.get("expires")),
    groupId = params.get("group") || "",
    revision = Number(params.get("revision"));
  const expired =
    Number.isFinite(expires) && expires > 0 && Date.now() >= expires;
  const linkedGroup = group(groupId),
    needsLogin = !!(supabaseConfigured && groupId && !state.user),
    wrongMember = !!(
      supabaseConfigured &&
      groupId &&
      state.user &&
      !linkedGroup?.members.includes(state.user.id)
    );
  let acceptedRecord = null;
  try {
    acceptedRecord = JSON.parse(
      localStorage.getItem(`harnkhong-demo-acceptance:${reference}`) || "null",
    );
  } catch {
    /* Treat unavailable storage as not yet accepted. */
  }
  success = success && !expired && acceptedRecord?.amount === amount;
  if (success && params.get("secondhand"))
    return secondhandPurchaseSuccessPage(
      params.get("secondhand"),
      params.get("order") || reference,
      amount,
      acceptedRecord.acceptedAt,
    );
  if (params.get("secondhand"))
    return secondhandPaymentApprovalPage(
      reference,
      amount,
      expires,
      params.get("secondhand"),
      params.get("order") || reference,
      expired,
    );
  const acceptedAt = Number(acceptedRecord?.acceptedAt);
  const acceptedDate =
    success && Number.isFinite(acceptedAt)
      ? new Date(acceptedAt).toLocaleString(locale === "en" ? "en-GB" : "th-TH")
      : "—";
  const accessNotice = needsLogin
    ? t("เข้าสู่ระบบด้วยบัญชีสมาชิกของกลุ่มเพื่อยืนยันยอด")
    : wrongMember
      ? t("บัญชีนี้ไม่ได้เป็นสมาชิกกลุ่ม จึงยืนยันยอดนี้ไม่ได้")
      : "";
  const accessAction = needsLogin
    ? a("/login", t("เข้าสู่ระบบ"), "button primary full demo-login-link")
    : "";
  return `<section class="demo-approval-page ${success ? "is-success" : ""}" ${!success && expires ? `data-demo-expiry="${expires}"` : ""}><article class="demo-approval-card"><span class="chip">${t("ยืนยันยอด")}</span>${success ? `<div class="approval-success-icon" aria-hidden="true">✓</div><h1>${t("ยืนยันยอดสำเร็จ!")}</h1><p>${t("บันทึกการยืนยันยอดเรียบร้อยแล้ว")}</p>` : `<h1>${expired ? t("QR หมดอายุแล้ว") : t("ตรวจสอบยอดก่อนยอมรับ")}</h1><p>${expired ? t("QR นี้หมดเวลายอมรับแล้ว กรุณาขอ QR ใหม่") : t("โปรดตรวจสอบจำนวนเงินก่อนกดยอมรับ")}</p>`}<div class="approval-amount-panel"><small>${t("ยอดที่ยืนยัน")}</small><strong class="payment-amount">${money(amount)}</strong></div>${success ? `<div class="demo-success-details"><div><span>${t("รหัสอ้างอิง")}</span><b>${escape(reference)}</b></div><div><span>${t("วันที่และเวลา")}</span><b>${escape(acceptedDate)}</b></div><div><span>${t("ช่องทาง")}</span><b>${t("QR ตัวกลาง")}</b></div><div><span>${t("สถานะ")}</span><b class="demo-success-status">● ${t("สำเร็จ")}</b></div></div>` : `<div class="demo-phone-expiry"><span>${t("เวลาที่เหลือ")}</span><strong class="demo-countdown">05 : 00 : 00</strong></div><small class="demo-expired-message" ${expired ? "" : "hidden"}>${t("หมดเวลายอมรับ กรุณาสร้าง QR ใหม่")}</small><small>${t("รหัสอ้างอิง")}: ${escape(reference)}</small><div class="demo-pending-status"><span>${t("สถานะการยืนยัน")}</span><b>${t("รอยืนยัน")}</b></div>`}<p class="demo-approval-notice">${t("QR นี้ใช้บันทึกการยืนยันยอดส่วนแบ่ง ไม่ใช่การแจ้งโอนเงิน")}</p>${accessNotice ? `<p class="demo-access-notice">${accessNotice}</p>${accessAction}` : success ? a("/", `${icon("home", 18)} ${t("กลับหน้าหลัก")}`, "button outline full") : expired || wrongMember ? "" : `<button type="button" class="button primary full" data-action="accept-demo-amount" data-ref="${escape(reference)}" data-amount="${amount}" data-expires="${expires}" data-group="${escape(groupId)}" data-revision="${revision}">${t("ยอมรับยอดนี้")}</button>`}</article></section>`;
}
function leaveGroupDialog(g, currentShare) {
  return `<dialog id="leave-group-dialog" class="leave-group-dialog" aria-labelledby="leave-group-title">
    <div class="leave-modal-inner">
      <div class="leave-modal-head">
        <div class="leave-modal-badge" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
        </div>
        <button type="button" class="dialog-close" data-action="close-dialog" aria-label="${t("ปิดหน้าต่าง")}">✕</button>
      </div>

      <h2 id="leave-group-title" class="leave-modal-title">${t("ยืนยันออกจากกลุ่ม")}</h2>
      <p class="leave-modal-subtitle">${t("คุณแน่ใจหรือไม่ว่าต้องการออกจากกลุ่มนี้?")}</p>

      <div class="leave-group-preview">
        <div class="leave-group-meta">
          <small>${t("กลุ่ม")}</small>
          <strong title="${escape(g.name)}">${escape(g.name)}</strong>
        </div>
        <div class="leave-group-share-box">
          <small>${t("ยอดส่วนแบ่งของคุณ")}</small>
          <strong>${money(currentShare)}</strong>
        </div>
      </div>

      <div class="leave-impact-box">
        <div class="leave-impact-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
            <line x1="12" y1="9" x2="12" y2="13"/>
            <line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          <span>${t("สิ่งที่ควรรู้ก่อนออกจากกลุ่ม")}</span>
        </div>
        <ul class="leave-impact-list">
          <li>${t("สมาชิกที่เหลือจะต้องยืนยันยอดใหม่ เนื่องจากยอดหารจะถูกคำนวณใหม่")}</li>
          <li>${t("คำยืนยันยอดรอบล่าสุดของคุณจะถูกยกเลิกทันที")}</li>
          <li>${t("หากออกจากกลุ่มแล้ว ต้องการกลับเข้ากลุ่มใหม่ จะต้องรอให้มีที่ว่าง")}</li>
        </ul>
      </div>

      <div class="leave-modal-actions">
        <button type="button" class="button outline" data-action="close-dialog">${t("ยกเลิก")}</button>
        <button type="button" class="button danger" data-action="confirm-leave" data-id="${g.id}">${t("ออกจากกลุ่ม")}</button>
      </div>
    </div>
  </dialog>`;
}
function deleteGroupDialog(g) {
  const memberCount = g.members?.length || 1;
  return `<dialog id="delete-group-dialog" class="leave-group-dialog" aria-labelledby="delete-group-title">
    <div class="leave-modal-inner">
      <div class="leave-modal-head">
        <div class="leave-modal-badge" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            <line x1="10" y1="11" x2="10" y2="17"/>
            <line x1="14" y1="11" x2="14" y2="17"/>
          </svg>
        </div>
        <button type="button" class="dialog-close" data-action="close-dialog" aria-label="${t("ปิดหน้าต่าง")}">✕</button>
      </div>

      <h2 id="delete-group-title" class="leave-modal-title">${t("ยืนยันลบห้อง")}</h2>
      <p class="leave-modal-subtitle">${t("คุณแน่ใจหรือไม่ว่าต้องการลบห้องนี้? ข้อมูลห้องจะถูกลบออกจากระบบอย่างถาวร")}</p>

      <div class="leave-group-preview">
        <div class="leave-group-meta">
          <small>${t("ห้องที่จะลบ")}</small>
          <strong title="${escape(g.name)}">${escape(g.name)}</strong>
        </div>
        <div class="leave-group-share-box">
          <small>${t("จำนวนสมาชิก")}</small>
          <strong>${t("สมาชิก {count} / {capacity} คน", { count: memberCount, capacity: g.capacity })}</strong>
        </div>
      </div>

      <div class="leave-impact-box">
        <div class="leave-impact-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
            <line x1="12" y1="9" x2="12" y2="13"/>
            <line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          <span>${t("สิ่งที่ควรรู้ก่อนลบห้อง")}</span>
        </div>
        <ul class="leave-impact-list">
          <li>${t("ห้องนี้จะถูกปิดและนำออกจากรายการค้นหาทันที")}</li>
          <li>${t("สมาชิกทุกคนในห้องจะได้รับแจ้งเตือนว่าห้องถูกลบ")}</li>
          <li>${t("ประวัติการแชตและคำยืนยันยอดของห้องนี้จะไม่สามารถกู้คืนได้")}</li>
        </ul>
      </div>

      <div class="leave-modal-actions">
        <button type="button" class="button outline" data-action="close-dialog">${t("ยกเลิก")}</button>
        <button type="button" class="button danger" data-action="confirm-delete-group" data-id="${escape(g.id)}">${t("ยืนยันลบห้อง")}</button>
      </div>
    </div>
  </dialog>`;
}
function transferGroupDialog(g) {
  const members = g.members.filter((userId) => userId !== state.user?.id);
  const options = members
    .map(
      (userId) =>
        `<option value="${escape(userId)}">${escape(name(userId))}</option>`,
    )
    .join("");
  return `<dialog id="transfer-group-dialog" class="payment-dialog" aria-labelledby="transfer-group-title"><div class="payment-head"><span class="chip">${t("โอนหัวหน้ากลุ่ม")}</span><button type="button" class="dialog-close" data-action="close-dialog" aria-label="${t("ปิดหน้าต่าง")}">✕</button></div><h2 id="transfer-group-title">${t("เลือกหัวหน้ากลุ่มคนใหม่")}</h2><p>${t("สมาชิกใหม่จะได้รับสิทธิ์จัดการกลุ่มแทนคุณ")}</p><form id="transfer-group-form" data-id="${escape(g.id)}"><label>${t("สมาชิก")}<select name="memberId" required>${options}</select></label><footer class="dialog-footer"><button type="button" class="button outline" data-action="close-dialog">${t("ยกเลิก")}</button><button type="submit" class="button primary">${t("ยืนยันโอนสิทธิ์")}</button></footer></form></dialog>`;
}
function listingCard(p) {
  const groups = state.groups.filter(
    (g) =>
      g.listingId === p.id &&
      g.visibility === "public" &&
      g.status !== "cancelled" &&
      !joinsOver(g) &&
      !groupFull(g) &&
      !g.orderId,
  );
  const g = groups[0];
  const destination = g ? `/groups/${g.id}` : `/products/${p.id}`;
  const s = seller(p.sellerId);
  return `
    <article class="listing-card">
      <div class="card-media-wrapper">
        ${a(destination, art(p), "art-link")}
        <div class="card-floating-badge">
          <span class="chip-kind">${escape(t(p.kind))}</span>
          <span class="chip-cat">${escape(t(p.category))}</span>
        </div>
        ${groups.length ? `<span class="chip-live-groups">${icon("users", 13)} ${t("เปิดรับ {count} กลุ่ม", { count: groups.length })}</span>` : `<span class="chip-new-group">${icon("sparkles", 13)} ${t("เปิดกลุ่มแรก")}</span>`}
      </div>
      <div class="listing-copy">
        <div class="seller-store-line">
          <span class="seller-store-dot"></span>
          ${a(`/shops/${p.sellerId}`, `<b>${escape(s.name)}</b>`)}
        </div>
        ${a(destination, `<h3 class="listing-title">${escape(p.title)}</h3>`)}
        <p class="listing-desc">${escape(p.description)}</p>
        <div class="listing-pricing-box">
          <div class="price-full">
            <small>${t("ราคารวมเต็ม")}</small>
            <span>${money(p.price)}</span>
          </div>
          <div class="price-split">
            <small>${g ? (g.members.includes(state.user?.id) ? t("ยอดปัจจุบันของคุณ") : t("ถ้าคุณเข้าร่วมตอนนี้")) : t("ประมาณเมื่อหาร 4 คน")}</small>
            <strong>${money(g ? (g.members.includes(state.user?.id) ? shares(g)[state.user.id] : joinEstimate(g)) : Math.ceil(p.price / 4))}<small> ${t("/คน")}</small></strong>
          </div>
        </div>
        ${
          g
            ? `
          <div class="listing-group-preview">
            ${icon("users", 14)}
            <span>${t("กลุ่ม “{name}” ว่างอีก {count} ที่", { name: escape(g.name), count: "<b>" + openUnits(g) + "</b>" })}</span>
          </div>
        `
            : `
          <div class="listing-group-preview empty-preview">
            ${icon("sparkles", 14)}
            <span>${t("ยังไม่มีกลุ่ม แตะเพื่อเปิดกลุ่มหารคนแรก")}</span>
          </div>
        `
        }
        <div class="listing-card-actions">
          ${a(destination, `${g ? t("ดูกลุ่มและเข้าร่วม") : t("ดูรายละเอียดและกลุ่ม")} ${icon("arrow", 16)}`, "button outline full flow-button")}
        </div>
      </div>
    </article>
  `;
}

function groupCard(g) {
  const p = listing(g.listingId);
  if (!p) return "";
  const category = g.category || p.category;
  const categories = g.categories?.length ? g.categories : [category];
  const remaining = openUnits(g);
  const open = remaining > 0 && !g.orderId && g.status !== "cancelled" && !joinsOver(g);
  const isMember = g.members.includes(state.user?.id);
  const nowCount = g.members.length + (open && !isMember ? 1 : 0);
  const seatMode = seatPriced(g.costs);
  const units = unitMode(g);
  const sale = saleMode(g);
  const U = (split, sell, values) => t(sale ? sell : split, values);
  const buyerView = isMember && !(sale && g.ownerId === state.user?.id);
  const now = isMember
    ? shares(g)[state.user.id]
    : seatMode
      ? joinEstimate(g)
      : Math.ceil(totalCost(g.costs, nowCount) / nowCount);
  const full = seatMode ? joinEstimate(g) : Math.ceil(totalCost(g.costs, g.capacity) / g.capacity);
  const destination = `/groups/${g.id}`;
  return `<article class="opportunity-card">
    <div class="opportunity-media">${a(destination, isLocalImage(g.images?.[0]) ? `<img src="${g.images[0]}" alt="${escape(g.name)}" loading="lazy"/>` : art({ ...p, category }), "opportunity-art-link")}</div>
    <div class="opportunity-content">
      <div class="opportunity-topline"><span class="opportunity-category">${categories
        .slice(0, 2)
        .map((item) => escape(t(item)))
        .join(
          " · ",
        )}${categories.length > 2 ? ` +${categories.length - 2}` : ""}</span><span class="opportunity-spots ${open ? "" : "is-closed"}">${open ? units ? U("เหลือ {count} ส่วน", "เหลือ {count} ชิ้น", { count: remaining }) : remaining === 1 ? t("ว่าง 1 ที่สุดท้าย · เข้าได้เลย") : t("ว่าง {count} ที่ · เข้าได้เลย", { count: remaining }) : sale ? t("ขายหมดแล้ว") : t("ปิดรับสมาชิก")}</span></div>
      ${a(destination, `<h3>${escape(g.name)}</h3>`, "opportunity-title")}
      <p class="opportunity-group-name">${t("หมวดหมู่")}: ${escape(t(category))}</p>
      <div class="opportunity-price">${units ? `<div><small>${buyerView ? t("ยอดปัจจุบันของคุณ") : U("ราคาต่อ 1 ส่วน", "ราคาต่อชิ้น")}</small><strong>${money(buyerView ? now : sale ? g.costs.product : joinEstimate(g))} <span>${buyerView ? unitsLabel(g, state.user.id) : U("/ส่วน", "/ชิ้น")}</span></strong></div><div><small>${U("แบ่งเป็น", "ค่าส่ง")}</small><b>${sale ? money(g.costs.delivery) : t("{count} ส่วน", { count: g.capacity })}</b></div>` : `<div><small>${isMember ? t("ยอดปัจจุบันของคุณ") : open ? t("ถ้าคุณเข้าร่วมตอนนี้") : t("ประมาณต่อคนปัจจุบัน")}</small><strong>${money(now)} <span>${t("/คน")}</span></strong></div><div><small>${t("เมื่อครบ {count} คน", { count: g.capacity })}</small><b>${money(full)} ${t("/คน")}</b></div>`}</div>
      <div class="opportunity-members"><span>${icon("users", 17)} ${units ? U("จองแล้ว {count} / {capacity} ส่วน", "ขายแล้ว {count} / {capacity} ชิ้น", { count: takenUnits(g), capacity: g.capacity }) : t("สมาชิก {count} / {capacity} คน", { count: g.members.length, capacity: g.capacity })}</span><div class="opportunity-track" role="progressbar" aria-label="${t("ความคืบหน้า")}" aria-valuemin="0" aria-valuemax="${g.capacity}" aria-valuenow="${takenUnits(g)}"><span style="width:${(takenUnits(g) / g.capacity) * 100}%"></span></div></div>
      <p class="opportunity-leader">${icon("user", 16)} ${sale ? t("ผู้ขาย") : t("หัวหน้ากลุ่ม")}: ${escape(name(g.ownerId).replace(/\s*\(หัวหน้ากลุ่ม\)$/, ""))}${(() => { const done = state.groups.filter((x) => x.ownerId === g.ownerId).reduce((sum, x) => sum + (x.cycles || []).filter((c) => c.status === "paid" || c.status === "closed").length, 0); return done > 0 ? ` · ${t("ปิดรอบสำเร็จ {count} รอบ", { count: done })}` : ""; })()}</p>
      <p class="opportunity-terms">${icon(g.payDay ? "clock" : "check", 16)} ${g.billing === "monthly" ? (g.payDay ? t("จ่ายทุกวันที่ {day} · พักเงินตัวกลางคุ้มครองตลอดรอบ", { day: g.payDay }) : t("รายเดือน · พักเงินตัวกลางคุ้มครองตลอดรอบ")) : sale ? t("ขายผ่านตัวกลาง จ่ายแล้วได้ของจึงโอนให้ผู้ขาย") : meetsFirst(g) ? t("นัดรับ · จ่ายหัวกลุ่มตอนรับของ") : t("ยืนยันยอดก่อนสั่งซื้อ · พักเงินตัวกลาง")}</p>
      <div class="opportunity-actions">${a(destination, sale ? (open && !isMember ? t("ดูสินค้า / ซื้อ") : t("ดูรายการขาย")) : open && !isMember ? t("เข้าร่วมเลย") : t("ดูกลุ่ม"), `button opportunity-view ${open && !isMember ? "primary" : "outline"}`)}${isMember && !sale && !inHistory(g) ? a(`/groups/${g.id}/chat`, `${icon("chat", 17)} ${t("แชทกลุ่ม")}`, "opportunity-chat") : ""}${open || isMember || g.ownerId === state.user?.id ? `<button type="button" class="opportunity-share" data-action="copy-link" data-id="${escape(g.id)}" aria-label="${t("คัดลอกลิงก์เชิญ")}">${icon("link", 17)} ${t("ชวนเพื่อน")}</button>` : ""}</div>
    </div>
  </article>`;
}

const CATEGORIES_LIST = [
  { name: "ทั้งหมด", symbol: "✳" },
  { name: "แอปพลิเคชันและเว็บไซต์", symbol: "🌐" },
  { name: "เสื้อผ้าและแฟชั่น", symbol: "👗" },
  { name: "เครื่องสำอางและความงาม", symbol: "💄" },
  { name: "อาหารและเครื่องดื่ม", symbol: "🍱" },
  { name: "ของใช้ทั่วไป", symbol: "🧼" },
  { name: "สินค้าดิจิทัล", symbol: "💾" },
  { name: "อุปกรณ์อิเล็กทรอนิกส์และไอที", symbol: "💻" },
  { name: "สินค้าขายส่ง", symbol: "📦" },
  { name: "บริการทั่วไป", symbol: "🛠️" },
  { name: "อื่น ๆ (ระบุชื่อเอง)", symbol: "✨" },
];
const CATEGORY_NAMES = CATEGORIES_LIST.map((c) => c.name);
const CREATE_CATEGORY_NAMES = CATEGORY_NAMES.filter(
  (name) => name !== "ทั้งหมด",
);
// Request Marketplace pages (/requests, /my-requests): see src/request-marketplace.js.
const requestMarketplace = createRequestMarketplace({
  t: (key, values) => t(key, values),
  escape: (value) => escape(value),
  icon: (id, size) => icon(id, size),
  a: (href, label, cls) => a(href, label, cls),
  title: (heading, sub) => title(heading, sub),
  money: (amount) => money(amount),
  parseBaht,
  bahtInput,
  categories: CREATE_CATEGORY_NAMES,
  categorySymbol: (name) => CATEGORIES_LIST.find((item) => item.name === name)?.symbol || "",
  getState: () => state,
  save: () => save(),
  notice: (...args) => notice(...args),
  go: (path) => go(path),
  render: () => render(),
  alertMessage: (message) => alertMessage(message),
  alertError: (message) => alertError(message),
  errorMessage: (error) => errorMessage(error),
  supabaseConfigured: () => supabaseConfigured,
  locale: () => (locale === "en" ? "en-GB" : "th-TH"),
  refreshGroups: () => refreshSupabaseGroups(activeSupabaseSession),
  joinGroupLocally: (groupId) => joinGroupLocally(groupId),
});
/** Test mode join used by the Request Marketplace: the same steps as the group page's join button. */
function joinGroupLocally(id) {
  const g = joinGroup(group(id), state.user.id, 1);
  updateGroup(g);
  g.members.forEach((u) =>
    notice(t("ยอดกลุ่มเปลี่ยน"), t("มีสมาชิกใหม่ กรุณายืนยันยอดรอบ {revision}", { revision: g.revision }), `/groups/${id}`, u),
  );
  if (groupFull(g))
    g.members.forEach((u) => notice(t("กลุ่มครบสมาชิก"), t("รอทุกคนยืนยันยอดก่อนสรุปคำสั่งซื้อ"), `/groups/${id}`, u));
  return g;
}
function home() {
  const isAppOrMonthly = (g) =>
    g.billing === "monthly" ||
    (g.category || listing(g.listingId)?.category) === "แอปพลิเคชันและเว็บไซต์";
  const activeGroups = state.groups
    .filter(
      (g) =>
        g.visibility === "public" &&
        g.status !== "cancelled" &&
        !joinsOver(g) &&
        !g.orderId &&
        !groupFull(g),
    )
    .sort((a, b) => Number(isAppOrMonthly(b)) - Number(isAppOrMonthly(a)));
  const groupFilters = [
    ["ทั้งหมด", "ทั้งหมด"],
    ["แอป / สตรีมมิ่ง", "แอปพลิเคชันและเว็บไซต์"],
    ["อุปกรณ์ไอที", "อุปกรณ์อิเล็กทรอนิกส์และไอที"],
    ["เครื่องสำอาง", "เครื่องสำอางและความงาม"],
    ["เสื้อผ้า", "เสื้อผ้าและแฟชั่น"],
    ["ของใช้ในบ้าน", "ของใช้ทั่วไป"],
    ["อาหาร / ขนม", "อาหารและเครื่องดื่ม"],
    ["อื่น ๆ", "อื่น ๆ (ระบุชื่อเอง)"],
  ];
  const headlines = [
    t("แอปพรีเมียมรายเดือน"),
    t("ค่าสินค้าเป็นรายคน"),
    t("ซื้อของกับเพื่อน"),
  ];
  const activeHeadlineIndex = heroHeadlineIndex % headlines.length;
  const currentHeadline = headlines[activeHeadlineIndex];
  const widestHeadline = headlines.reduce(
    (longest, phrase) => (phrase.length > longest.length ? phrase : longest),
    headlines[0],
  );
  const groupMatchesCategory = (group, category) => {
    if (category === "ทั้งหมด") return true;
    const actualCategories = group.categories?.length
      ? group.categories
      : [group.category || listing(group.listingId)?.category].filter(Boolean);
    return category === "อื่น ๆ (ระบุชื่อเอง)"
      ? actualCategories.some((value) => !CREATE_CATEGORY_NAMES.includes(value))
      : actualCategories.includes(category);
  };
  const filteredGroups = activeGroups.filter((group) =>
    groupMatchesCategory(group, selectedHomeGroupCategory),
  );
  const filterPills = (filters, path, type) =>
    `<nav class="home-filter-pills" aria-label="${t("เลือกหมวดหมู่")}">${filters
      .map(([label, category], index) =>
        type === "group"
          ? `<button type="button" data-action="home-group-filter" data-category="${escape(category)}" aria-pressed="${selectedHomeGroupCategory === category}" class="home-filter-pill${selectedHomeGroupCategory === category ? " active" : ""}">${index === 0 ? '<span class="home-filter-dot"></span>' : ""}${t(label)}${index === filters.length - 1 ? '<span class="home-filter-chevron">⌄</span>' : ""}</button>`
          : a(
              !category || category === "ทั้งหมด"
                ? path
                : `${path}?category=${encodeURIComponent(category)}`,
              `${t(label)}${index === filters.length - 1 ? '<span class="home-filter-chevron">⌄</span>' : ""}`,
              `home-filter-pill${index === 0 ? " active" : ""}`,
            ),
      )
      .join("")}</nav>`;
  return `
    <section class="hero home-hero" data-reveal-kind="hero">
      <div class="hero-text">
        <h1><span class="sr-only" data-headline-accessible>${t("หาร")} ${currentHeadline}</span><span class="dynamic-headline headline-loop" aria-hidden="true" data-text-loop="${escape(JSON.stringify(headlines))}" data-static-text="${t("หาร")}"><span class="hero-headline-static">${t("หาร")}</span><span class="headline-rotator-slot"><span class="headline-rotator-measure">${widestHeadline}</span><span class="headline-rotator-window"><span class="headline-rotator-highlight"></span><span class="headline-rotator-current">${currentHeadline}</span><span class="headline-rotator-cursor"></span></span></span></span></h1>
        <p><span class="hero-copy-full">${t("หาร YouTube, Spotify, Netflix, Canva หรือสินค้าเป็นกลุ่มแบบพักเงินตัวกลาง เห็นยอดชัดก่อนโอน ไม่ต้องเสี่ยงโดนเท")}</span><span class="hero-copy-short">${t("หาร YouTube, Spotify, Netflix หรือสั่งของเป็นกลุ่ม เงินพักไว้ที่ตัวกลาง")}</span></p>
        ${askBox()}
        <div class="hero-quick-tags"><span>${t("ค้นหายอดนิยม:")}</span><button type="button" class="hero-tag" data-action="quick-search" data-category="แอปพลิเคชันและเว็บไซต์" data-query="แอปพลิเคชันและเว็บไซต์">${t("แอปพลิเคชันและเว็บไซต์")}</button><button type="button" class="hero-tag" data-action="quick-search" data-category="เสื้อผ้าและแฟชั่น" data-query="เสื้อผ้าและแฟชั่น">${t("เสื้อผ้าและแฟชั่น")}</button><button type="button" class="hero-tag" data-action="quick-search" data-category="เครื่องสำอางและความงาม" data-query="เครื่องสำอางและความงาม">${t("เครื่องสำอางและความงาม")}</button><button type="button" class="hero-tag" data-action="quick-search" data-category="อาหารและเครื่องดื่ม" data-query="อาหารและเครื่องดื่ม">${t("อาหารและเครื่องดื่ม")}</button></div>
        <div class="hero-points"><span>${icon("shield", 16)} ${t("พักเงินตัวกลาง PromptPay")}</span><span>${icon("check", 16)} ${t("เข้าใช้งานไม่ได้แจ้งคืนเงินได้")}</span><span>${icon("users", 16)} ${t("เข้าตี้ได้ทันทีไม่ต้องกรอกที่อยู่")}</span></div>
      </div>
      <div class="hero-visual" aria-hidden="true">
        <div class="hero-phone-showcase">
          <div class="hero-float-card card-calc"><span class="float-calc-badge">${icon("calc", 14)} ${t("คำนวณเป๊ะ รวมค่าส่งและบริการ")}</span><div class="float-calc-formula"><strong>฿890 ÷ 5 คน</strong><span class="float-calc-eq">=</span><b class="float-calc-res">฿178.00<small>/คน</small></b></div></div>
          <div class="hero-float-card card-notice"><span class="float-dot-live"></span><div class="float-notice-text"><strong>${t("สมาชิกครบ ทุกคนยืนยันยอด")}</strong><small>${t("ตรวจสอบยอดก่อนสั่งซื้อ")}</small></div><span class="float-notice-check">✓</span></div>
          <div class="hero-float-card card-badge"><span class="float-sparkle">${icon("sparkles", 14)}</span><b>${t("ทุกคนเห็นยอดก่อนยืนยัน")}</b></div>
          <div class="hero-phone-frame">
            <div class="hero-phone-island"><span class="hero-phone-lens"></span><span class="hero-phone-sensor"></span></div>
            <div class="hero-phone-screen">
              <div class="hero-phone-bar"><span class="phone-time">09:41</span><span class="phone-icons">5G 📶 98%</span></div>
              <div class="phone-group-badge-row"><span class="phone-tag-pill">${t("กลุ่มยอดนิยม")}</span><span class="phone-status-pill">${t("ว่าง 1 ที่สุดท้าย")}</span></div>
              <h4 class="phone-group-title">${t("หารกล่องข้าวงานอีเวนต์")}</h4>
              <div class="phone-price-box"><div class="phone-price-main"><span class="phone-price-num">฿178.00</span><span class="phone-price-unit">/คน</span></div><span class="phone-save-chip">${t("ตัวอย่างยอดหาร")}</span></div>
              <div class="phone-progress-wrap"><div class="phone-progress-text"><span>${t("สมาชิก {count} / {capacity} คน", { count: 4, capacity: 5 })}</span><b>80%</b></div><div class="phone-track"><span class="phone-bar-fill" style="width: 80%;"></span></div></div>
              <div class="phone-members-list">
                <div class="phone-member-item"><span class="phone-avatar c-blue">ส</span><div class="phone-member-name"><b>${t("สมชาย (หัวหน้ากลุ่ม)")}</b><small>฿178.00</small></div><span class="phone-check-badge">✓ ${t("ยืนยันยอดแล้ว")}</span></div>
                <div class="phone-member-item"><span class="phone-avatar c-mint">M</span><div class="phone-member-name"><b>May</b><small>฿178.00</small></div><span class="phone-check-badge">✓ ${t("ยืนยันยอดแล้ว")}</span></div>
                <div class="phone-member-item"><span class="phone-avatar c-violet">N</span><div class="phone-member-name"><b>Nan</b><small>฿178.00</small></div><span class="phone-check-badge">✓ ${t("ยืนยันยอดแล้ว")}</span></div>
              </div>
              <div class="phone-cta-wrap"><button type="button" class="phone-join-btn"><span>${t("เข้าร่วมกลุ่มนี้")}</span><b>฿178.00</b></button></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="home-discovery-section home-group-section" data-reveal-kind="deal">
      <div class="home-section-banner"><span class="home-section-icon group">${icon("users", 40)}</span><div><h2>${t("กลุ่มหารของ")} <small>(Group Buying)</small></h2><p>${t("เลือกกลุ่มที่เปิดรับ แล้วดูยอดประมาณต่อคน")}</p></div>${a("/explore", `${t("ดูทั้งหมด")} ${icon("arrow", 18)}`, "home-view-all")}</div>
      ${filterPills(groupFilters, "/explore", "group")}
      ${filteredGroups.length ? `<div class="group-grid home-open-groups-grid">${filteredGroups.slice(0, 3).map(groupCard).join("")}</div>` : `<div class="empty home-section-empty"><h3>${selectedHomeGroupCategory === "ทั้งหมด" ? t("ยังไม่มีกลุ่มที่เปิดรับ") : t("หมวดหมู่นี้ยังไม่มีกลุ่มที่เปิดรับ")}</h3>${selectedHomeGroupCategory !== "ทั้งหมด" ? `<button type="button" class="button outline" data-action="home-group-filter" data-category="ทั้งหมด">${t("ดูกลุ่มทั้งหมด")}</button>` : a("/explore", t("ดูกลุ่มทั้งหมด"), "button outline")}</div>`}
    </section>

    ${requestMarketplace.homeSection()}

    <a class="home-promo-strip group" href="/groups/create" data-reveal-kind="sweep"><span class="home-promo-icon">${icon("users", 42)}</span><span class="home-promo-copy"><strong>${t("เริ่มหารของกับเพื่อน")}</strong><small>${t("เปิดกลุ่มและแบ่งค่าใช้จ่ายกัน")}</small></span><span class="home-promo-art" aria-hidden="true">🛍️</span><span class="home-promo-button">${t("สร้างกลุ่มหารของ")} ${icon("arrow", 18)}</span></a>

    ${whySection()}

    <section class="cta-section home-restored-cta" data-reveal-kind="iris"><div class="cta-banner"><div class="cta-copy"><h2>${t("เริ่มกลุ่มหารของ")}</h2><p>${t("สร้างกลุ่มแล้วชวนเพื่อน หรือเลือกกลุ่มที่ยังเปิดรับสมาชิก")}</p></div><div class="cta-actions">${a("/groups/create", `${icon("plus", 18)} ${t("สร้างกลุ่มใหม่")}`, "button primary")}${a("/explore", t("ดูกลุ่มที่เปิดรับ"), "button outline")}</div></div></section>
  `;
}
/* "Why HarnKhong": the trust story — money waits in the platform pool until members get their item. */
let whyTab = "buyer";
const WHY_STEPS = {
  buyer: [
    ["search", "เลือกกลุ่ม", "เห็นราคาต่อที่นั่งก่อนเข้า"],
    ["check", "ยืนยันยอด", "ตรวจยอดแล้วกดยืนยัน"],
    ["calc", "โอนเข้ากองกลาง", "สแกน QR แล้วแนบสลิป"],
    ["shield", "แอดมินตรวจสลิป", "ยอดไม่ตรงจะถูกตีกลับ"],
    ["package", "ได้ของแล้วกดยืนยัน", "เงินถึงหัวกลุ่มหลังจากนี้"],
  ],
  owner: [
    ["plus", "สร้างกลุ่ม", "ตั้งราคาและจำนวนที่นั่ง"],
    ["link", "แชร์ลิงก์", "ชวนเพื่อนเข้ากลุ่ม"],
    ["users", "สมาชิกโอนครบ", "เงินพักไว้ที่กองกลาง"],
    ["package", "ส่งของให้สมาชิก", "คุณออกเงินซื้อไปก่อน"],
    ["check", "รับเงิน", "เมื่อทุกคนยืนยันว่าได้ของ"],
  ],
};
const WHY_NOTES = {
  buyer: "ถ้ายังไม่ได้ของ เงินของคุณยังอยู่ที่กองกลาง ไม่ถึงมือหัวกลุ่ม",
  owner: "แพลตฟอร์มโอนให้คุณหลังหักค่าคอม 2% คุณไม่ต้องโอนอะไรเข้าระบบ",
};
function whySteps(kind) {
  const steps = WHY_STEPS[kind];
  return `<ol class="why-steps">${steps
    .map(([ic, title, text], i) => `<li class="why-step${i === steps.length - 1 ? " is-key" : ""}" style="--i:${i}"><span class="why-step-icon">${icon(ic, 24)}</span><b>${t(title)}</b><span>${t(text)}</span></li>`)
    .join("")}</ol><p class="why-note">${icon("lock", 16)} ${t(WHY_NOTES[kind])}</p>`;
}
function whyFees() {
  return `<div class="why-fees">
    <div class="why-fee" style="--i:0"><small>${t("ผู้ร่วมซื้อ")}</small><strong>฿0</strong><span>${t("จ่ายแค่ราคาที่นั่ง ไม่มีค่าธรรมเนียม")}</span></div>
    <div class="why-fee" style="--i:1"><small>${t("หัวกลุ่ม")}</small><strong>2%</strong><span>${t("หักจากเงินที่ได้รับ ไม่ต้องโอนเพิ่ม")}</span></div>
    <div class="why-fee is-example" style="--i:2"><small>${t("ตัวอย่าง")}</small><strong>฿50 → ฿49</strong><span>${t("สมาชิกโอน ฿50 หัวกลุ่มได้รับ ฿49")}</span></div>
  </div>`;
}
/* Home sections each have their own entrance, played once when they first scroll into view.
   Later renders (a filter click re-renders the page) show them as they are. */
const revealedKinds = new Set();
let revealObserver = null;
let homeRevealActive = false;
function revealHomeSections() {
  if (location.pathname !== "/") {
    homeRevealActive = false;
    revealObserver?.disconnect();
    revealObserver = null;
    return;
  }
  if (!homeRevealActive) {
    homeRevealActive = true;
    revealedKinds.clear();
  }
  const pending = [...document.querySelectorAll("[data-reveal-kind]:not([data-reveal])")];
  if (!pending.length) return;
  const still = !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches;
  revealObserver?.disconnect();
  revealObserver = still ? null : new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      revealObserver.unobserve(el);
      revealedKinds.add(el.dataset.revealKind);
      el.dataset.reveal = "in";
    }
  }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
  for (const el of pending) {
    if (still || revealedKinds.has(el.dataset.revealKind)) {
      el.dataset.reveal = "done";
      continue;
    }
    el.dataset.reveal = "pending";
    revealObserver.observe(el);
  }
}
/* Reveal the section once, when it first scrolls into view; later renders show it as is. */
let whyRevealed = false;
function revealWhySection() {
  const section = document.querySelector(".why-section");
  if (!section || section.dataset.reveal) return;
  if (whyRevealed || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    section.dataset.reveal = "done";
    return;
  }
  section.dataset.reveal = "pending";
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    whyRevealed = true;
    section.dataset.reveal = "in";
    // After the entrance, tab switches replay the short step stagger without the opening delay.
    setTimeout(() => { section.dataset.reveal = "done"; }, 2200);
  }, { threshold: 0.18 });
  observer.observe(section);
}
function whySection() {
  const tabs = [["buyer", "ผู้ร่วมซื้อ", "users"], ["owner", "หัวกลุ่ม", "user"], ["fee", "ค่าธรรมเนียม", "calc"]];
  const panel = (kind) => (kind === "fee" ? whyFees() : whySteps(kind));
  return `<section class="why-section" aria-labelledby="why-heading">
    <div class="why-top">
      <div class="why-intro">
        <span class="why-kicker">${t("ทำไมต้อง")}</span>
        <h2 id="why-heading">HarnKhong?</h2>
        <p class="why-lead">${t("เงินของคุณไม่ถึงมือหัวกลุ่ม จนกว่าคุณจะได้ของ")}</p>
        <p>${t("ทุกบาทพักไว้ที่กองกลางของแพลตฟอร์ม และปล่อยให้หัวกลุ่มเมื่อสมาชิกยืนยันว่าได้รับสินค้าครบ")}</p>
      </div>
      <ul class="why-points">
        <li style="--i:0">${`<span class="why-point-icon">${icon("lock", 22)}</span>`}<b>${t("เงินพักที่กองกลาง")}</b><span>${t("ไม่โอนตรงให้หัวกลุ่ม ไม่มีใครหอบเงินหนีได้")}</span></li>
        <li style="--i:1">${`<span class="why-point-icon">${icon("shield", 22)}</span>`}<b>${t("แอดมินตรวจทุกสลิป")}</b><span>${t("ยอดไม่ตรงจะถูกตีกลับให้โอนใหม่")}</span></li>
        <li style="--i:2">${`<span class="why-point-icon">${icon("calc", 22)}</span>`}<b>${t("ราคาล็อกก่อนเข้า")}</b><span>${t("เห็นราคาต่อที่นั่งก่อนกด ไม่มีบวกเพิ่มทีหลัง")}</span></li>
      </ul>
    </div>
    <div class="why-flow">
      <div class="why-flow-head">
        <h3>${t("ขั้นตอนการทำรายการ")}</h3>
        <div class="why-tabs" role="tablist" aria-label="${t("ขั้นตอนการทำรายการ")}">${tabs
          .map(([kind, label, ic]) => `<button type="button" role="tab" id="why-tab-${kind}" aria-controls="why-panel-${kind}" aria-selected="${whyTab === kind}" data-action="why-tab" data-tab="${kind}">${icon(ic, 18)} ${t(label)}</button>`)
          .join("")}</div>
      </div>
      ${tabs.map(([kind]) => `<div class="why-panel" role="tabpanel" id="why-panel-${kind}" aria-labelledby="why-tab-${kind}"${whyTab === kind ? "" : " hidden"}>${panel(kind)}</div>`).join("")}
    </div>
  </section>`;
}
function explore() {
  const params = new URLSearchParams(location.search),
    q = (params.get("q") || "").trim(),
    category = params.get("category") || "ทั้งหมด",
    requestedPage = Math.max(
      1,
      Number.parseInt(params.get("page") || "1", 10) || 1,
    );
  const levels = new Map();
  const matches = (g) => {
    const p = listing(g.listingId),
      groupCategories = g.categories?.length
        ? g.categories
        : [g.category || p?.category || ""],
      isOther =
        category === "อื่น ๆ (ระบุชื่อเอง)" &&
        groupCategories.some(
          (groupCategory) => !CREATE_CATEGORY_NAMES.includes(groupCategory),
        );
    levels.set(g.id, q ? matchLevel(g.name, groupCategories.join(" "), q) : 2);
    return (
      (category === "ทั้งหมด" ||
        groupCategories.includes(category) ||
        isOther) &&
      levels.get(g.id) > 0
    );
  };
  const openGroups = state.groups.filter(
    (g) =>
      g.visibility === "public" &&
      g.status !== "cancelled" &&
      !joinsOver(g) &&
      !g.orderId &&
      !groupFull(g) &&
      matches(g),
  );
  // Same order as before, except that close matches come after exact ones.
  openGroups.sort((x, y) => levels.get(y.id) - levels.get(x.id));
  const pageSize = 6,
    pageCount = Math.ceil(openGroups.length / pageSize),
    page = Math.min(requestedPage, Math.max(1, pageCount)),
    pageGroups = openGroups.slice((page - 1) * pageSize, page * pageSize);
  const pageHref = (nextPage) => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (category !== "ทั้งหมด") next.set("category", category);
    if (nextPage > 1) next.set("page", String(nextPage));
    const query = next.toString();
    return `/explore${query ? `?${query}` : ""}`;
  };
  const pageItems =
    pageCount <= 5
      ? Array.from({ length: pageCount }, (_, index) => index + 1)
      : [
          1,
          ...new Set(
            [page - 1, page, page + 1].filter(
              (number) => number > 1 && number < pageCount,
            ),
          ),
          pageCount,
        ].sort((a, b) => a - b);
  const pagination =
    pageCount > 1
      ? `<nav class="pagination" aria-label="${t("การแบ่งหน้า")}"><button type="button" class="pagination-control" data-page="${page - 1}" ${page === 1 ? "disabled" : ""}>${t("ก่อนหน้า")}</button>${pageItems.map((number, index) => `${index && number - pageItems[index - 1] > 1 ? '<span class="pagination-ellipsis" aria-hidden="true">…</span>' : ""}${a(pageHref(number), String(number), `pagination-number${number === page ? " active" : ""}`)}`).join("")}<button type="button" class="pagination-control" data-page="${page + 1}" ${page === pageCount ? "disabled" : ""}>${t("ถัดไป")}</button></nav>`
      : "";
  return `<div class="explore-page">
    ${requestMarketplace.marketTabs("groups")}
    ${title(t("กลุ่มที่เปิดรับสมาชิก"), t("ตรวจสอบยอดประมาณ จำนวนที่ว่าง และเงื่อนไขของแต่ละกลุ่มก่อนเข้าร่วม"))}
    <form class="search-bar" id="search-form"><span>${icon("search")}</span><input type="hidden" name="category" value="${escape(category)}"/><input name="q" value="${escape(q)}" placeholder="${t("ค้นหาสินค้าหรือชื่อกลุ่ม")}" aria-label="${t("ค้นหา")}"/><button type="submit">${t("ค้นหากลุ่ม")}</button></form>
    <div class="filter-carousel"><button type="button" class="filter-scroll-button filter-scroll-prev" data-action="scroll-filter" data-direction="prev" aria-label="${t("เลื่อนหมวดหมู่ไปซ้าย")}" hidden><span aria-hidden="true">‹</span></button><nav class="filter-row" aria-label="${t("หมวดหมู่")}">${CATEGORY_NAMES.map((x) => a("/explore?category=" + encodeURIComponent(x) + (q ? "&q=" + encodeURIComponent(q) : ""), t(x), "filter " + (category === x ? "active" : ""))).join("")}</nav><button type="button" class="filter-scroll-button filter-scroll-next" data-action="scroll-filter" data-direction="next" aria-label="${t("เลื่อนหมวดหมู่ไปขวา")}" hidden><span aria-hidden="true">›</span></button></div>
    <section aria-labelledby="open-groups-heading"><div class="section-header"><div><h2 id="open-groups-heading">${t("กลุ่มที่เข้าร่วมได้")} <small>${t("{count} กลุ่ม", { count: openGroups.length })}</small></h2><p>${t("ยอดเป็นประมาณการก่อนเข้าร่วม และจะคำนวณใหม่เมื่อจำนวนสมาชิกเปลี่ยน")}</p></div></div>
      ${openGroups.length ? `<div class="group-grid">${pageGroups.map(groupCard).join("")}</div>${pagination}` : `<div class="empty"><h3>${t("ยังไม่มีกลุ่มที่เปิดรับ")}</h3><p>${t("ลองค้นหาชื่อกลุ่มหรือหมวดอื่น")}</p>${a("/explore", t("ดูทั้งหมด"), "button outline")}</div>`}
    </section>
    ${pastGroupsShowcase()}
  </div>`;
}
/* Every group ever opened on HarnKhong, as a glass folder under the open groups, for trust.
   The folder holds what the list above does not show: full, finished and private groups.
   With Supabase the numbers come from group_showcase(), which can count private groups that
   visitors cannot read; a private group's card never carries its name or id. */
const groupOpenForJoining = (g) =>
  g.visibility === "public" && g.status !== "cancelled" && !joinsOver(g) && !g.orderId && !groupFull(g);
function groupShowcase() {
  const remote = supabaseConfigured ? state.remoteGroupShowcase : null;
  if (remote)
    return {
      total: Number(remote.total_groups) || 0,
      members: Number(remote.total_members) || 0,
      privateCount: Number(remote.private_groups) || 0,
      groups: (remote.groups || []).map((g) => ({
        id: g.id,
        name: g.name,
        image: g.image,
        category: g.category,
        members: Number(g.members) || 0,
        capacity: Number(g.capacity) || 0,
        kind: g.kind,
      })),
    };
  const all = state.groups.filter((g) => g.status !== "cancelled");
  const kindOf = (g) => (g.visibility !== "public" ? "private" : g.closedAt || g.orderId ? "closed" : "full");
  const when = (g) => String(g.closedAt || g.createdAt || "");
  return {
    total: all.length,
    members: all.reduce((sum, g) => sum + (g.members?.length || 0), 0),
    privateCount: all.filter((g) => g.visibility !== "public").length,
    groups: all
      .filter((g) => !groupOpenForJoining(g))
      .sort((x, y) => when(y).localeCompare(when(x)))
      .slice(0, 6)
      .map((g) => {
        const kind = kindOf(g);
        return {
          id: kind === "private" ? null : g.id,
          name: kind === "private" ? null : g.name,
          image: kind === "private" ? null : g.images?.[0],
          category: g.category,
          members: g.members?.length || 0,
          capacity: g.capacity,
          kind,
        };
      }),
  };
}
// The dark card stays hidden until the grey line's link is tapped; remembered across re-renders.
let pastGroupsRevealed = false;
function pastGroupsShowcase() {
  const { total, members, privateCount, groups } = groupShowcase();
  if (!total) return "";
  const latest = groups.find((g) => g.name);
  // A quiet grey summary line, then a compact dark card: numbers on the left, the folder of past groups on the right.
  // The button opens the folder so its group cards rise out; they are only for show and do not open the groups.
  return `<p class="past-groups-line">
    <span>${icon("shield", 14)} ${t("เคยเปิดบน HarnKhong แล้ว {count} กลุ่ม", { count: total.toLocaleString(locale) })} · ${t("ร่วมหาร {count} คน", { count: members.toLocaleString(locale) })}</span>
    ${latest ? `<span class="past-groups-line-latest">${t("ล่าสุด: {name}", { name: escape(latest.name) })}</span>` : ""}
    <button type="button" class="past-groups-line-link" id="past-groups-line-link" aria-controls="past-groups-card" aria-expanded="${pastGroupsRevealed}">${pastGroupsRevealed ? t("ซ่อนกลุ่มที่จบแล้ว") : t("ดูกลุ่มที่จบแล้ว")}</button>
  </p>
  <section class="past-groups-showcase" id="past-groups-card" aria-labelledby="past-groups-heading"${pastGroupsRevealed ? "" : " hidden"}>
    <div class="past-groups-copy">
      <span class="past-groups-eyebrow">${icon("shield", 14)} ${t("ผลงานที่ผ่านมา")}</span>
      <h2 id="past-groups-heading">${t("กลุ่มที่เคยเปิดบน HarnKhong")}</h2>
      <dl class="past-groups-stats">
        <div><dt>${t("กลุ่มที่เปิดแล้ว")}</dt><dd>${total.toLocaleString(locale)}</dd></div>
        <div><dt>${t("สมาชิกที่ร่วมหาร")}</dt><dd>${members.toLocaleString(locale)}</dd></div>
        ${privateCount ? `<div><dt>${t("กลุ่มส่วนตัว")}</dt><dd>${privateCount.toLocaleString(locale)}</dd></div>` : ""}
      </dl>
      <button type="button" class="past-groups-toggle" id="past-groups-toggle" aria-controls="past-groups-folder" aria-expanded="false">${t("ดูกลุ่มที่จบแล้ว")}</button>
    </div>
    <div class="past-groups-folder" id="past-groups-folder" aria-label="${t("กลุ่มที่ใช้มาแล้ว")}"></div>
  </section>`;
}
// Keep the card's button in step with the folder, whichever of the two was tapped.
function wirePastGroupsToggle(mount) {
  const toggle = document.querySelector("#past-groups-toggle");
  if (!toggle) return;
  const sync = (hit) => {
    const open = hit?.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? t("ซ่อนกลุ่มที่จบแล้ว") : t("ดูกลุ่มที่จบแล้ว");
  };
  toggle.addEventListener("click", () => mount.querySelector(".gf-hit")?.click());
  // The grey line's link shows the card (and opens the folder) or hides it again.
  const lineLink = document.querySelector("#past-groups-line-link");
  const card = document.querySelector("#past-groups-card");
  lineLink?.addEventListener("click", () => {
    pastGroupsRevealed = !pastGroupsRevealed;
    lineLink.setAttribute("aria-expanded", String(pastGroupsRevealed));
    lineLink.textContent = pastGroupsRevealed ? t("ซ่อนกลุ่มที่จบแล้ว") : t("ดูกลุ่มที่จบแล้ว");
    const folderOpen = toggle.getAttribute("aria-expanded") === "true";
    if (pastGroupsRevealed) {
      card.hidden = false;
      // Only scroll as far as needed for the card to sit just above the bottom tab bar.
      requestAnimationFrame(() => {
        const nav = document.querySelector(".bottom-nav");
        const navTop = nav && getComputedStyle(nav).display !== "none" ? nav.getBoundingClientRect().top : window.innerHeight;
        const overflow = card.getBoundingClientRect().bottom + 16 - navTop;
        if (overflow > 0) window.scrollBy({ top: overflow, behavior: "smooth" });
      });
      if (!folderOpen) setTimeout(() => mount.querySelector(".gf-hit")?.click(), 150);
    } else {
      if (folderOpen) mount.querySelector(".gf-hit")?.click();
      card.hidden = true;
    }
  });
  const watch = () => {
    const hit = mount.querySelector(".gf-hit");
    if (!hit) return false;
    new MutationObserver(() => sync(hit)).observe(hit, { attributes: true, attributeFilter: ["aria-expanded"] });
    sync(hit);
    return true;
  };
  if (!watch()) {
    const wait = new MutationObserver(() => watch() && wait.disconnect());
    wait.observe(mount, { childList: true, subtree: true });
  }
}
function mountPastGroupsFolder() {
  const mount = document.querySelector("#past-groups-folder");
  if (!mount) return;
  const { total, groups } = groupShowcase();
  const arts = ["ember", "verdant", "dusk", "glacier", "aurora"];
  const kindLabel = { closed: "จบแล้ว", full: "คนเต็มแล้ว" };
  // The folder puts the last file nearest the glass: newest last.
  const files = groups
    .slice(0, 4)
    .reverse()
    .map((g, index) => ({
      name: g.kind === "private" ? t("กลุ่มส่วนตัว") : g.name,
      meta: g.kind === "private" ? t("{count} คน", { count: g.members }) : `${t(kindLabel[g.kind])} · ${t("{count} คน", { count: g.members })}`,
      ...(g.image && isLocalImage(g.image) ? { image: g.image } : { art: arts[index % arts.length] }),
    }));
  wirePastGroupsToggle(mount);
  whenReactUi(mount, () => {
    pastGroupsFolderRoot = createRoot(mount);
    pastGroupsFolderRoot.render(
      React.createElement(GlassFolder, {
        label: t("กลุ่มที่ใช้มาแล้ว"),
        meta: t("เปิดแล้ว {count} กลุ่ม", { count: total.toLocaleString(locale) }),
        tone: "dark",
        art: "ember",
        labelPlacement: "top-right",
        action: "none",
        files,
        width: window.innerWidth <= 480 ? 140 : window.innerWidth <= 760 ? 190 : window.innerWidth <= 1024 ? 220 : 240,
      }),
    );
  });
}
function legacyProductRoute(id) {
  const product = listing(id);
  if (!product) return notFound();
  if (product.listingType === "secondhand") {
    history.replaceState({}, "", "/");
    return home();
  }
  const mapLat = Number(product.marketCoordinates?.lat),
    mapLng = Number(product.marketCoordinates?.lng);
  const hasMarketCoordinates =
    Number.isFinite(mapLat) &&
    Number.isFinite(mapLng) &&
    Math.abs(mapLat) <= 90 &&
    Math.abs(mapLng) <= 180;
  const locationMap =
    product.area || hasMarketCoordinates
      ? `<section class="secondhand-location-card"><h2>${t("สถานที่ขาย")}</h2>${product.area ? `<p><strong>${t("ตลาดหรือสถานที่ขาย")}:</strong> ${escape(product.area)}</p>` : ""}${product.marketAddress && product.marketAddress !== product.area ? `<p><strong>${t("ที่อยู่โดยประมาณ")}:</strong> ${escape(product.marketAddress)}</p>` : ""}${hasMarketCoordinates ? `<p class="secondhand-location-coordinates">${icon("map-pin", 15)} ${mapLat.toFixed(6)}, ${mapLng.toFixed(6)}</p><a class="secondhand-map-link" href="https://www.openstreetmap.org/?mlat=${encodeURIComponent(mapLat)}&mlon=${encodeURIComponent(mapLng)}#map=19/${encodeURIComponent(mapLat)}/${encodeURIComponent(mapLng)}" target="_blank" rel="noopener noreferrer">${icon("map-pin", 16)} ${t("เปิดตำแหน่งบน OpenStreetMap")}</a><div id="secondhand-detail-map" class="secondhand-location-map" data-lat="${mapLat}" data-lng="${mapLng}" role="application" aria-label="${t("แผนที่ตำแหน่งสินค้า ซูมเข้าออกได้")}"></div>` : `<p class="secondhand-location-map-missing">${t("ผู้ขายยังไม่ได้ปักหมุดบนแผนที่")}</p>`}</section>`
      : "";
  if (product.listingType === "secondhand") {
    const isOwner = !!state.user && state.user.id === product.sellerId;
    const images = product.images || [];
    const contactValue = String(product.contact || "").trim();
    const contactHref = /^[+\d()\s-]+$/.test(contactValue)
      ? `tel:${contactValue.replace(/[^+\d]/g, "")}`
      : `https://line.me/R/ti/p/~${encodeURIComponent(contactValue.replace(/^@/, ""))}`;
    const pickupOptions = [
      "นัดรับ",
      "รับสินค้าเอง",
      "นัดรับและจัดส่ง",
      "รับสินค้าเองหรือจัดส่ง",
    ];
    const shippingOptions = [
      "จัดส่ง",
      "นัดรับและจัดส่ง",
      "รับสินค้าเองหรือจัดส่ง",
    ];
    const supportsPickup = pickupOptions.includes(product.delivery);
    const supportsShipping = shippingOptions.includes(product.delivery);
    const purchaseActions = isOwner
      ? `<div class="secondhand-seller-actions"><button type="button" class="button outline" data-action="secondhand-edit" data-id="${escape(product.id)}">${icon("edit", 18)} ${t("แก้ไขสินค้า")}</button><button type="button" class="button outline danger" data-action="secondhand-delete" data-id="${escape(product.id)}">${icon("trash", 18)} ${t("ลบสินค้า")}</button><button type="button" class="button primary secondhand-boost-button" data-action="secondhand-boost" data-id="${escape(product.id)}">${icon("sparkles", 18)} ${product.boostedUntil && Date.parse(product.boostedUntil) > Date.now() ? t("Boost แล้ว · เหลือ {hours} ชม.", { hours: Math.ceil((Date.parse(product.boostedUntil) - Date.now()) / 3600000) }) : t("Boost ทดลอง 24 ชั่วโมง")}</button></div>`
      : `${supportsPickup ? `<button type="button" class="button outline secondhand-purchase-button" data-action="secondhand-reserve" data-id="${escape(product.id)}">${icon("chat", 18)} ${t("จองสินค้า")}</button>` : ""}${supportsShipping ? `<button type="button" class="button outline secondhand-purchase-button" data-action="secondhand-order" data-id="${escape(product.id)}">${icon("truck", 18)} ${t("สั่งซื้อ")}</button>` : ""}`;
    const galleryMarkup = images.length
      ? `<section class="secondhand-gallery" aria-label="${t("รูปภาพสินค้า")}" data-current="0" data-images="${escape(JSON.stringify(images))}">
      <div class="secondhand-gallery-thumbs">${images
        .slice(0, 3)
        .map(
          (src, index) =>
            `<button type="button" class="secondhand-gallery-thumb ${index === 0 ? "is-active" : ""}" data-action="secondhand-photo" data-index="${index}" aria-label="${t("ดูรูปที่ {number}", { number: index + 1 })}" aria-pressed="${index === 0}"><img src="${src}" alt=""/></button>`,
        )
        .join(
          "",
        )}${images.length > 3 ? `<button type="button" class="secondhand-gallery-more" data-action="secondhand-photo" data-index="3">+${images.length - 3}</button>` : ""}</div>
      <div class="secondhand-listing-hero"><img data-secondhand-main src="${images[0]}" alt="${escape(product.title)}"/>${images.length > 1 ? `<button type="button" class="secondhand-gallery-arrow previous" data-action="secondhand-photo-step" data-direction="-1" aria-label="${t("รูปก่อนหน้า")}">‹</button><button type="button" class="secondhand-gallery-arrow next" data-action="secondhand-photo-step" data-direction="1" aria-label="${t("รูปถัดไป")}">›</button><span class="secondhand-gallery-count" data-secondhand-count>1 / ${images.length}</span>` : ""}<button type="button" class="secondhand-gallery-fullscreen" data-action="secondhand-photo-fullscreen" aria-label="${t("ขยายรูป")}">⛶</button></div>
    </section>`
      : `<div class="secondhand-listing-hero empty">${art(product)}</div>`;
    return `<div class="secondhand-listing-page">${a("/marketplace/secondhand", `← ${t("กลับไปตลาดมือสอง")}`, "listing-back-link")}<div class="secondhand-listing-layout"><main>${galleryMarkup}<section class="secondhand-listing-description"><h2>${icon("copy", 20)} ${t("รายละเอียดสินค้า")}</h2><h3>${escape(product.title)}</h3><p>${escape(product.description || "—")}</p></section></main><aside class="secondhand-listing-aside"><section class="secondhand-listing-summary"><span class="listing-preview-category">${t("ของมือสอง")}</span><div class="secondhand-summary-title"><h1>${escape(product.title)}</h1><button type="button" class="secondhand-share-button" data-action="share-listing" aria-label="${t("แชร์ประกาศ")}">${icon("link", 19)}</button></div><strong class="secondhand-price">${money(product.price)}</strong><div class="secondhand-purchase-actions">${purchaseActions}</div>${isOwner ? "" : `<div class="secondhand-contact-actions"><a class="button primary" href="${escape(contactHref)}" target="${contactHref.startsWith("https:") ? "_blank" : "_self"}" rel="noopener noreferrer">${icon("chat", 18)} ${t("ติดต่อผู้ขาย")}</a></div>`}<div class="secondhand-seller-card"><span class="secondhand-seller-avatar">${escape((product.sellerName || seller(product.sellerId).name || "U").slice(0, 1).toUpperCase())}</span><span><strong>${escape(product.sellerName || seller(product.sellerId).name)}</strong><small>${t("ผู้ขาย")}</small></span><span class="secondhand-seller-chevron">›</span></div></section><section class="secondhand-info-card"><h2>${icon("package", 20)} ${t("ข้อมูลสินค้า")}</h2><dl class="secondhand-product-facts"><div><dt>${t("ประเภทสินค้า")}</dt><dd>${escape(t(product.category))}</dd></div><div><dt>${t("สภาพสินค้า")}</dt><dd>${escape(t(product.condition))}</dd></div><div><dt>${t("จำนวน")}</dt><dd>${t("{count} ชิ้น", { count: product.quantity || 1 })}</dd></div><div><dt>${t("วิธีรับสินค้า")}</dt><dd>${escape(t(product.delivery))}</dd></div></dl></section>${locationMap}</aside></div></div>`;
  }
  const groups = state.groups.filter(
    (g) =>
      g.listingId === id &&
      g.status !== "cancelled" &&
      (g.visibility === "public" || g.members.includes(state.user?.id)),
  );
  const target =
    groups.find((g) => !g.orderId && !groupFull(g)) ||
    groups[0];
  if (target) {
    history.replaceState({}, "", `/groups/${target.id}`);
    return groupPage(target.id);
  }
  return `<div class="empty"><h1>${t("ยังไม่มีกลุ่มสำหรับรายการนี้")}</h1><p>${t("เลือกกลุ่มที่เปิดรับอยู่จากหน้าสำรวจได้เลย")}</p>${a("/explore", t("สำรวจกลุ่ม"), "button primary")}</div>`;
}
/** Unit groups: everyone's share once the open parts are sold (to one more buyer). */
function unitProjection(g) {
  const open = openUnits(g);
  if (!open) return shares(g);
  return unitShares(g.costs, g.capacity, [...g.members, "__rest__"], g.ownerId, { ...g.units, __rest__: open });
}
/** "2 ส่วน" chip for unit groups. */
const unitsLabel = (g, id) => (saleMode(g) ? t("{count} ชิ้น", { count: unitsOf(g, id) }) : unitMode(g) ? t("{count} ส่วน", { count: unitsOf(g, id) }) : "");
/** What someone pays if they join now: a fixed seat for seat-priced groups, the old average otherwise. */
function joinEstimate(g, units = 1) {
  if (unitMode(g))
    return openUnits(g)
      ? unitJoinPrice(g, Math.max(1, Math.min(units, openUnits(g))))
      : Math.ceil(g.costs.product / g.capacity) + g.costs.delivery; // full: the list price of one part
  if (g.costs?.mode === SEAT_MODE) return seatPrice(g.costs, g.capacity, Math.min(g.members.length, g.capacity - 1));
  const count = Math.min(g.capacity, g.members.length + 1);
  return Math.ceil(totalCost(g.costs, count) / count);
}
const cycleStatusLabel = {
  awaiting_confirmation: "รอสมาชิกโอนรอบนี้",
  confirmed: "รอสลิปผ่านครบ",
  paid: "ชำระครบแล้ว",
  closed: "ปิดรอบแล้ว",
};
const cyclePaymentLabel = {
  reported: "แจ้งโอนแล้ว รอแอดมินตรวจ",
  verified: "ชำระแล้ว",
  rejected: "สลิปไม่ผ่าน กรุณาแนบใหม่",
};
const shortDate = (value) =>
  new Date(value).toLocaleDateString(locale === "en" ? "en-GB" : "th-TH", { day: "numeric", month: "short", year: "numeric" });

/** Summary card and cycle panel for a monthly group: one confirmation per month, amounts locked per cycle. */
function monthlyGroupView(g, id, { isMember, isOwner, full, locked, estimate, p }) {
  const me = state.user?.id, cycle = currentCycle(g), inCycle = Boolean(cycle && cycle.members.includes(me));
  const open = Boolean(cycle) && cycle.status !== "closed" && !g.closedAt;
  const shippedAt = cycle ? groupShipment(g, cycle.number) : null, payers = cyclePayers(cycle).filter((userId) => g.members.includes(userId) || ["reported", "verified"].includes(cycle.payments[userId]));
  const paid = payers.filter((userId) => cycle.payments[userId] === "verified");
  let at = 1, label = t("ราคาต่อที่นั่งต่อเดือน"), amount = estimate, body = "";
  if (isOwner && cycle) {
    const payout = ownerPayout(payers.map((userId) => cycle.amounts[userId]), { waived: Boolean(myFeeWaiverUntil()) });
    at = !payers.length ? 1 : cycleReleased(cycle) ? 5 : shippedAt ? 4 : paid.length === payers.length ? 3 : 2;
    label = t("คุณจะได้รับรอบนี้");
    amount = payout.net;
    const rows = [[t("สมาชิกโอนรวม"), money(payout.gross)], [myFeeWaiverUntil() ? t("ค่าคอม 2% (ยกเว้นด้วยโค้ดพิเศษ)") : t("ค่าคอมแพลตฟอร์ม 2%"), `−${money(payout.commission)}`], [t("ส่วนของคุณเอง (ไม่ต้องโอน)"), money(cycle.amounts[me])]];
    body = `<details class="steps-breakdown"><summary>${t("ดูรายละเอียดยอด")}</summary><dl class="payout-rows">${rows.map(([name, value]) => `<div><dt><span>${name}</span></dt><dd>${value}</dd></div>`).join("")}</dl></details>${payoutAccountReminder()}`;
    if (!open) body += "";
    else if (!supabaseConfigured && inCycle && !cycle.confirmations[me]) body += softBox({ title: t("ยืนยันยอดเพื่อเริ่มรอบนี้"), note: t("คุณไม่ต้องโอน") }) + stepButton(t("ยืนยันยอดรอบนี้"), `data-action="confirm-cycle" data-id="${escape(id)}" data-cycle="${cycle.number}"`);
    else if (emptiedInLastRound(g)) body += "";
    else if (!payers.length) body += softBox({ title: t("รอบนี้ยังไม่มีสมาชิกต้องโอน"), note: t("คนที่เข้าใหม่เริ่มจ่ายรอบหน้า") });
    else {
      body += ownerDelivery(g, id, { cycle, payers, paid, shippedAt });
    }
    body += payoutsReceivedList(g);
  } else if (isOwner) {
    body = softBox({ title: t("ยังไม่เริ่มรอบแรก"), note: t("เริ่มแล้วสมาชิกจะโอนและแนบสลิป") }) + (g.closedAt ? "" : stepButton(t("เริ่มรอบแรก"), `data-action="start-cycle" data-id="${escape(id)}"`));
  } else if (!isMember) {
    body = !full && !locked && !joinsOver(g) ? a(joinHref(id), `<span>${t("เข้าร่วมกลุ่ม")}</span><span class="btn-arrow">${icon("arrow", 18)}</span>`, "button primary full summary-action-btn") : softBox({ title: t("กลุ่มนี้ยังไม่เปิดรับสมาชิกใหม่") });
  } else if (!cycle) body = softBox({ title: t("รอหัวกลุ่มเริ่มรอบแรก"), note: t("เริ่มแล้วค่อยโอน") });
  else if (!inCycle) body = waitsForNextCycle(g, me) ? softBox({ icon: "clock", title: t("เริ่มจ่ายรอบหน้า"), note: t("คุณเข้าร่วมระหว่างรอบ เริ่มจ่ายรอบถัดไปวันที่ {date}", { date: shortDate(cycle.end) }) }) : "";
  else {
    const payment = cycle.payments[me];
    label = t("ยอดของคุณเดือนนี้");
    amount = cycle.amounts[me];
    at = 2;
    if (payment === "verified") {
      at = receiptDone(receiptState({ received: Boolean(cycle.receipts?.[me]), shippedAt, dispute: myDispute(g, cycle.number) })) ? 5 : shippedAt || g.parcels?.[cycle.number]?.[me] ? 4 : 3;
      body = receiptStep(g, id, cycle);
    } else if (payment === "reported") body = softBox({ icon: "clock", title: t("กำลังตรวจสลิป"), note: t("แอดมินตรวจแล้วจะแจ้งเตือนคุณ") });
    else if (open) body = (payment === "rejected" ? "" : dueNotice(g)) + slipStep(g, id, amount, payment === "rejected" ? { rejection_note: cycle.rejections?.[me] } : null, cycle);
  }
  const period = cycle
    ? t("รอบที่ {number}: {start} ถึง {end}", { number: cycle.number, start: shortDate(cycle.start), end: shortDate(cycle.end) }) + (g.payDay ? ` · ${t("จ่ายทุกวันที่ {day}", { day: g.payDay })}` : "")
    : g.payDay ? t("จ่ายทุกวันที่ {day} ของเดือน เริ่มนับเมื่อเจ้าของกลุ่มเริ่มรอบแรก", { day: g.payDay }) : t("จ่ายรายเดือน เริ่มนับเมื่อเจ้าของกลุ่มเริ่มรอบแรก");
  const past = (g.cycles || []).slice(0, -1).reverse().slice(0, 6)
    .map((x) => `<li><span>${t("รอบที่ {number}", { number: x.number })}</span><span>${shortDate(x.start)} – ${shortDate(x.end)}</span><b>${t(cycleStatusLabel[x.closedFrom] || "ปิดรอบแล้ว")}</b></li>`).join("");
  const log = isMember ? cycleHistoryList(g) + (past ? `<div class="cycle-history"><ul>${past}</ul></div>` : "") : "";
  const over = g.closedAt || (isMember && !isOwner && monthlyEnded(g));
  return `<div class="summary-card steps-card">${groupStepBar(groupStepLabels(g, p), at)}<small>${label}</small><strong>${money(amount)}</strong><p>${period}</p>
    <div class="summary-actions">${body}
      ${isMember ? nextCycleBox(g) : ""}
      ${isMember && !isOwner && g.lastCycle && !g.closedAt ? softBox({ tone: "amber", title: t("รอบที่ {number} เป็นรอบสุดท้าย", { number: g.lastCycle }), note: t("ผู้จัดกลุ่มจะจบกลุ่มหลังรอบนี้ ไม่มีการเก็บเงินรอบถัดไป") }) : ""}
      ${over ? softBox({ tone: "green", icon: "check", title: g.closedAt ? t("กลุ่มนี้ปิดแล้ว") : t("กลุ่มนี้จบแล้ว"), note: t("ไม่มีการเก็บเงินเพิ่ม ข้อมูลเก็บไว้เป็นประวัติ"), action: isMember && !isOwner ? hideGroupButton(g) : "" }) : ""}
      ${isMember && !inHistory(g) ? a(`/groups/${id}/chat`, `<span class="summary-btn-left">${icon("chat", 19)} <span>${t("แชทกลุ่ม")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span>`, "button outline full summary-action-btn") : ""}
      ${isOwner ? `<button class="button outline full summary-action-btn" data-action="edit-group" data-id="${escape(id)}"><span class="summary-btn-left">${icon("edit", 19)} <span>${t("แก้ไขกลุ่ม")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span></button><button class="button outline full summary-action-btn" data-action="copy-link" data-id="${escape(id)}"><span class="summary-btn-left">${icon("link", 18)} <span>${t("คัดลอกลิงก์เชิญ")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span></button>${monthlyEndControls(g)}` : ""}
      ${isMember && !isOwner ? `<button class="button danger-soft full summary-action-btn" data-action="leave" data-id="${escape(id)}"><span class="summary-btn-left">${icon("back", 19)} <span>${t("ออกจากกลุ่ม")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span></button>` : ""}
      ${isOwner && !cycle && !g.closedAt && g.members.length <= 1 ? `<button class="button danger-soft full summary-action-btn" data-action="open-delete-group" data-id="${escape(id)}"><span class="summary-btn-left">${icon("trash", 18)} <span>${t("ลบห้อง")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span></button>` : ""}
    </div>${log ? `<details class="steps-breakdown steps-log"><summary>${t("รอบที่ผ่านมา")}</summary>${log}</details>` : ""}</div>`;
}
function paymentQr() {
  return `<figure class="cycle-qr"><img src="/images/bank-payment-qr.webp" alt="${t("QR บัญชีรับชำระเงิน")}" width="180" height="180" loading="lazy"/><figcaption>${t("สแกนเพื่อโอน แล้วแนบสลิป")}</figcaption></figure>`;
}

/** "Pay by ..." line for this group, red on the due day; nothing once paid. */
function dueNotice(g) {
  const reminder = paymentReminders([g], state.user?.id)[0];
  if (!reminder) return "";
  const copy = reminderCopy(reminder);
  return `<p class="due-notice tone-${copy.tone}" role="${copy.tone === "urgent" ? "alert" : "status"}">${icon(copy.tone === "urgent" ? "alert-circle" : "clock", 18)}<span><b>${copy.title}</b> ${t("ครบกำหนด {date}", { date: shortDate(reminder.dueAt) })}</span></p>`;
}
/**
 * The payout card for a seller or group owner: what they will receive, the breakdown, a payout
 * account reminder and where the money is in the three steps (buyer pays, receipt, transfer).
 */
function payoutCard({ heading, heroLabel, net, rows, step, actions = "", extra = "", split = false }) {
  const steps = [["cart", split ? "สมาชิกชำระเงิน" : "ผู้ซื้อชำระเงิน"], ["check", "ยืนยันได้รับของ"], ["bank", "โอนเงินให้คุณ"]];
  const accountMissing = !myPayoutAccount();
  return `<div class="summary-card payout-card">
    <h2 class="payout-card-title">${heading}</h2>
    <div class="payout-hero"><div><small>${heroLabel} <span class="payout-hint" title="${t("หลังหักค่าคอม 2% ที่ตัวกลางเก็บจากแต่ละยอด")}">${icon("info", 16)}</span></small><strong>${money(net)}</strong></div><span class="payout-hero-icon">${icon("wallet", 46)}</span></div>
    <div class="payout-box"><h3>${t("รายละเอียด")}</h3><dl class="payout-rows">${rows.map(({ icon: iconName, label, value, tone = "" }) => `<div class="${tone}"><dt>${icon(iconName, 20)}<span>${label}</span></dt><dd>${value}</dd></div>`).join("")}</dl></div>
    ${accountMissing ? a("/profile#payout-account", `<span class="payout-warn-icon">${icon("alert-circle", 26)}</span><span><b>${t("ยังไม่มีบัญชีรับเงิน")}</b><small>${split ? t("เพิ่มบัญชีเพื่อรับโอนเงินจากกลุ่ม") : t("เพิ่มบัญชีเพื่อรับโอนยอดขาย")}</small></span>${icon("chevron", 20)}`, "payout-warning") : ""}
    ${extra}
    <div class="payout-box payout-steps-box"><h3>${icon("bank", 20)} ${t("การรับเงิน")}</h3><ol class="payout-steps">${steps.map(([iconName, label], i) => `<li class="${i < step ? "is-done" : i === step ? "is-current" : ""}"><span>${icon(iconName, 22)}</span><small>${t(label)}</small></li>`).join("")}</ol><p>${icon("info", 16)} ${split ? t("หากสมาชิกไม่แจ้งปัญหาใน {days} วันหลังส่งของ ระบบจะยืนยันรับของอัตโนมัติ", { days: AUTO_RECEIPT_DAYS }) : t("หากผู้ซื้อไม่แจ้งปัญหาใน {days} วัน ระบบจะยืนยันรับของอัตโนมัติ", { days: AUTO_RECEIPT_DAYS })}</p></div>
    ${actions}
  </div>`;
}
/** Simple tinted box: a bold title, label/amount rows and an optional note (the payout card style). */
const softBox = ({ tone = "blue", title: heading, rows = [], note = "", icon: iconName = "", action = "" }) =>
  `<div class="soft-box tone-${tone}">${heading ? `<strong>${iconName ? icon(iconName, 17) + " " : ""}${heading}</strong>` : ""}${rows.length ? `<ul>${rows.map(([label, value]) => `<li><span>${label}</span><b>${value}</b></li>`).join("")}</ul>` : ""}${note ? `<small>${note}</small>` : ""}${action}</div>`;
/** A button that sits inside a soft box (one box instead of a box plus a separate button). */
const boxButton = (label, attrs, subtle = false) =>
  `<button type="button" class="soft-box-action ${subtle ? "is-subtle" : ""}" ${attrs}><span>${label}</span>${subtle ? "" : icon("arrow", 17)}</button>`;
/** "Next month" box for a monthly group: when it starts, what I'll owe and why it changed. */
function nextCycleBox(g) {
  const f = nextCycleForecast(g, state.user?.id);
  if (!f) return "";
  const when = g.payDay ? t("ครบกำหนด {date}", { date: shortDate(f.startsAt) }) : t("เริ่มรอบ {date}", { date: shortDate(f.startsAt) });
  const heading = t("รอบถัดไป · รอบที่ {number}", { number: f.number });
  if (f.owner) return softBox({ title: heading, rows: [[when, ""]] });
  const why = f.reasons.map((r) => r.kind === "joined" ? t("มีสมาชิกเข้าใหม่ {count} คน", { count: r.count }) : r.kind === "left" ? t("มีสมาชิกออก {count} คน", { count: r.count }) : t("ผู้จัดกลุ่มเปลี่ยนราคาหรือค่าส่ง")).join(" · ");
  const note = f.changed
    ? `${t("ยอดเปลี่ยนจาก {from} เป็น {to}", { from: money(f.previous), to: money(f.amount) })}${why ? ` · ${why}` : ""}`
    : f.previous === null ? t("รอบแรกของคุณ") : t("ยอดเท่าเดือนนี้");
  return softBox({ tone: f.changed ? "amber" : "blue", title: heading, rows: [[when, money(f.amount)]], note });
}
/** Closed by the owner, or hidden from my own list. */
const hiddenForMe = (g) => (supabaseConfigured ? Boolean(g.hiddenForMe) : Boolean(state.hiddenGroups?.[state.user?.id]?.includes(g.id)));
const inHistory = (g) => Boolean(g.closedAt) || hiddenForMe(g);
/** Owner: close a finished group (records stay; it leaves every list). */
function closeGroupBox(g, extra = "") {
  if (g.closedAt) return softBox({ tone: "green", icon: "check", title: t("ปิดกลุ่มแล้ว"), note: t("กลุ่มย้ายไปที่ประวัติ ข้อมูลเงินและสลิปยังเก็บไว้ครบ") });
  const received = supabaseConfigured && g.billing !== "monthly" && everyoneReceived(g);
  return softBox({ tone: "green", icon: "check", title: emptiedInLastRound(g) ? t("ไม่มีสมาชิกแล้ว ปิดกลุ่มได้เลย") : received ? isAppGroup(g) ? t("ทุกคนใช้งานได้แล้ว ปิดกลุ่มได้เลย") : t("ทุกคนได้รับของแล้ว ปิดกลุ่มได้เลย") : t("กลุ่มนี้เสร็จแล้วใช่ไหม?"), note: paysHost(g) ? t("ปิดแล้วกลุ่มจะออกจากรายการของสมาชิกทุกคนและแชตจะปิด") : t("ปิดแล้วกลุ่มจะออกจากรายการของสมาชิกทุกคนและแชตจะปิด เงินที่ยังไม่ได้รับ แอดมินจะโอนให้ตามปกติ"), action: boxButton(t("ปิดกลุ่ม"), `data-action="close-group" data-id="${escape(g.id)}"`) + extra });
}
/** Member: the group is over for me, offer to hide it from my list. */
function hideGroupButton(g) {
  return hiddenForMe(g)
    ? boxButton(t("แสดงในรายการของฉันอีกครั้ง"), `data-action="unhide-group" data-id="${escape(g.id)}"`, true)
    : boxButton(t("ซ่อนจากรายการของฉัน"), `data-action="hide-group" data-id="${escape(g.id)}"`);
}
/** Closed, or in its last monthly round: nobody new can join. */
const joinsOver = (g) => Boolean(g.closedAt) || inLastRound(g);
/** Last round: why a member cannot be removed yet ("" when they can). Their money must be settled first. */
function kickWait(g, memberId) {
  const cycle = currentCycle(g), payment = cycle?.payments[memberId];
  if (!supabaseConfigured || !inLastRound(g) || cycle.status === "closed") return "";
  if (payment === "reported") return "slip";
  if (payment !== "verified") return "";
  const dispute = (g.disputes || []).find((d) => d.user_id === memberId && String(d.cycle) === String(cycle.number));
  const rs = receiptState({ received: Boolean(cycle.receipts?.[memberId]), shippedAt: groupShipment(g, cycle.number), dispute });
  return receiptDone(rs) || rs === "refunded" ? "" : "receipt";
}
const kickableMembers = (g) => g.members.filter((memberId) => memberId !== g.ownerId && !kickWait(g, memberId));
/** Monthly owner: choose the last cycle, or close once it has ended or everyone has been removed. */
function monthlyEndControls(g) {
  const cycle = currentCycle(g);
  if (!cycle || g.closedAt) return "";
  if (monthlyEnded(g)) return closeGroupBox(g);
  if (g.lastCycle) {
    const undo = boxButton(t("ยกเลิก · ต่ออายุตามปกติ"), `data-action="end-after-cycle" data-id="${escape(g.id)}" data-cycle=""`, true);
    if (emptiedInLastRound(g)) return closeGroupBox(g, undo);
    const ready = kickableMembers(g).length, waiting = g.members.length - 1 - ready;
    const note = waiting ? (isAppGroup(g) ? t("อีก {count} คนยังเตะไม่ได้ ต้องรอสลิปผ่านและยืนยันว่าใช้งานได้ก่อน", { count: waiting }) : t("อีก {count} คนยังเตะไม่ได้ ต้องรอสลิปผ่านและยืนยันว่าได้ของก่อน", { count: waiting })) : t("เตะทุกคนออกแล้วปิดกลุ่มได้เลย ไม่ต้องรอจบรอบ");
    return softBox({ tone: "amber", title: t("รอบที่ {number} เป็นรอบสุดท้าย", { number: g.lastCycle }), note, action: (ready ? boxButton(waiting ? t("เตะออก {count} คน", { count: ready }) : t("เตะทุกคนออก"), `data-action="kick-all" data-id="${escape(g.id)}"`) : "") + undo });
  }
  return `<button class="button outline full summary-action-btn" data-action="end-after-cycle" data-id="${escape(g.id)}" data-cycle="${cycle.number}"><span class="summary-btn-left">${icon("clock", 18)} <span>${t("จบกลุ่มหลังรอบนี้ (รอบที่ {number})", { number: cycle.number })}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span></button>`;
}
/** Suggestions after someone finished paying for a one-time group. */
function recommendSection(g) {
  const picks = recommendGroups(state.groups, g, state.user?.id, 3).filter((x) => listing(x.listingId));
  const row = (x) => {
    const open = Math.max(0, x.capacity - x.members.length);
    const category = x.category || listing(x.listingId)?.category || "";
    return a(`/groups/${x.id}`, `<span class="recommend-name"><b>${escape(x.name)}</b><small>${escape(t(category))} · ${t("ว่าง {count} ที่", { count: open })}</small></span><span class="recommend-price"><b>${money(joinEstimate(x))}</b><small>${t("/คน")}</small></span>${icon("arrow", 16)}`, "recommend-row");
  };
  return `<section class="recommend-section" aria-labelledby="recommend-heading"><small>${t("จ่ายเรียบร้อยแล้ว")}</small><h2 id="recommend-heading">${t("กลุ่มที่คุณอาจสนใจ")}</h2>${picks.length ? `<div class="recommend-list">${picks.map(row).join("")}</div>` : `<p class="recommend-empty">${t("ยังไม่มีกลุ่มที่เปิดรับตอนนี้ ลองเปิดกลุ่มเองดูไหม?")}</p>`}${a("/groups/create", `<span class="summary-btn-left">${icon("plus", 18)} <span>${t("เปิดกลุ่มแบบนี้เอง")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span>`, "button outline full summary-action-btn")}</section>`;
}
/** Cycle changes in the last few days (older ones are deleted). */
function cycleHistoryList(g) {
  const entries = recentCycleHistory(g.cycleHistory);
  if (!entries.length) return "";
  return `<div class="cycle-feed"><h3>${t("ความเคลื่อนไหวของรอบ ({days} วันล่าสุด)", { days: HISTORY_KEEP_DAYS })}</h3><ol>${entries
    .map((entry) => `<li><span>${t(CYCLE_EVENT_TEXT[entry.event] || "รอบชำระมีการเปลี่ยนแปลง", { number: entry.cycle })}</span><time>${escape(dateTime(entry.at))}</time></li>`)
    .join("")}</ol></div>`;
}
function groupPage(id) {
  let g = group(id);
  if (g && !supabaseConfigured && g.billing === "monthly") {
    // Demo mode rolls ended months on view, the way the database does on sync.
    const rolled = rollCycles(g);
    if (rolled !== g) updateGroup((g = rolled));
  }
  if (!g) {
    if (
      supabaseConfigured &&
      new URLSearchParams(location.search).has("invite")
    ) {
      if (state.user)
        return `<div class="empty"><h1>${t("คำเชิญไม่ถูกต้องหรือหมดอายุ")}</h1>${a("/explore", t("สำรวจกลุ่ม"), "button outline")}</div>`;
      sessionStorage.setItem(
        "harn-return",
        location.pathname + location.search,
      );
      return authRequiredView(
        t("คำเชิญเข้าร่วมกลุ่ม"),
        t("เข้าสู่ระบบเพื่อดูรายละเอียดและเข้าร่วมกลุ่มจากลิงก์เชิญ"),
      );
    }
    return notFound();
  }
  const p = listing(g.listingId);
  if (!p) return notFound();
  if (saleMode(g)) return salePage(g, p, id);
  const groupDetails = g.details || g;
  const groupCategory = g.category || p.category;
  const groupCategories = g.categories?.length ? g.categories : [groupCategory];
  const seatMode = seatPriced(g.costs);
  const units = unitMode(g);
  const monthly = g.billing === "monthly";
  const costs = costBreakdown(g.costs, units ? unitHolders(g).length : seatMode ? g.capacity : g.members.length);
  const sum = costs.total;
  const alloc = shares(g);
  const me = state.user?.id;
  const isMember = g.members.includes(me);
  const isOwner = g.ownerId === me;
  // Seat-priced groups: the owner never transfers; they receive the members' payments minus 2%.
  const ownerSeat = seatMode && isOwner;
  // What the owner gets once every other seat is filled and paid, minus 2% unless the promo waives it.
  const projected = ownerSeat && units ? unitProjection(g) : null;
  const payout = ownerSeat
    ? ownerPayout(
        units
          ? Object.entries(projected).filter(([memberId]) => memberId !== g.ownerId).map(([, amount]) => amount)
          : Array.from({ length: g.capacity - 1 }, (_, i) => seatPrice(g.costs, g.capacity, i + 1)),
        { waived: Boolean(myFeeWaiverUntil()) },
      )
    : null;
  const ownSeatShare = ownerSeat ? units ? projected[g.ownerId] : seatPrice(g.costs, g.capacity, 0) : 0;
  const locked = !!g.orderId;
  const full = groupFull(g);
  const approved = g.approvals[me] === g.revision;
  const adminApproved = g.adminApprovedRevision === g.revision;
  const remaining = openUnits(g);
  const estimateCount = g.members.length + (isMember || full ? 0 : 1);
  const estimate = seatMode ? joinEstimate(g) : Math.ceil(totalCost(g.costs, estimateCount) / estimateCount);
  const allMembersApproved = full && g.members.every((memberId) => g.approvals[memberId] === g.revision);
  const cycle = monthly ? currentCycle(g) : null;
  const status = monthly
    ? !cycle
      ? t("รวบรวมสมาชิก ยังไม่เริ่มรอบแรก")
      : t(cycleStatusLabel[cycle.status] || "รอสมาชิกโอนรอบนี้")
    : locked
    ? t("ปิดรับสมาชิก")
    : !full
      ? t("กำลังเปิดรับสมาชิก")
      : meetsFirst(g, p)
        ? g.meetup ? t("นัดรับแล้ว") : t("สมาชิกครบ รอนัดรับ")
      : allApproved(g)
        ? supabaseConfigured ? t("ยอดกลุ่มพร้อมแล้ว") : t("พร้อมสรุปคำสั่งซื้อ")
        : allMembersApproved
          ? t("รอแอดมินอนุมัติยอดกลุ่ม")
          : t("รอสมาชิกยืนยันยอด");
  const paymentReport = g.paymentReport;
  const hasCurrentPaymentReport = paymentReport && Number(paymentReport.revision) === Number(g.revision);
  // Finished paying (demo: the group is confirmed): suggest other groups to join next.
  const paidUp = isMember && !isOwner && (supabaseConfigured ? paymentReport?.status === "verified" || (meetsFirst(g, p) && g.myReceipt) : allApproved(g));
  // My part is over: I have the goods (or the group was closed). Demo: the group is confirmed.
  const myPartDone = paidUp && (Boolean(g.closedAt) || (supabaseConfigured ? receiptDone(receiptState({ received: g.myReceipt, shippedAt: groupShipment(g), dispute: myDispute(g) })) : true));
  const actions = `
    ${isMember && !inHistory(g) ? a(`/groups/${id}/chat`, `<span class="summary-btn-left">${icon("chat", 19)} <span>${t("แชทกลุ่ม")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span>`, "button outline full summary-action-btn") : ""}
    ${isMember && !isOwner && !locked && !g.myReceipt && !(hasCurrentPaymentReport && ["reported", "verified"].includes(paymentReport.status)) ? `<button class="button subtle full summary-action-btn" data-action="leave" data-id="${id}"><span class="summary-btn-left">${icon("back", 19)} <span>${t("ออกจากกลุ่ม")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span></button>` : ""}
    ${isOwner && !locked ? `<button class="button outline full summary-action-btn" data-action="edit-group" data-id="${id}"><span class="summary-btn-left">${icon("edit", 19)} <span>${t("แก้ไขกลุ่ม")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span></button>` : ""}
    ${isOwner && !locked ? `<button class="button outline full summary-action-btn" data-action="copy-link" data-id="${id}"><span class="summary-btn-left">${icon("link", 18)} <span>${t("คัดลอกลิงก์เชิญ")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span></button>` : ""}
    ${isOwner && !locked && !g.closedAt && g.members.length <= 1 ? `<button class="button danger-soft full summary-action-btn" data-action="open-delete-group" data-id="${id}"><span class="summary-btn-left">${icon("trash", 18)} <span>${t("ลบห้อง")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span></button>` : ""}
    ${locked ? `<div class="summary-info-box"><span class="info-icon">${icon("info", 22)}</span><span class="info-divider"></span><span>${t("กลุ่มถูกล็อกตามยอดคำสั่งซื้อเดโมแล้ว")}</span></div>` : ""}
    ${isMember && !supabaseConfigured ? a(`/orders/${id}`, `<span class="summary-btn-left">${icon("calc", 19)} <span>${t("ดูสรุปคำสั่งซื้อเดโม")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span>`, "button subtle full summary-action-btn") : ""}
  `;
  if (monthly) {
    return groupPageLayout({ g, p, id, groupDetails, groupCategory, groupCategories, status, full, remaining, isMember, isOwner, locked, costs, sum, seatMode, monthly,
      summaryCard: monthlyGroupView(g, id, { isMember, isOwner, full, locked, estimate, p }), paymentSection: "", paymentStatusCard: "", alloc, me, adminApproved });
  }
  const direct = paysHost(g, p);
  const summaryCard = ownerSeat
    ? ownerStepsCard(g, p, id, {
        full, locked, remaining, approved, net: direct ? payout.gross : payout.net, actions,
        rows: direct ? [] : [
          { icon: "users", label: units ? t("สมาชิกโอนรวม ({count} ส่วน)", { count: g.capacity - unitsOf(g, g.ownerId) }) : t("สมาชิกโอนรวม ({count} ที่นั่ง)", { count: g.capacity - 1 }), value: money(payout.gross) },
          { icon: "percent", label: myFeeWaiverUntil() ? t("ค่าคอม 2% (ยกเว้นด้วยโค้ดพิเศษ)") : t("ค่าคอมมิชชั่น (2%)"), value: `−${money(payout.commission)}`, tone: "is-minus" },
          { icon: "wallet", label: t("ยอดสุทธิที่ได้รับ"), value: money(payout.net), tone: "is-total" },
          ...(units && !unitsOf(g, g.ownerId) ? [] : [{ icon: "tag", label: t("ส่วนของคุณเอง (ไม่ต้องโอน)"), value: money(ownSeatShare) }]),
        ],
      })
    : memberStepsCard(g, p, id, { isMember, isOwner, full, locked, remaining, seatMode, amount: isMember ? alloc[me] : estimate, report: hasCurrentPaymentReport ? paymentReport : null, actions });
  return groupPageLayout({ g, p, id, groupDetails, groupCategory, groupCategories, status, full, remaining, isMember, isOwner, locked, costs, sum, seatMode, monthly,
    summaryCard, paymentSection: (paidUp ? recommendSection(g) + (myPartDone ? `<div class="finished-member">${softBox({ tone: "green", icon: "check", title: g.closedAt ? t("กลุ่มนี้ปิดแล้ว") : t("ส่วนของคุณเสร็จเรียบร้อย"), note: t("ซ่อนกลุ่มนี้จากรายการของคุณได้ ข้อมูลยังดูได้ในประวัติ"), action: hideGroupButton(g) })}</div>` : "") : ""), paymentStatusCard: "", alloc, me, adminApproved });
}
/** The slip picked on the group page, kept here because a background refresh redraws the page. */
let slipDraft = null;
const draftSlip = (id, revision) => slipDraft?.key === `${state.user?.id}:${id}:${revision}` ? slipDraft : null;
const receivedLabel = (app) => `<span class="summary-btn-left">${icon("check", 20)} <span>${app ? t("ใช้งานได้แล้ว") : t("ได้ของแล้ว")}</span></span>`;
const stepButton = (label, attrs, kind = "primary") => `<button type="button" class="button ${kind} full summary-action-btn" ${attrs}><span>${label}</span></button>`;
const groupStepBar = (labels, at) => `<ol class="group-steps">${labels.map((label, i) => `<li class="${i + 1 < at ? "is-done" : i + 1 === at ? "is-current" : ""}"${i + 1 === at ? ' aria-current="step"' : ""}><i>${i + 1 < at ? "✓" : i + 1}</i><span>${label}</span></li>`).join("")}</ol>`;
/** How the item reaches members. App groups made with an old delivery choice still count as digital. */
const APP_CATEGORIES = ["แอปพลิเคชันและเว็บไซต์", "สินค้าดิจิทัล"];
const handoverMethod = (g, p = listing(g.listingId)) => p?.productDetails?.type === "digital" || APP_CATEGORIES.includes(g.category || p?.category) ? "digital" : (g.details || g).deliveryMethod;
/** Apps and subscriptions: nothing is shipped or picked up, the host gives access and members use it. */
const isAppGroup = (g, p) => handoverMethod(g, p) === "digital";
/** One-time pickup groups: members meet the host and pay in person, nothing goes through the platform. */
const meetsFirst = (g, p) => supabaseConfigured && g.billing !== "monthly" && seatPriced(g.costs) && !saleMode(g) && handoverMethod(g, p) === "pickup";
/** Pickup group where no slip has gone through the platform: no escrow, no commission, no payout. */
const paysHost = (g, p) => meetsFirst(g, p) && !Object.values(g.memberSlips || {}).some((status) => status === "reported" || status === "verified");
const groupStepLabels = (g, p) => {
  if (meetsFirst(g, p)) return [t("เข้าร่วม"), t("นัดรับของ"), t("ได้ของแล้ว")];
  const method = handoverMethod(g, p);
  const handover = method === "digital" ? t("ให้สิทธิ์") : method === "ship_separately" ? t("ส่งของ") : t("นัดรับ");
  return [t("เข้าร่วม"), t("แนบสลิป"), handover, method === "digital" ? t("ใช้งานได้แล้ว") : t("ได้ของแล้ว")];
};
/** QR, slip, confirm. The same account and the same admin review as before. */
function slipStep(g, id, amount, rejected, cycle = null) {
  const round = cycle ? `c${cycle.number}` : g.revision, draft = draftSlip(id, round), addr = state.user?.address;
  const shipTo = handoverMethod(g) !== "ship_separately" ? "" : addr?.houseNo
    ? `<p class="slip-address">${icon("map-pin", 17)}<span>${t("ส่งไปที่")} ${[addr.houseNo, addr.road, addr.subdistrict, addr.district, addr.province, addr.postalCode].filter(Boolean).map(escape).join(" ")}</span></p>`
    : a("/profile", `${icon("map-pin", 17)}<span>${t("เพิ่มที่อยู่จัดส่งก่อน")}</span>`, "slip-address is-missing");
  return `${rejected ? softBox({ tone: "amber", icon: "alert-circle", title: t("สลิปไม่ผ่าน กรุณาแนบใหม่"), note: rejected.rejection_note ? escape(t(rejected.rejection_note)) : "" }) : ""}<div class="slip-step">
    <figure class="slip-qr"><figcaption>${t("สแกนจ่าย")} ${money(amount)}</figcaption><div class="bank-payment-qr-frame"><img src="${BANK_PAYMENT_QR_SRC}" alt="${t("QR สำหรับโอนเงินเข้าบัญชี")}"/></div><small>${t("บัญชีกลาง")} <b>${BANK_PAYMENT_RECIPIENT}</b></small></figure>${shipTo}
    ${supabaseConfigured ? `<label class="slip-photo"><img data-slip-preview src="${draft ? escape(draft.url) : "data:,"}" alt="${t("สลิปโอนเงิน")}" ${draft ? "" : "hidden"}/><span>${icon("plus", 20)}<em data-slip-label>${draft ? t("เปลี่ยนสลิป") : t("แนบสลิป")}</em></span><small data-payment-slip-status></small><input type="file" accept="image/jpeg,image/png,image/webp" data-payment-slip-input data-slip-key="${escape(`${state.user.id}:${id}:${round}`)}"/></label>` : ""}
    ${stepButton(t("ยืนยันการโอน"), `data-action="${cycle ? "confirm-cycle-amount" : "confirm-share-amount"}" data-slip-submit data-id="${escape(id)}" ${cycle ? `data-cycle="${cycle.number}"` : `data-revision="${Number(g.revision)}"`} ${supabaseConfigured && !draft ? "disabled" : ""}`)}</div>`;
}
/** After the slip passed: wait for the item, then confirm it. Rare states keep the full receipt panel. */
function receiptStep(g, id, cycle = null) {
  const key = cycle ? cycle.number : "one", confirmAction = cycle ? "confirm-cycle-receipt" : "confirm-receipt", method = handoverMethod(g), app = method === "digital";
  const shippedAt = groupShipment(g, key), dispute = myDispute(g, key), attrs = `data-id="${escape(id)}"${cycle ? ` data-cycle="${cycle.number}"` : ""}`;
  const rs = receiptState({ received: cycle ? Boolean(cycle.receipts?.[state.user?.id]) : g.myReceipt, shippedAt, dispute });
  const parcel = g.parcels?.[key]?.[state.user?.id], myParcel = parcelCard(parcel);
  if (receiptDone(rs) || rs === "disputed" || rs === "refunded") return myParcel + receiptPanel({ state: rs, shippedAt, dispute, confirmAction, attrs, app, shipLabel: app ? "หัวกลุ่มแจ้งว่าให้สิทธิ์แล้ว" : cycle ? "ผู้จัดกลุ่มแจ้งส่งมอบรอบนี้แล้ว" : "ผู้จัดกลุ่มแจ้งส่งของแล้ว" });
  const waiting = app ? t("สลิปผ่านแล้ว รอหัวกลุ่มให้สิทธิ์ใช้งาน") : method === "ship_separately" ? t("สลิปผ่านแล้ว รอหัวกลุ่มส่งของ") : t("สลิปผ่านแล้ว รอหัวกลุ่มนัดรับ");
  return `${shippedAt
    ? softBox({ title: app ? t("หัวกลุ่มแจ้งว่าให้สิทธิ์แล้ว") : t("หัวกลุ่มแจ้งส่งของแล้ว"), note: t(app ? "ไม่แจ้งปัญหาภายใน {date} ระบบจะยืนยันให้เอง" : "ไม่แจ้งปัญหาภายใน {date} ระบบจะยืนยันว่าได้ของให้", { date: shortDate(autoReceiptAt(shippedAt)) }) })
    : softBox(parcel ? { title: t("หัวกลุ่มแจ้งส่งของแล้ว"), note: t("หัวกลุ่มจะได้เงินหลังคุณได้ของ") } : { tone: "green", icon: "check", title: waiting, note: app ? t("หัวกลุ่มจะได้เงินหลังคุณใช้งานได้") : t("หัวกลุ่มจะได้เงินหลังคุณได้ของ") })}${myParcel}${stepButton(receivedLabel(app), `data-action="${confirmAction}" ${attrs}`)}${stepButton(app ? t("ใช้งานไม่ได้") : t("ของมีปัญหา"), `data-action="report-problem" ${attrs}`, "danger-soft")}`;
}
/** Everyone but an owner who only receives: join, pay and attach the slip, wait, confirm. */
function memberStepsCard(g, p, id, { isMember, isOwner, full, locked, remaining, seatMode, amount, report, actions }) {
  const meets = meetsFirst(g, p), waiting = softBox({ title: unitMode(g) ? t("รออีก {count} ส่วน", { count: remaining }) : t("รออีก {count} คน", { count: remaining }), note: meets ? t("ครบแล้วค่อยนัดรับของ") : t("ครบแล้วค่อยโอน") });
  const me = state.user?.id, approved = g.approvals[me] === g.revision, rejected = report?.status === "rejected" ? report : null;
  let at = 1, body = "";
  if (!isMember) body = !full && !locked && !g.closedAt ? a(joinHref(id), `<span>${t("เข้าร่วมกลุ่ม")}</span><span class="btn-arrow">${icon("arrow", 18)}</span>`, "button primary full summary-action-btn") : softBox({ title: t("กลุ่มนี้ยังไม่เปิดรับสมาชิกใหม่") });
  else if (meets && !isOwner && full && (!g.closedAt || report || g.myReceipt)) ({ at, body } = meetMemberStep(g, id, report));
  else if (report?.status === "verified") {
    const received = seatMode && !isOwner && receiptDone(receiptState({ received: g.myReceipt, shippedAt: groupShipment(g), dispute: myDispute(g) }));
    at = received ? 5 : groupShipment(g) || g.parcels?.one?.[me] ? 4 : 3;
    body = seatMode && !isOwner ? receiptStep(g, id) : softBox({ tone: "green", icon: "check", title: t("สลิปผ่านแล้ว") });
  } else if (report?.status === "reported") {
    at = 2;
    body = softBox({ icon: "clock", title: t("กำลังตรวจสลิป"), note: t("แอดมินตรวจแล้วจะแจ้งเตือนคุณ") });
  } else if (g.closedAt || locked) body = softBox({ title: t("กลุ่มปิดแล้ว") });
  else if (!full) body = waiting;
  else if (!supabaseConfigured && approved) { at = 3; body = softBox({ tone: "green", icon: "check", title: t("คุณยืนยันยอดรอบนี้แล้ว") }); }
  else if (amount > 0) { at = 2; body = dueNotice(g) + slipStep(g, id, amount, rejected); }
  return `<div class="summary-card steps-card">${groupStepBar(groupStepLabels(g, p), at)}<small>${isMember ? t("ยอดของคุณ") : t("ยอดต่อคน")}</small><strong>${money(amount)}</strong>${unitMode(g) && isMember ? `<p>${unitsLabel(g, me)}</p>` : ""}<div class="summary-actions">${body}${actions}</div></div>`;
}
/** The parcel being filled in, kept here because a background refresh redraws the page. */
let parcelDraft = {};
const CARRIERS = ["ไปรษณีย์ไทย", "Flash Express", "J&T Express", "KEX Express", "SPX Express", "ขนส่งอื่น"];
const parcelKey = (id, round, memberId) => `${state.user?.id}:${id}:${round}:${memberId}`;
function parcelForm(id, round, memberId) {
  const key = parcelKey(id, round, memberId), draft = parcelDraft.key === key ? parcelDraft : {};
  return `<div class="slip-step parcel-form" data-parcel-form data-key="${escape(key)}"><b>${t("ส่งให้ {name}", { name: escape(name(memberId)) })}</b>
    <label class="slip-photo"><img data-parcel-preview src="${draft.url ? escape(draft.url) : "data:,"}" alt="${t("รูปกล่องพัสดุ")}" ${draft.url ? "" : "hidden"}/><span>${icon("package", 20)}<em data-parcel-label>${draft.url ? t("เปลี่ยนรูปกล่องพัสดุ") : t("แนบรูปกล่องพัสดุ")}</em></span><small>${t("ปิดชื่อ ที่อยู่ และเบอร์โทรบนกล่องก่อนถ่าย")}</small><input type="file" accept="image/jpeg,image/png,image/webp" data-parcel-photo/></label>
    <label>${t("ขนส่ง")}<select name="carrier">${CARRIERS.map((carrier) => `<option value="${escape(carrier)}" ${draft.carrier === carrier ? "selected" : ""}>${escape(t(carrier))}</option>`).join("")}</select></label>
    <label>${t("เลขพัสดุ")}<input name="tracking" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${escape(draft.tracking || "")}"/></label>
    ${stepButton(t("แจ้งว่าส่งของแล้ว"), `data-action="send-parcel" data-id="${escape(id)}" data-round="${escape(String(round))}" data-member="${escape(memberId)}"`)}</div>`;
}
function parcelCard(parcel, title = "") {
  return parcel ? `<div class="parcel">${title ? `<b>${title}</b>` : ""}${parcel.photo ? `<img src="${escape(parcel.photo)}" alt="${t("รูปกล่องพัสดุ")}"/>` : ""}<dl><div><dt>${t("ขนส่ง")}</dt><dd>${escape(t(parcel.carrier))}</dd></div><div><dt>${t("เลขพัสดุ")}</dt><dd>${escape(parcel.tracking)}</dd></div></dl></div>` : "";
}
function keepParcelDraft(form) {
  if (parcelDraft.key !== form.dataset.key) parcelDraft = { key: form.dataset.key };
  parcelDraft.carrier = form.querySelector('[name="carrier"]').value;
  parcelDraft.tracking = form.querySelector('[name="tracking"]').value;
}
document.addEventListener("input", (event) => {
  const form = event.target.closest?.("[data-parcel-form]");
  if (form) keepParcelDraft(form);
});
/** Owner's shipping step: how many slips passed, then a parcel per member, or one button when nothing is posted. */
function ownerDelivery(g, id, { cycle = null, payers, paid, shippedAt }) {
  const round = cycle ? cycle.number : "one", posted = handoverMethod(g) === "ship_separately", sent = g.parcels?.[round] || {};
  const next = posted && !shippedAt ? paid.find((memberId) => !sent[memberId]) : null;
  const app = isAppGroup(g);
  const note = !paid.length ? app ? t("รอสลิปผ่านก่อนให้สิทธิ์ใช้งาน") : t("รอสลิปผ่านก่อนส่งมอบ") : !posted ? app ? t("ให้สิทธิ์ใช้งานแล้วกดปุ่มด้านล่าง") : t("ส่งแล้วกดปุ่มด้านล่าง") : next ? t("แนบรูปกล่องและเลขพัสดุของแต่ละคน") : t("รอสลิปของคนที่เหลือ");
  const done = payers.length > 0 && paid.length === payers.length;
  return (shippedAt ? "" : softBox({ ...(done ? { tone: "green", icon: "check" } : {}), title: t("สลิปผ่านแล้ว {done} / {count} คน", { done: paid.length, count: payers.length }), note }))
    + (next ? parcelForm(id, round, next) : "")
    + ownerShipPanel({ shippedAt, openDisputes: openDisputeCount(g, round), shipAction: "mark-shipped", attrs: `data-id="${escape(id)}"${cycle ? ` data-cycle="${cycle.number}"` : ""}`, canShip: !posted && paid.length > 0, app })
    + Object.entries(sent).map(([memberId, parcel]) => parcelCard(parcel, t("ส่งให้ {name}", { name: escape(name(memberId)) }))).join("");
}
/** Pickup details being filled in, kept here because a background refresh redraws the page. */
let meetDraft = {}, meetEditing = null;
const localInput = (date) => new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
function keepMeetDraft() {
  const form = document.querySelector("[data-meet-form]");
  if (!form) return;
  const id = form.dataset.meetForm, field = (key) => form.querySelector(`[name="${key}"]`).value;
  if (meetDraft.id !== id) meetDraft = { id, pin: group(id)?.meetup?.pin || null };
  Object.assign(meetDraft, { place: field("meetPlace"), spot: field("meetSpot"), at: field("meetAt") });
}
function meetForm(g, id) {
  const soon = new Date(Date.now() + 86_400_000);
  soon.setHours(16, 0, 0, 0);
  const now = meetDraft.id === id ? meetDraft : { place: g.meetup?.place || (g.details || g).pickupLocation || "", spot: g.meetup?.spot || "", at: localInput(g.meetup ? new Date(g.meetup.at) : soon) };
  return `<div class="meet-form" data-meet-form="${escape(id)}"><label>${t("สถานที่นัดรับ (ที่สาธารณะ)")}<input name="meetPlace" maxlength="180" autocomplete="off" value="${escape(now.place)}"/></label><button type="button" class="button outline full" data-pin-search>${icon("search", 17)} ${t("ค้นหาแล้วปักหมุด")}</button><div class="meet-map" data-meet-map="${escape(id)}" data-edit aria-label="${t("แผนที่จุดนัดรับ")}"></div><small data-pin-status role="status">${t("พิมพ์ชื่อสถานที่แล้วกดค้นหา หรือแตะแผนที่เพื่อปักหมุด")}</small><div class="pin-results" data-pin-results></div><label>${t("จุดยืนรอ (ไม่บังคับ)")}<input name="meetSpot" maxlength="120" placeholder="${t("เช่น ตรงประตู 1")}" value="${escape(now.spot)}"/></label><label>${t("วันและเวลา")}<input name="meetAt" type="datetime-local" value="${escape(now.at)}"/></label>${stepButton(t("แจ้งนัดรับ"), `data-action="meet-set" data-id="${escape(id)}"`)}${g.meetup ? stepButton(t("ยกเลิก"), `data-action="meet-edit" data-id="${escape(id)}"`, "outline") : ""}</div>`;
}
function meetPlace(g, id) {
  const meet = g.meetup;
  if (!meet) return "";
  const when = new Date(meet.at).toLocaleString(locale === "en" ? "en-GB" : "th-TH", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return softBox({ title: t("นัดรับของ"), rows: [[t("สถานที่"), escape(meet.place)], ...(meet.spot ? [[t("จุดยืนรอ"), escape(meet.spot)]] : []), [t("เวลา"), escape(when)]] })
    + (meet.pin ? `<div class="meet-map" data-meet-map="${escape(id)}" aria-label="${t("แผนที่จุดนัดรับ")}"></div><a class="meet-map-link" href="https://www.google.com/maps/search/?api=1&query=${Number(meet.pin.lat)},${Number(meet.pin.lng)}" target="_blank" rel="noopener noreferrer">${icon("map-pin", 16)} ${t("เปิดใน Google Maps")}</a>` : "");
}
/** Member of a pickup group: agree to the meeting, pay the host in person, confirm. Slips sent before this rule keep their steps. */
function meetMemberStep(g, id, report) {
  const key = `data-id="${escape(id)}"`, answer = g.meetAnswers?.[state.user.id]?.state, place = meetPlace(g, id);
  const next = (to) => `data-action="meet-answer" data-next="${to}" ${key}`;
  if (report?.status === "verified") {
    const shippedAt = groupShipment(g), dispute = myDispute(g), rs = receiptState({ received: g.myReceipt, shippedAt, dispute });
    if (receiptDone(rs) || rs === "disputed" || rs === "refunded") return { at: receiptDone(rs) ? 4 : 3, body: receiptPanel({ state: rs, shippedAt, dispute, confirmAction: "confirm-receipt", attrs: key, shipLabel: "หัวกลุ่มแจ้งว่าให้ของแล้ว" }) };
    if (!g.meetup && !shippedAt) return { at: 2, body: softBox({ tone: "green", icon: "check", title: t("จ่ายแล้ว รอหัวกลุ่มนัดรับ"), note: t("หัวกลุ่มจะได้เงินหลังคุณได้ของ") }) + stepButton(t("ของมีปัญหา"), `data-action="report-problem" ${key}`, "danger-soft") };
    return { at: 3, body: softBox({ tone: "green", icon: "check", title: t("จ่ายแล้ว"), note: shippedAt ? t("ไม่แจ้งปัญหาภายใน {date} ระบบจะยืนยันว่าได้ของให้", { date: shortDate(autoReceiptAt(shippedAt)) }) : t("รับของแล้วกด “ได้ของแล้ว” หัวกลุ่มถึงจะได้เงิน") }) + place + stepButton(receivedLabel(), `data-action="confirm-receipt" ${key}`) + stepButton(t("ของมีปัญหา"), `data-action="report-problem" ${key}`, "danger-soft") };
  }
  if (report?.status === "reported") return { at: 2, body: softBox({ icon: "clock", title: t("กำลังตรวจสลิป"), note: t("รอผลก่อนแยกกัน") }) + place };
  if (g.myReceipt) return { at: 4, body: receiptPanel({ state: "received" }) };
  const payHost = softBox({ icon: "wallet", title: t("จ่ายหัวกลุ่มเองตอนรับของ"), note: t("ไม่ต้องโอนผ่านเว็บ ไม่ต้องแนบสลิป") });
  if (!g.meetup) return { at: 2, body: softBox({ icon: "clock", title: t("รอหัวกลุ่มนัดรับ"), note: t("ยังไม่ต้องจ่ายตอนนี้") }) };
  if (answer === "declined") return { at: 2, body: softBox({ tone: "amber", title: t("คุณไม่รับของ และไม่ได้จ่ายเงิน") }) + stepButton(t("เปลี่ยนใจ กลับไปนัดรับ"), next("agreed"), "outline") };
  if (answer) return { at: 3, body: payHost + place + stepButton(receivedLabel(), `data-action="confirm-receipt" data-pickup ${key}`) + stepButton(t("ของไม่ตรง ไม่รับ"), next("declined"), "danger-soft") };
  return { at: 2, body: payHost + place + stepButton(t("ตกลงตามนี้"), next("agreed")) };
}
/** Everyone has paid or refused, and somebody paid. */
const meetSettled = (g, payers, paid) => paid.length > 0 && payers.every((memberId) => paid.includes(memberId) || (g.meetAnswers?.[memberId]?.state === "declined" && g.memberSlips?.[memberId] !== "reported"));
/** Host of a pickup group: set the meeting, then watch who agreed and who has the item. */
function meetOwnerStep(g, id, { payers, paid, settled, shippedAt }) {
  const key = `data-id="${escape(id)}"`, answers = payers.map((memberId) => g.meetAnswers?.[memberId]?.state);
  const disputes = openDisputeCount(g), problems = disputes ? softBox({ tone: "red", icon: "alert-circle", title: t("มีผู้ซื้อแจ้งปัญหา {count} คน", { count: disputes }), note: t("ตัวกลางพักเงินไว้จนกว่าทีมงานจะตรวจสอบเสร็จ ลองคุยกับผู้ซื้อเพื่อแก้ปัญหา") }) : "";
  if (shippedAt) return softBox({ tone: "green", icon: "check", title: t("ให้ของแล้ว"), rows: [[t("ยืนยันรับของอัตโนมัติ"), shortDate(autoReceiptAt(shippedAt))]], note: t("รอสมาชิกยืนยันว่าได้ของ") }) + problems;
  const got = payers.filter((memberId) => g.receipts?.includes(memberId)), started = answers.includes("seen") || got.length > 0;
  if (!g.meetup || (meetEditing === id && !started)) return meetForm(g, id) + problems;
  const refused = payers.filter((memberId, i) => answers[i] === "declined" && !g.memberSlips?.[memberId]).map((memberId) => softBox({ tone: "amber", title: t("{name} ไม่รับของ และไม่ได้จ่าย", { name: escape(name(memberId)) }) })).join("");
  const agreed = payers.filter((memberId, i) => ["agreed", "seen"].includes(answers[i]) || got.includes(memberId) || g.memberSlips?.[memberId]).length;
  const progress = softBox({ ...(got.length === payers.length ? { tone: "green", icon: "check" } : {}), title: t("ได้ของแล้ว {done} / {count} คน", { done: got.length, count: payers.length }), note: got.length === payers.length ? "" : t("ตกลงนัดแล้ว {done} / {count} คน · สมาชิกจ่ายคุณตอนรับของ แล้วกด “ได้ของแล้ว”", { done: agreed, count: payers.length }) });
  // Only for slips that went through the platform: starts the 7 days that release that money.
  const handOver = settled && !paid.every((memberId) => got.includes(memberId)) ? stepButton(t("ให้ของแล้ว"), `data-action="mark-shipped" data-pickup ${key}`) : "";
  return progress + refused + meetPlace(g, id) + handOver + (started || paid.length ? "" : stepButton(t("แก้เวลานัด"), `data-action="meet-edit" ${key}`, "outline")) + problems;
}
// Pickup map. The host searches or taps to place the pin; members see the same pin, read-only.
let meetMap = null, meetMarker = null, pinRequest = 0, pinResults = [];
const pinStatus = (text) => { const el = document.querySelector("[data-pin-status]"); if (el) el.textContent = t(text); };
function placePin(point, zoom = meetMap?.getZoom()) {
  if (!meetMap) return;
  const pin = { lat: Number(point.lat), lng: Number(point.lng) };
  keepMeetDraft();
  meetDraft.pin = pin;
  if (meetMarker) meetMarker.setLatLng(pin);
  else {
    meetMarker = window.L.marker(pin, { draggable: true }).addTo(meetMap);
    meetMarker.on("dragend", () => placePin(meetMarker.getLatLng()));
  }
  meetMap.setView(pin, zoom);
  pinStatus("ปักหมุดแล้ว ลากหมุดเพื่อขยับได้");
}
function clearPin() {
  meetMarker?.remove();
  meetMarker = null;
  meetDraft.pin = null;
}
document.addEventListener("input", (event) => {
  if (!event.target.closest?.("[data-meet-form]")) return;
  keepMeetDraft();
  if (event.target.name === "meetPlace" && meetDraft.pin) pinStatus("เปลี่ยนสถานที่ ให้กดค้นหาอีกครั้งเพื่อย้ายหมุด");
});
async function initializeMeetMap() {
  const canvas = document.querySelector("[data-meet-map]");
  if (meetMap && meetMap.getContainer() === canvas) return;
  meetMap?.remove();
  meetMap = meetMarker = null;
  pinRequest += 1;
  if (!canvas) return;
  try {
    const L = await loadLeaflet();
    if (!canvas.isConnected || meetMap) return;
    const edit = "edit" in canvas.dataset, id = canvas.dataset.meetMap, saved = group(id)?.meetup?.pin;
    const pin = edit && meetDraft.id === id ? meetDraft.pin : saved;
    meetMap = L.map(canvas, { scrollWheelZoom: false, ...(edit ? {} : { dragging: false, touchZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false }) }).setView(pin || [13.7563, 100.5018], pin ? 16 : 11);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' }).addTo(meetMap);
    if (!edit) L.marker(pin, { interactive: false, keyboard: false }).addTo(meetMap);
    else {
      if (pin) placePin(pin);
      meetMap.on("click", (event) => placePin(event.latlng));
    }
  } catch {
    if (canvas.isConnected) canvas.textContent = t("โหลดแผนที่ไม่สำเร็จ ลองโหลดหน้าอีกครั้ง");
  }
}
// Nominatim knows more Thai places but can take over 10 seconds, so Photon (also OpenStreetMap data)
// joins after 2 seconds and the first list with a match wins. Searches are remembered in this browser.
const PLACE_CACHE = "harnkhong-places";
async function findPlaces(query) {
  const key = `${locale}:${query.toLowerCase()}`;
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(PLACE_CACHE)) || {}; } catch {}
  if (cache[key]) return cache[key];
  const keep = (places) => {
    if (places.length) try { localStorage.setItem(PLACE_CACHE, JSON.stringify(Object.fromEntries([...Object.entries(cache), [key, places]].slice(-30)))); } catch {}
    return places;
  };
  const signal = AbortSignal.timeout(20_000);
  const get = async (url) => { const response = await fetch(url, { signal }); if (!response.ok) throw new Error("placeSearchFailed"); return response.json(); };
  const text = encodeURIComponent(query);
  const main = get(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=4&countrycodes=th&accept-language=${locale}&q=${text}`)
    .then((list) => keep(list.map(({ name, display_name, lat, lon }) => ({ name, display_name, lat, lon }))));
  const backup = Promise.race([main.catch(() => {}), new Promise((resolve) => setTimeout(resolve, 2000))]).then(async () => {
    if (await Promise.race([main.then((places) => places.length > 0, () => false), Promise.resolve(false)])) return [];
    const { features } = await get(`https://photon.komoot.io/api/?limit=4&bbox=97.3,5.6,105.7,20.5${locale === "en" ? "&lang=en" : ""}&q=${text}`);
    return features.filter(({ properties }) => properties.countrycode === "TH" && properties.name).map(({ properties: at, geometry }) => ({
      name: at.name,
      display_name: [...new Set([at.name, at.street, at.district, at.city, at.postcode].filter(Boolean))].join(", "),
      lat: geometry.coordinates[1],
      lon: geometry.coordinates[0],
    }));
  });
  const some = (places) => places.length ? places : Promise.reject(new Error("noMatch"));
  try {
    return keep(await Promise.any([main.then(some), backup.then(some)]));
  } catch {
    // No match from either: only an answered search may say "not found".
    const settled = await Promise.allSettled([main, backup]);
    if (settled.every(({ status }) => status === "rejected")) throw new Error("placeSearchFailed");
    return [];
  }
}
async function searchPin(form) {
  const box = form.querySelector("[data-pin-results]"), query = form.querySelector('[name="meetPlace"]').value.trim();
  box.innerHTML = "";
  if (!query) return pinStatus("พิมพ์ชื่อสถานที่ก่อน");
  const request = ++pinRequest;
  pinStatus("กำลังค้นหาตำแหน่ง…");
  try {
    const found = await findPlaces(query);
    if (request !== pinRequest || !form.isConnected) return;
    pinResults = found || [];
    if (!pinResults.length) clearPin();
    if (!pinResults.length) return pinStatus("ไม่พบสถานที่นี้ ลองพิมพ์ชื่ออื่นหรือปักหมุดเอง");
    // The best match gets the pin straight away; the list is there to correct it.
    choosePin(form, 0);
    if (pinResults.length > 1) {
      pinStatus("เจอหลายที่ เลือกที่ถูกต้อง");
      box.innerHTML = pinResults.map((place, i) => `<button type="button" data-pin-pick="${i}" aria-pressed="${i === 0}"><b>${escape(place.name || query)}</b><small>${escape(place.display_name)}</small></button>`).join("");
    }
  } catch {
    if (request === pinRequest) pinStatus("ค้นหาสถานที่ไม่สำเร็จ ลองอีกครั้ง");
  }
}
function choosePin(form, index) {
  const place = pinResults[index];
  if (!place) return;
  if (place.name) form.querySelector('[name="meetPlace"]').value = place.name.slice(0, 180);
  placePin({ lat: place.lat, lng: place.lon }, 16);
  form.querySelectorAll("[data-pin-pick]").forEach((button) => button.setAttribute("aria-pressed", String(Number(button.dataset.pinPick) === index)));
}
document.addEventListener("click", (event) => {
  const form = event.target.closest?.("[data-meet-form]");
  if (!form) return;
  if (event.target.closest("[data-pin-search]")) void searchPin(form);
  const pick = event.target.closest("[data-pin-pick]");
  if (pick) choosePin(form, Number(pick.dataset.pinPick));
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.isComposing || event.target.name !== "meetPlace") return;
  event.preventDefault();
  void searchPin(event.target.closest("[data-meet-form]"));
});
/** Owner of a seat-priced group: wait for members and their slips, ship, get paid. */
function ownerStepsCard(g, p, id, { full, locked, remaining, approved, net, rows, actions }) {
  const shippedAt = groupShipment(g), paidOut = (g.payoutsReceived || []).length > 0;
  const payers = g.members.filter((memberId) => memberId !== g.ownerId), paid = payers.filter((memberId) => g.memberSlips?.[memberId] === "verified");
  const meets = meetsFirst(g, p), settled = meets && meetSettled(g, payers, paid);
  const received = supabaseConfigured && everyoneReceived(g);
  const at = meets ? paidOut || received ? 4 : !full ? 1 : g.meetup || shippedAt ? 3 : 2 : paidOut || received ? 5 : shippedAt ? 4 : !full ? 1 : payers.length && paid.length === payers.length ? 3 : 2;
  const body = !full && !g.closedAt && !locked
    ? softBox({ title: unitMode(g) ? t("รออีก {count} ส่วน", { count: remaining }) : t("รออีก {count} คน", { count: remaining }), note: meetsFirst(g, p) ? t("ครบแล้วค่อยนัดรับของ") : t("ครบแล้วสมาชิกจะโอนและแนบสลิป") })
    : !supabaseConfigured && full && !approved && !locked && !g.closedAt
      ? softBox({ title: t("สมาชิกครบแล้ว"), note: t("ยืนยันยอดเพื่อเริ่มกลุ่ม คุณไม่ต้องโอน") }) + stepButton(t("ยืนยันยอดกลุ่ม"), `data-action="approve-owner" data-id="${escape(id)}" data-revision="${g.revision}"`)
      : "";
  const ship = supabaseConfigured && full && !g.closedAt ? meets ? meetOwnerStep(g, id, { payers, paid, settled, shippedAt }) : ownerDelivery(g, id, { payers, paid, shippedAt }) : "";
  const close = g.closedAt || (full && allApproved(g) && (!supabaseConfigured || paidOut || received)) ? closeGroupBox(g) : "";
  const direct = paysHost(g, p), account = direct || myPayoutAccount() ? "" : a("/profile#payout-account", `<span class="payout-warn-icon">${icon("alert-circle", 26)}</span><span><b>${t("ยังไม่มีบัญชีรับเงิน")}</b><small>${t("เพิ่มบัญชีเพื่อรับโอนเงินจากกลุ่ม")}</small></span>${icon("chevron", 20)}`, "payout-warning");
  return `<div class="summary-card steps-card">${groupStepBar(groupStepLabels(g, p), at)}<small>${direct ? t("สมาชิกจ่ายคุณเองตอนรับของ") : isAppGroup(g, p) ? t("คุณจะได้รับเมื่อสมาชิกใช้งานได้") : t("คุณจะได้รับเมื่อสมาชิกได้ของ")}</small><strong>${money(net)}</strong>${rows.length ? `<details class="steps-breakdown"><summary>${t("ดูรายละเอียดยอด")}</summary><dl class="payout-rows">${rows.map((row) => `<div class="${row.tone || ""}"><dt>${icon(row.icon, 20)}<span>${row.label}</span></dt><dd>${row.value}</dd></div>`).join("")}</dl></details>` : `<p>${t("ไม่ผ่านตัวกลาง ไม่หักค่าคอม")}</p>`}<div class="summary-actions">${account}${body}${ship}${payoutsReceivedList(g)}${close}${actions}</div></div>`;
}
/** Slip state in the member list. One-time slips are private: the owner sees all, a member only their own. */
function memberSlipBadge(g, memberId, cycle, inCycle) {
  const mine = memberId === state.user?.id, seesAll = cycle || g.ownerId === state.user?.id;
  if (memberId === g.ownerId || (!seesAll && !mine) || (!cycle && (g.billing === "monthly" || !groupFull(g)))) return `<span></span>`;
  if (cycle && !inCycle) return `<span class="member-approval">${t("เริ่มจ่ายรอบหน้า")}</span>`;
  const report = g.paymentReport && Number(g.paymentReport.revision) === Number(g.revision) ? g.paymentReport.status : null;
  const status = cycle ? cycle.payments?.[memberId] : seesAll ? g.memberSlips?.[memberId] : report;
  if (!status && meetsFirst(g) && g.receipts?.includes(memberId)) return `<span class="member-approval approved">${t("ได้ของแล้ว")}</span>`;
  if (!status && meetsFirst(g)) return `<span class="member-approval">${{ agreed: t("ตกลงนัดแล้ว"), seen: t("ตกลงนัดแล้ว"), declined: t("ไม่รับของ") }[g.meetAnswers?.[memberId]?.state] || (g.meetup ? t("ยังไม่ตอบนัด") : t("รอนัดรับ"))}</span>`;
  const label = { verified: t("สลิปผ่านแล้ว"), reported: t("กำลังตรวจสลิป"), rejected: t("สลิปไม่ผ่าน") }[status] || t("รอแนบสลิป");
  return `<span class="member-approval ${status === "verified" ? "approved" : ""}">${label}</span>`;
}
function groupPageLayout({ g, p, id, groupDetails, groupCategory, groupCategories, status, full, remaining, isMember, isOwner, locked, costs, sum, seatMode, monthly, summaryCard, paymentSection, paymentStatusCard, alloc, me, adminApproved }) {
  const monthlyCycle = monthly ? currentCycle(g) : null;
  return `<div class="group-page is-room">
    <nav class="breadcrumb product-breadcrumb" aria-label="${t("เส้นทางนำทาง")}">
      ${a("/explore", t("สำรวจ"))}<span aria-hidden="true">/</span>
      <span aria-current="page">${escape(g.name)}</span>
    </nav>
    <div class="group-detail">
      <main class="group-detail-main">
        <section class="group-identity-card" aria-labelledby="group-title">
          <div class="group-heading-line"><div><h1 id="group-title">${escape(g.name)}</h1><p>${t("หมวดหมู่")}: ${groupCategories.map((category) => escape(t(category))).join(" · ")}</p></div><span class="group-state ${full ? "is-full" : "is-open"}">${status}</span></div>
          <div class="group-product-strip">
            ${p.images?.[0] || g.images?.[0] ? `<div class="group-product-art" role="img" aria-label="${escape(t(groupCategory))}"><img src="${escape(p.images?.[0] || g.images[0])}" alt=""/></div>` : `<div class="group-product-art ${p.productDetails?.type === "digital" ? "is-digital" : ""}" role="img" aria-label="${escape(t(groupCategory))}">${art({ ...p, category: groupCategory })}</div>`}
            <div class="group-product-copy"><span>${isAppGroup(g, p) ? t("แอปในกลุ่ม") : t("สินค้าในกลุ่ม")}</span><strong>${escape(p.title || g.name)}</strong><small>${escape(t(groupCategory))}${p.productDetails?.type === "digital" ? ` · ${escape(p.productDetails.platform || "")} ${escape(p.productDetails.serviceType || "")}` : ""}</small>${p.productDetails?.url ? `<a href="${escape(p.productDetails.url)}" target="_blank" rel="noopener noreferrer">${t("เปิดลิงก์สินค้า")}</a>` : ""}</div>
            <div class="group-product-price"><span>${t("ราคาสินค้า")}</span><strong>${money(p.price ?? g.costs.product)}</strong></div>
          </div>
          <div class="group-identity-footer"><span class="chip">${groupDetails.visibilityMode === "private" ? t("ส่วนตัว") : g.visibility === "link" ? t("เฉพาะผู้มีลิงก์") : t("กลุ่มสาธารณะ")}</span>${g.images?.length ? gallery(g.images) : ""}</div>
          <div class="group-created-details">${groupDetails.minimumMembers ? `<span>${t("สมาชิกขั้นต่ำ")}: <strong>${groupDetails.minimumMembers} ${t("คน")}</strong></span>` : ""}${g.billing === "monthly" && g.payDay ? `<span>${t("จ่ายทุกเดือน")}: <strong>${t("วันที่ {day}", { day: g.payDay })}</strong></span>` : groupDetails.closesAt ? `<span>${t("ปิดรับสมาชิก")}: <strong>${escape(groupDetails.closesAt)}</strong></span>` : ""}${isAppGroup(g, p) ? groupDetails.digitalHandoff ? "" : `<span>${t("วิธีรับ")}: <strong>${t("หัวกลุ่มให้สิทธิ์ใช้งาน")}</strong></span>` : groupDetails.deliveryMethod === "pickup" && (g.meetup || groupDetails.pickupLocation) ? `<span>${t("สถานที่นัดรับ")}: <strong>${escape(g.meetup?.place || groupDetails.pickupLocation)}</strong></span>` : groupDetails.deliveryMethod ? `<span>${t("วิธีรับสินค้า")}: <strong>${t(({ship_to_owner:"จัดส่งรวม",ship_separately:"จัดส่งแยก",digital:"ส่งมอบสิทธิ์ดิจิทัล",pickup:"นัดรับ"})[groupDetails.deliveryMethod] || "จัดส่งรวม")}</strong></span>` : ""}${groupDetails.digitalHandoff ? `<span>${t("วิธีให้สิทธิ์ใช้งาน")}: <strong>${escape(groupDetails.digitalHandoff)}</strong></span>` : ""}${groupDetails.memberNote ? `<p>${t("หมายเหตุถึงสมาชิก")}: ${escape(groupDetails.memberNote)}</p>` : ""}</div>
        </section>
        <section class="members-card group-members-card" aria-labelledby="members-heading">
          <div class="group-section-head"><div><h2 id="members-heading">${unitMode(g) ? t("จองแล้ว {count} / {capacity} ส่วน", { count: takenUnits(g), capacity: g.capacity }) : t("สมาชิก {count} / {capacity} คน", { count: g.members.length, capacity: g.capacity })}</h2><p>${status}</p></div><strong>${remaining ? unitMode(g) ? t("เหลือ {count} ส่วน", { count: remaining }) : t("ว่าง {count} ที่", { count: remaining }) : unitMode(g) ? t("จองครบทุกส่วนแล้ว") : t("สมาชิกครบแล้ว")}</strong></div>
          <div class="progress" role="progressbar" aria-label="${t("ความคืบหน้า")}" aria-valuemin="0" aria-valuemax="${g.capacity}" aria-valuenow="${takenUnits(g)}"><span style="width:${(takenUnits(g) / g.capacity) * 100}%"></span></div>
          <div class="group-member-list">${g.members.map((memberId) => { const memberName = name(memberId); const memberProfile = state.profiles?.[memberId] || {}; const memberAvatar = profileAvatarMarkup({ name: memberName, avatar: memberProfile.avatar || memberProfile.avatar_url || "" }); const profileHref = `/profile/member/${encodeURIComponent(memberId)}?group=${encodeURIComponent(id)}`; const memberApproved = monthlyCycle ? Boolean(monthlyCycle.confirmations[memberId]) : g.approvals[memberId] === g.revision; const inThisCycle = !monthlyCycle || monthlyCycle.members.includes(memberId); return `<div class="group-member-row">${a(profileHref, `<span class="avatar small">${memberAvatar}</span><span class="group-member-name"><strong>${escape(memberName)}</strong>${memberId === g.ownerId && !memberName.includes("หัวหน้ากลุ่ม") ? `<small>${t("หัวหน้ากลุ่ม")}${unitMode(g) && !unitsOf(g, memberId) ? ` · ${t("ขายอย่างเดียว")}` : ""}</small>` : ""}${unitMode(g) && unitsOf(g, memberId) ? `<small class="member-units">${unitsLabel(g, memberId)}</small>` : ""}</span>`, "group-member-person")}${supabaseConfigured ? memberSlipBadge(g, memberId, monthlyCycle, inThisCycle) : `<span class="member-approval ${memberApproved && (adminApproved || monthlyCycle) ? "approved" : ""}">${monthlyCycle ? !inThisCycle ? t("เริ่มจ่ายรอบหน้า") : memberApproved ? t("ยืนยันรอบนี้แล้ว") : t("รอยืนยันรอบนี้") : memberApproved ? adminApproved ? t("ยืนยันยอดกลุ่มแล้ว") : t("สมาชิกยืนยันแล้ว") : t("รอยืนยันยอด")}</span>`}<b>${monthlyCycle ? inThisCycle ? money(monthlyCycle.amounts[memberId]) : "–" : money(alloc[memberId])}</b>${isOwner && !locked && !g.closedAt && memberId !== me && !(g.meetup && g.receipts?.includes(memberId)) ? `<button class="button danger-soft" data-action="kick-member" data-id="${id}" data-member="${memberId}">${t("เตะออก")}</button>` : ""}</div>`; }).join("")}
            ${remaining ? `<div class="group-open-row"><span class="avatar small">${icon("plus", 18)}</span><div><strong>${unitMode(g) ? t("ยังเหลืออีก {count} ส่วน", { count: remaining }) : t("ยังว่างอีก {count} ที่", { count: remaining })}</strong><small>${t("รอสมาชิกเข้าร่วม")}</small></div>${!locked && (isOwner || g.visibility !== "link") ? `<button type="button" class="group-invite-copy" data-action="copy-link" data-id="${id}" aria-label="${t("คัดลอกลิงก์เชิญ")}" title="${t("คัดลอกลิงก์เชิญ")}">${icon("link", 20)}</button>` : ""}</div>` : ""}
          </div>
        </section>
        <section class="cost-card group-cost-card" aria-labelledby="cost-heading"><h2 id="cost-heading">${monthly ? t("ค่าใช้จ่ายต่อเดือน") : t("ค่าใช้จ่ายรอบที่ {revision}", { revision: g.revision })}</h2><div><span>${t("ราคาสินค้า")}</span><b>${money(p.price ?? costs.product)}</b></div>${unitMode(g) ? `<div><span>${t("แบ่งเป็น")}</span><b>${t("{count} ส่วน", { count: g.capacity })}</b></div><div><span>${t("ค่าส่ง (ต่อคน)")}</span><b>${money(g.costs.delivery)}</b></div>` : isAppGroup(g, p) && !(groupDetails.shippingTotal ?? costs.delivery) ? "" : `<div><span>${t("ค่าส่งรวม")}</span><b>${money(groupDetails.shippingTotal ?? costs.delivery)}</b></div>`}${!seatMode ? `<div><span>${t("ค่าธรรมเนียมแพลตฟอร์ม 2%")}</span><b>${money(costs.service)}</b></div>` : ""}<div class="total"><span>${t("รวมทั้งหมด")}</span><b>${money(sum)}</b></div><p>${meetsFirst(g, p) ? t("จ่ายหัวกลุ่มเองตอนรับของ ไม่ต้องโอนผ่านเว็บ ไม่มีค่าธรรมเนียม") : unitMode(g) ? t("แต่ละคนจ่ายตามจำนวนส่วนที่จอง ค่าส่งคิดครั้งเดียวต่อคน ไม่มีค่าธรรมเนียม แพลตฟอร์มหักค่าคอม 2% จากเงินที่โอนต่อให้เจ้าของกลุ่ม") : seatMode ? t("ราคาต่อที่นั่งคงที่ ผู้ร่วมหารจ่ายเฉพาะราคาที่นั่ง ไม่มีค่าธรรมเนียม แพลตฟอร์มหักค่าคอม 2% จากเงินที่โอนต่อให้เจ้าของกลุ่ม") : t("หารตามจำนวนสมาชิกปัจจุบัน เศษสตางค์จัดสรรตามลำดับที่เข้ากลุ่ม")}</p></section>
    ${paymentSection}
        <details class="group-history"><summary>${t("ประวัติการเปลี่ยนยอด")}</summary>${g.history
          .slice()
          .reverse()
          .map(
            (h) =>
              `<p>${t("รอบ {revision}", { revision: h.revision })} · ${escape(t(h.reason))}</p>`,
          )
          .join("")}</details>
      </main>
      <aside class="group-detail-aside">${summaryCard}
      ${paymentStatusCard}
      </aside>
    </div>
  </div>`;
}
// ---------------------------------------------------------------- receipt protection UI
/** Split groups: shipping record and my problem report for the group ("one") or a cycle number. */
const groupShipment = (g, key = "one") => g.shipments?.[key]?.at || null;
const myDispute = (g, key = "one") => (g.disputes || []).find((d) => d.user_id === state.user?.id && String(d.cycle) === String(key)) || null;
const openDisputeCount = (g, key = "one") => (g.disputes || []).filter((d) => d.status === "open" && String(d.cycle) === String(key)).length;
const longDate = (iso) => new Date(iso).toLocaleDateString(locale === "en" ? "en-GB" : "th-TH", { day: "numeric", month: "short", year: "numeric" });
/**
 * What a paying member/buyer sees after paying: shipping status, the automatic confirmation date,
 * "received" and "report a problem". `attrs` go on both buttons (data-id, data-cycle, ...).
 */
function receiptPanel({ state: rs, shippedAt, dispute, confirmAction, attrs, app = false, shipLabel = "ผู้ขายแจ้งส่งของแล้ว" }) {
  const shipped = "";
  const confirmBtn = `<button class="button primary full summary-action-btn" data-action="${confirmAction}" ${attrs}><span>${app ? t("ใช้งานได้แล้ว") : t("ได้รับของแล้ว")}</span><span class="btn-arrow">${icon("check", 18)}</span></button>`;
  const reportBtn = `<button class="button danger-soft full summary-action-btn" data-action="report-problem" ${attrs}><span class="summary-btn-left">${icon("alert-circle", 18)} <span>${t("แจ้งปัญหา")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span></button>`;
  if (rs === "received") return `<div class="success-line">${icon("check", 18)} ${app ? t("คุณยืนยันว่าใช้งานได้แล้ว") : t("คุณยืนยันว่าได้รับของแล้ว")}</div>`;
  if (rs === "auto_received") return softBox({ tone: "green", icon: "check", title: app ? t("ยืนยันการใช้งานอัตโนมัติแล้ว") : t("ยืนยันรับของอัตโนมัติแล้ว"), rows: shippedAt ? [[t(shipLabel), shortDate(shippedAt)]] : [], note: t(app ? "ครบ {days} วันหลังให้สิทธิ์ ไม่มีการแจ้งปัญหา" : "ครบ {days} วันหลังส่งของ ไม่มีการแจ้งปัญหา", { days: AUTO_RECEIPT_DAYS }) });
  if (rs === "refunded") return softBox({ tone: "blue", icon: "info", title: t("ตัวกลางตัดสินคืนเงินให้คุณแล้ว"), note: dispute?.resolution_note ? escape(dispute.resolution_note) : "" });
  if (rs === "disputed") return `${softBox({ tone: "red", icon: "alert-circle", title: t("แจ้งปัญหาแล้ว ตัวกลางพักเงินไว้"), rows: dispute?.reason ? [[t("ปัญหาที่แจ้ง"), escape(dispute.reason)]] : [], note: t("ทีมงานกำลังตรวจสอบ เงินจะยังไม่ถึงผู้ขายจนกว่าจะตัดสิน") })}${confirmBtn}<p class="summary-receipt-note">${app ? t("ถ้าปัญหาจบแล้วและใช้งานได้ กด “ใช้งานได้แล้ว” ได้เลย") : t("ถ้าปัญหาจบแล้วและได้รับของครบ กด “ได้รับของแล้ว” ได้เลย")}</p>`;
  const countdown = rs === "shipped"
    ? softBox({ title: t("ส่งของแล้ว"), rows: [[t(shipLabel), shortDate(shippedAt)], [t("ยืนยันรับของอัตโนมัติ"), `${shortDate(autoReceiptAt(shippedAt))} · ${t("อีก {days} วัน", { days: autoReceiptDaysLeft(shippedAt) })}`]] })
    : softBox({ title: t("รอผู้ขายส่งของ"), note: t("เงินของคุณอยู่กับตัวกลางจนกว่าคุณจะได้ของ") });
  return `${countdown}${confirmBtn}${reportBtn}<p class="summary-receipt-note">${t("ของไม่มา ไม่ตรงปก หรือเสียหาย? กด “แจ้งปัญหา” ภายใน {days} วันหลังส่งของ ตัวกลางจะพักเงินไว้ก่อน", { days: AUTO_RECEIPT_DAYS })}</p>`;
}
/** What the seller/owner sees: a "shipped" button, then the auto-confirm date and any problem reports. */
function ownerShipPanel({ shippedAt, openDisputes = 0, shipAction, attrs, canShip = true, app = false }) {
  const problems = openDisputes
    ? softBox({ tone: "red", icon: "alert-circle", title: t(app ? "มีสมาชิกแจ้งปัญหา {count} คน" : "มีผู้ซื้อแจ้งปัญหา {count} คน", { count: openDisputes }), note: app ? t("ตัวกลางพักเงินไว้จนกว่าทีมงานจะตรวจสอบเสร็จ ลองคุยกับสมาชิกเพื่อแก้ปัญหา") : t("ตัวกลางพักเงินไว้จนกว่าทีมงานจะตรวจสอบเสร็จ ลองคุยกับผู้ซื้อเพื่อแก้ปัญหา") })
    : "";
  if (shippedAt)
    return `<div class="receipt-owner">${softBox({ tone: "green", title: app ? t("ให้สิทธิ์แล้ว") : t("ส่งของแล้ว"), rows: [[app ? t("คุณแจ้งให้สิทธิ์") : t("คุณแจ้งส่งของ"), shortDate(shippedAt)], [app ? t("ยืนยันการใช้งานอัตโนมัติ") : t("ยืนยันรับของอัตโนมัติ"), shortDate(autoReceiptAt(shippedAt))]], note: app ? t("สมาชิกที่ไม่ได้แจ้งปัญหา จะถูกยืนยันให้อัตโนมัติ") : t("ผู้ซื้อที่ไม่ได้แจ้งปัญหา จะถูกยืนยันให้อัตโนมัติ") })}${problems}</div>`;
  return `<div class="receipt-owner">${canShip ? `<button class="button primary full summary-action-btn" data-action="${shipAction}" ${attrs}><span class="summary-btn-left">${icon(app ? "check" : "truck", 18)} <span>${app ? t("แจ้งว่าให้สิทธิ์แล้ว") : t("แจ้งว่าส่งของแล้ว")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span></button><p class="summary-receipt-note">${t(app ? "กดเมื่อสมาชิกเข้าใช้งานได้แล้ว ถ้าไม่มีใครแจ้งปัญหาภายใน {days} วัน ระบบจะยืนยันให้อัตโนมัติและปล่อยเงินให้คุณ" : "กดเมื่อส่งของหรือส่งมอบสิทธิ์แล้ว ถ้าผู้ซื้อไม่แจ้งปัญหาภายใน {days} วัน ระบบจะยืนยันรับของให้อัตโนมัติและปล่อยเงินให้คุณ", { days: AUTO_RECEIPT_DAYS })}</p>` : ""}${problems}</div>`;
}
/** "รายงานปัญหา" from the account page: tells the team something in the app is wrong. */
function appProblemDialog() {
  const topics = ["ใช้งานแอปไม่ได้ / มีบัค", "ปัญหาการชำระเงิน", "ปัญหากับกลุ่มหรือสมาชิก", "บัญชีและการเข้าสู่ระบบ", "อื่น ๆ"];
  return `<dialog id="app-problem-dialog" class="form-dialog problem-dialog app-problem-dialog" aria-labelledby="app-problem-title"><form method="dialog" id="app-problem-form"><div class="dialog-heading"><div><h2 id="app-problem-title">${t("รายงานปัญหา")}</h2><p>${t("แจ้งทีมงานเมื่อเจอปัญหาในการใช้งาน ทีมงานจะตรวจสอบและติดต่อกลับ")}</p></div><button type="button" class="dialog-close" data-action="close-dialog" aria-label="${t("ปิด")}">✕</button></div><fieldset class="problem-reasons">${topics.map((topic, i) => `<label><input type="radio" name="topic" value="${escape(topic)}" ${i === 0 ? "checked" : ""}/><span>${t(topic)}</span></label>`).join("")}</fieldset><label>${t("รายละเอียด")}<textarea name="message" minlength="5" maxlength="1000" required placeholder="${t("เช่น กดปุ่มยืนยันยอดแล้วไม่มีอะไรเกิดขึ้น / หน้าไหน ทำอะไรอยู่")}"></textarea></label><div class="dialog-actions"><button type="button" class="button outline" data-action="close-dialog">${t("ยกเลิก")}</button><button type="submit" class="button danger">${t("ส่งรายงาน")}</button></div></form></dialog>`;
}
/** Dialog for reporting a problem; the submit button carries the same data attributes. */
function problemDialog(attrs, app = false) {
  const reasons = app ? ["ยังไม่ได้รับสิทธิ์ใช้งาน", "เข้าใช้งานไม่ได้", "ใช้งานได้ไม่ครบตามที่ตกลง", "สิทธิ์หมดก่อนกำหนด"] : ["ยังไม่ได้รับของ", "ของไม่ตรงตามที่ตกลง", "ของเสียหาย / ใช้งานไม่ได้", "ได้ไม่ครบจำนวน"];
  return `<dialog id="problem-dialog" class="form-dialog problem-dialog" aria-labelledby="problem-title"><form method="dialog" id="problem-form" ${attrs}><div class="dialog-heading"><div><h2 id="problem-title">${t("แจ้งปัญหา")}</h2><p>${t("ตัวกลางจะพักเงินไว้ก่อน แล้วทีมงานจะติดต่อทั้งสองฝ่ายเพื่อตรวจสอบ")}</p></div><button type="button" class="dialog-close" data-action="close-dialog" aria-label="${t("ปิด")}">✕</button></div><fieldset class="problem-reasons">${reasons.map((reason, i) => `<label><input type="radio" name="reasonType" value="${escape(reason)}" ${i === 0 ? "checked" : ""}/><span>${t(reason)}</span></label>`).join("")}</fieldset><label>${t("รายละเอียด")}<textarea name="reasonDetail" maxlength="800" placeholder="${app ? t("เช่น ล็อกอินไม่ได้ตั้งแต่เมื่อวาน") : t("เช่น สั่งไป 2 ชิ้น ได้มา 1 ชิ้น")}"></textarea></label>${supabaseConfigured ? `<label class="slip-photo"><img data-problem-preview src="data:," alt="${t("รูปที่แนบ")}" hidden/><span>${icon("plus", 20)}<em data-problem-label>${t("แนบรูป (ถ้ามี)")}</em></span><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" data-problem-photo/></label>` : ""}<div class="dialog-actions"><button type="button" class="button outline" data-action="close-dialog">${t("ยกเลิก")}</button><button type="submit" class="button primary">${t("ส่งเรื่องให้ตัวกลาง")}</button></div></form></dialog>`;
}
const SALE_STATUS = {
  ordered: ["รอโอนเงิน", "is-waiting"],
  reported: ["แจ้งโอนแล้ว รอตัวกลางตรวจยอด", "is-waiting"],
  waiting_shipment: ["ตัวกลางรับเงินแล้ว รอส่งของ", "is-progress"],
  shipped: ["ส่งของแล้ว รอผู้ซื้อยืนยัน", "is-progress"],
  received: ["ผู้ซื้อได้รับของแล้ว", "is-done"],
  auto_received: ["ยืนยันรับของอัตโนมัติแล้ว", "is-done"],
  disputed: ["แจ้งปัญหา · เงินถูกพักไว้", "is-problem"],
  refunded: ["ตัวกลางคืนเงินผู้ซื้อแล้ว", "is-problem"],
};
/** One sale order's state: payment first, then shipping and receipt (see receiptState). */
function saleStatus(g, id) {
  const paid = g.salePayments?.[id] || "ordered";
  if (paid === "ordered" || paid === "reported") return paid;
  const order = g.saleOrders?.[id] || {};
  return receiptState({ received: paid === "received", shippedAt: order.shippedAt, dispute: order.dispute });
}
/** A sale listing: buyers pick a quantity and pay through the platform; the seller sees each order. */
function salePage(g, p, id) {
  const me = state.user?.id;
  const isSeller = g.ownerId === me;
  const bought = !isSeller && g.members.includes(me);
  const amounts = shares(g);
  const buyers = g.members.filter((memberId) => memberId !== g.ownerId);
  const sold = takenUnits(g), left = openUnits(g);
  const soldOut = left === 0;
  const closed = g.status === "cancelled";
  const counted = buyers.filter((buyer) => saleStatus(g, buyer) !== "refunded");
  const payout = ownerPayout(counted.map((buyer) => amounts[buyer])); // commission always applies to sales: promo codes are for split groups only
  const released = ownerPayout(counted.filter((buyer) => receiptDone(saleStatus(g, buyer))).map((buyer) => amounts[buyer]));
  const openProblems = buyers.filter((buyer) => saleStatus(g, buyer) === "disputed").length;
  const price = g.costs.product, delivery = g.costs.delivery;
  const image = p.images?.[0] || g.images?.[0];
  const statusChip = (buyer) => {
    const [label, cls] = SALE_STATUS[saleStatus(g, buyer)];
    return `<span class="member-approval sale-status ${cls}">${t(label)}</span>`;
  };
  const buyerRows = buyers.length
    ? buyers.map((buyer) => isSeller || buyer === me
        ? `<div class="group-member-row"><span class="group-member-person"><span class="avatar small">${profileAvatarMarkup({ name: name(buyer), avatar: state.profiles?.[buyer]?.avatar || "" })}</span><span class="group-member-name"><strong>${escape(name(buyer))}${buyer === me ? ` (${t("คุณ")})` : ""}</strong><small class="member-units">${unitsLabel(g, buyer)}</small></span></span>${statusChip(buyer)}<b>${money(amounts[buyer])}</b>${isSeller && saleStatus(g, buyer) === "waiting_shipment" ? `<button type="button" class="button primary sale-ship-btn" data-action="sale-mark-shipped" data-id="${id}" data-buyer="${escape(buyer)}">${icon("truck", 16)} ${t("ส่งของแล้ว")}</button>` : ""}${isSeller && saleStatus(g, buyer) === "shipped" ? `<small class="sale-auto-note">${t("ยืนยันอัตโนมัติ {date}", { date: longDate(autoReceiptAt(g.saleOrders[buyer].shippedAt)) })}</small>` : ""}${isSeller && saleStatus(g, buyer) === "disputed" ? `<small class="sale-auto-note is-problem">${t("ปัญหาที่แจ้ง")}: ${escape(g.saleOrders[buyer].dispute.reason)}</small>` : ""}</div>`
        : "").join("") + (!isSeller && buyers.some((buyer) => buyer !== me) ? `<p class="sale-privacy-note">${t("รายชื่อผู้ซื้อคนอื่นเห็นเฉพาะผู้ขาย")}</p>` : "")
    : `<p class="sale-privacy-note">${t("ยังไม่มีคนซื้อ")}</p>`;
  const sellerCard = payoutCard({
    heading: t("ยอดขายของคุณ"),
    heroLabel: t("ยอดที่จะได้รับ"),
    net: payout.net,
    rows: [
      { icon: "tag", label: t("ยอดขายทั้งหมด ({sold}/{stock} ชิ้น)", { sold, stock: g.capacity }), value: money(payout.gross) },
      { icon: "percent", label: t("ค่าคอมมิชชั่น (2%)"), value: `−${money(payout.commission)}`, tone: "is-minus" },
      { icon: "wallet", label: t("ยอดสุทธิที่ได้รับ"), value: money(payout.net), tone: "is-total" },
      { icon: "check", label: t("พร้อมโอนแล้ว (ผู้ซื้อได้รับของ)"), value: money(released.net) },
    ],
    step: released.net > 0 ? 2 : payout.gross > 0 ? 1 : 0,
    extra: openProblems ? softBox({ tone: "red", icon: "alert-circle", title: t("มีผู้ซื้อแจ้งปัญหา {count} คน", { count: openProblems }), note: t("ตัวกลางพักเงินของคำสั่งซื้อนั้นไว้จนกว่าทีมงานจะตรวจสอบเสร็จ") }) : "",
    actions: !closed ? `<button class="payout-copy" data-action="copy-link" data-id="${id}">${icon("link", 22)}<span>${t("คัดลอกลิงก์ร้าน")}</span>${icon("copy", 22)}</button>` : "",
  });
  const status = saleStatus(g, me);
  const buyerCard = bought
    ? `<div class="summary-card sale-buyer-card is-${status}"><small>${t("คำสั่งซื้อของคุณ")} · ${unitsLabel(g, me)}</small><strong>${money(amounts[me])}</strong><p class="sale-status-line">${t(SALE_STATUS[status][0])}</p>
        ${status === "ordered" ? `<div class="group-payment-transfer sale-transfer"><div class="bank-payment-qr-frame"><img src="${BANK_PAYMENT_QR_SRC}" alt="${t("QR สำหรับโอนเงินเข้าบัญชี")}"/></div><div><small>${t("โอนเข้าบัญชีตัวกลาง")}</small><strong>${BANK_PAYMENT_RECIPIENT}</strong><small>${t("ยอดที่ต้องโอน")}</small><b>${money(amounts[me])}</b></div></div><button class="button primary full summary-action-btn" data-action="sale-report-paid" data-id="${id}"><span>${t("โอนแล้ว แจ้งตัวกลาง")}</span><span class="btn-arrow">${icon("arrow", 18)}</span></button><button class="button danger-soft full summary-action-btn" data-action="leave" data-id="${id}"><span class="summary-btn-left">${icon("back", 19)} <span>${t("ยกเลิกการซื้อ")}</span></span><span class="btn-arrow">${icon("arrow", 18)}</span></button>` : ""}
        ${status === "reported" && testMode ? `<button class="button outline full summary-action-btn" data-action="sale-mark-paid" data-id="${id}"><span>${t("(ทดสอบ) ให้ตัวกลางยืนยันรับเงิน")}</span><span class="btn-arrow">${icon("check", 18)}</span></button>` : ""}
        ${!["ordered", "reported"].includes(status) ? receiptPanel({ state: status, shippedAt: g.saleOrders?.[me]?.shippedAt, dispute: g.saleOrders?.[me]?.dispute, confirmAction: "sale-confirm-receipt", attrs: `data-id="${id}"` }) : ""}
        ${testMode && status === "shipped" ? `<button class="button outline full summary-action-btn test-only-btn" data-action="sale-skip-days" data-id="${id}"><span>${t("(ทดสอบ) ข้ามเวลาไป {days} วัน", { days: AUTO_RECEIPT_DAYS })}</span><span class="btn-arrow">${icon("clock", 18)}</span></button>` : ""}
        ${testMode && status === "disputed" ? `<div class="test-only-row"><button class="button outline summary-action-btn test-only-btn" data-action="sale-admin-resolve" data-outcome="released" data-id="${id}">${t("(ทดสอบ) แอดมินปล่อยเงินให้ผู้ขาย")}</button><button class="button outline summary-action-btn test-only-btn" data-action="sale-admin-resolve" data-outcome="refunded" data-id="${id}">${t("(ทดสอบ) แอดมินคืนเงินผู้ซื้อ")}</button></div>` : ""}
      </div>`
    : `<div class="summary-card sale-buy-card"><small>${t("ราคาต่อชิ้น")}</small><strong>${money(price)}</strong><p>${t("ค่าส่ง {amount} ต่อคำสั่งซื้อ", { amount: money(delivery) })}</p>${soldOut || closed ? `<p class="warning summary-warning"><span class="warning-icon">${icon("alert-circle", 20)}</span><span>${t("สินค้าหมดแล้ว")}</span></p>` : a(joinHref(id), `<span>${t("ซื้อเลย")}</span><span class="btn-arrow">${icon("arrow", 18)}</span>`, "button primary full summary-action-btn")}<div class="summary-info-box"><span class="info-icon">${icon("info", 22)}</span><span class="info-divider"></span><span>${t("จ่ายผ่านตัวกลาง เงินถึงผู้ขายเมื่อคุณยืนยันว่าได้รับของ")}</span></div></div>`;
  return `<div class="group-page sale-page">
    <nav class="breadcrumb product-breadcrumb" aria-label="${t("เส้นทางนำทาง")}">${a("/explore", t("สำรวจ"))}<span aria-hidden="true">/</span><span aria-current="page">${escape(g.name)}</span></nav>
    <div class="group-detail">
      <main class="group-detail-main">
        <section class="group-identity-card" aria-labelledby="group-title">
          <div class="group-heading-line"><div><h1 id="group-title">${escape(g.name)}</h1><p>${t("ขายโดย")} ${escape(name(g.ownerId).replace(/\s*\(หัวหน้ากลุ่ม\)$/, ""))}</p></div><span class="group-state ${soldOut ? "is-full" : "is-open"}">${soldOut ? t("ขายหมดแล้ว") : t("เปิดขาย")}</span></div>
          <div class="group-product-strip">${image ? `<div class="group-product-art"><img src="${escape(image)}" alt=""/></div>` : `<div class="group-product-art">${art(p)}</div>`}<div class="group-product-copy"><span>${t("ขายของ (ไม่หาร)")}</span><strong>${escape(p.title || g.name)}</strong><small>${escape(p.description || "")}</small></div><div class="group-product-price"><span>${t("ราคาต่อชิ้น")}</span><strong>${money(price)}</strong></div></div>
        </section>
        <section class="members-card group-members-card" aria-labelledby="buyers-heading">
          <div class="group-section-head"><div><h2 id="buyers-heading">${t("ขายแล้ว {sold} / {stock} ชิ้น", { sold, stock: g.capacity })}</h2><p>${isSeller ? t("ผู้ซื้อ {count} คน", { count: buyers.length }) : t("ซื้อได้ทีละหลายชิ้น")}</p></div><strong>${soldOut ? t("ขายหมดแล้ว") : t("เหลือ {count} ชิ้น", { count: left })}</strong></div>
          <div class="progress" role="progressbar" aria-label="${t("ขายแล้ว")}" aria-valuemin="0" aria-valuemax="${g.capacity}" aria-valuenow="${sold}"><span style="width:${(sold / g.capacity) * 100}%"></span></div>
          <div class="group-member-list">${buyerRows}</div>
        </section>
        <section class="cost-card group-cost-card"><h2>${t("ราคาและค่าส่ง")}</h2><div><span>${t("ราคาต่อชิ้น")}</span><b>${money(price)}</b></div><div><span>${t("ค่าส่ง (คิดครั้งเดียวต่อคำสั่งซื้อ)")}</span><b>${money(delivery)}</b></div><div><span>${t("มีขายทั้งหมด")}</span><b>${t("{count} ชิ้น", { count: g.capacity })}</b></div><p>${t("ผู้ซื้อไม่มีค่าธรรมเนียมเพิ่ม ตัวกลางหักค่าคอม 2% จากยอดที่ผู้ขายได้รับ")}</p></section>
      </main>
      <aside class="group-detail-aside">${isSeller ? sellerCard : buyerCard}</aside>
    </div>
  </div>`;
}
/** Join a unit group: pick how many parts, the price updates as you go. */
function unitJoinPage(g, id) {
  const open = openUnits(g);
  const price = unitJoinPrice(g, 1);
  const sale = saleMode(g), L = (split, sell) => t(sale ? sell : split);
  return `${title(L("ยืนยันการเข้าร่วม", "ยืนยันการซื้อ"), escape(g.name))}<div class="narrow"><div class="cost-card unit-join-card" data-unit-join data-id="${escape(id)}"><h2>${escape(g.name)}</h2>${sale ? `<div><span>${t("ราคาต่อชิ้น")}</span><b>${money(g.costs.product)}</b></div><div><span>${t("เหลือ")}</span><b>${t("{count} ชิ้น", { count: open })}</b></div><div><span>${t("ค่าส่ง (คิดครั้งเดียวต่อคำสั่งซื้อ)")}</span><b>${money(g.costs.delivery)}</b></div>` : `<div><span>${t("ราคาสินค้า")}</span><b>${money(g.costs.product)}</b></div><div><span>${t("แบ่งเป็น")}</span><b>${t("{count} ส่วน", { count: g.capacity })}</b></div><div><span>${t("เหลือให้จอง")}</span><b>${t("{count} ส่วน", { count: open })}</b></div><div><span>${t("ค่าส่ง (คิดครั้งเดียวต่อคน)")}</span><b>${money(g.costs.delivery)}</b></div>`}
    <div class="unit-picker"><span>${L("คุณจะเอากี่ส่วน", "จำนวนที่จะซื้อ")}</span><div class="unit-stepper"><button type="button" class="button outline" data-unit-step="-1" aria-label="${t("ลดจำนวนส่วน")}" disabled>−</button><output data-unit-count aria-live="polite">1</output><button type="button" class="button outline" data-unit-step="1" aria-label="${t("เพิ่มจำนวนส่วน")}" ${open <= 1 ? "disabled" : ""}>+</button></div></div>
    <div class="total"><span>${t("ยอดของคุณ")}</span><b data-unit-price>${money(price)}</b></div></div>
    <div class="info-box">${meetsFirst(g) ? `${t("จ่ายหัวกลุ่มเองตอนรับของ ไม่ต้องโอนผ่านเว็บ ไม่มีค่าธรรมเนียม")}<br>` : ""}${L("คุณจ่ายตามจำนวนส่วนที่เลือก ไม่มีค่าธรรมเนียม ยอดนี้ไม่เปลี่ยนเมื่อมีคนเข้าหรือออก", "จ่ายผ่านตัวกลาง ไม่มีค่าธรรมเนียมเพิ่ม เงินถึงผู้ขายเมื่อคุณยืนยันว่าได้รับของ")}</div><button class="button primary full" data-action="join" data-id="${id}" data-units="1">${L("ยืนยันเข้าร่วมกลุ่ม", "ยืนยันสั่งซื้อ")}</button>${a(`/groups/${id}`, L("กลับไปดูกลุ่ม", "กลับไปหน้าสินค้า"), "button outline full")}</div>`;
}
function joinPage(id) {
  const g = group(id);
  if (!g) {
    if (
      supabaseConfigured &&
      new URLSearchParams(location.search).has("invite")
    ) {
      if (!state.user) {
        sessionStorage.setItem(
          "harn-return",
          location.pathname + location.search,
        );
        return authRequiredView(
          t("ยืนยันการเข้าร่วมกลุ่ม"),
          t("เข้าสู่ระบบเพื่อดูรายละเอียดและเข้าร่วมกลุ่มจากลิงก์เชิญ"),
        );
      }
      return `<div class="empty"><h1>${t("คำเชิญไม่ถูกต้องหรือหมดอายุ")}</h1>${a("/explore", t("สำรวจกลุ่ม"), "button outline")}</div>`;
    }
    return notFound();
  }
  if (!requireAuth(joinHref(id)))
    return authRequiredView(
      t("ยืนยันการเข้าร่วมกลุ่ม"),
      t("เข้าสู่ระบบก่อนเพื่อเข้าร่วมกลุ่มและยืนยันยอด"),
    );
  if (g.members.includes(state.user.id))
    return `<div class="empty"><h1>${t("คุณอยู่ในกลุ่มนี้แล้ว")}</h1>${a(`/groups/${id}`, t("ดูกลุ่ม"), "button primary")}</div>`;
  if (joinsOver(g))
    return `<div class="empty"><h1>${t("กลุ่มนี้ไม่เปิดรับสมาชิกใหม่แล้ว")}</h1>${a(`/groups/${id}`, t("ดูกลุ่ม"), "button secondary")}</div>`;
  if (groupFull(g))
    return `<div class="empty"><h1>${t("กลุ่มนี้เต็มแล้ว")}</h1>${a(`/groups/${id}`, t("ดูกลุ่ม"), "button secondary")}</div>`;
  if (unitMode(g)) return unitJoinPage(g, id);
  const seatJoin = g.costs?.mode === SEAT_MODE;
  const count = seatJoin ? g.capacity : g.members.length + 1,
    costs = costBreakdown(g.costs, count),
    estimate = seatJoin ? joinEstimate(g) : Math.ceil(costs.total / count);
  return `${title(t("ยืนยันการเข้าร่วม"), escape(g.name))}<div class="narrow"><div class="cost-card"><h2>${escape(g.name)}</h2><div><span>${t("ราคาสินค้า")}</span><b>${money(costs.product)}</b></div>${isAppGroup(g) && !costs.delivery ? "" : `<div><span>${costs.deliveryPerMember === null ? t("ค่าส่ง") : t("ค่าส่ง {amount} × {count} คน", { amount: money(costs.deliveryPerMember), count })}</span><b>${money(costs.delivery)}</b></div>`}${costs.commissionFromOwner ? "" : `<div><span>${costs.deliveryPerMember === null ? t("ค่าบริการ") : t("ค่าธรรมเนียมแอป 2%")}</span><b>${money(costs.service)}</b></div>`}<div class="total"><span>${seatJoin ? t("ราคาที่นั่งของคุณ") : t("ยอดประมาณของคุณ")}</span><b>${money(estimate)}</b></div></div><div class="info-box">${meetsFirst(g) ? t("จ่ายหัวกลุ่มเองตอนรับของ ไม่ต้องโอนผ่านเว็บ ไม่มีค่าธรรมเนียม") : seatJoin ? t("คุณจ่ายเฉพาะราคาที่นั่ง ไม่มีค่าธรรมเนียม ยอดนี้ไม่เปลี่ยนเมื่อมีคนเข้าหรือออก") : t("เมื่อเข้าร่วม ระบบจะคำนวณยอดใหม่และให้สมาชิกทุกคน รวมถึงคุณ ยืนยันยอดรอบใหม่อีกครั้ง ยังไม่มีการเก็บเงินจริง")}</div><button class="button primary full" data-action="join" data-id="${id}">${t("ยืนยันเข้าร่วมกลุ่ม")}</button>${a(`/groups/${id}`, t("กลับไปดูกลุ่ม"), "button outline full")}</div>`;
}
// ---- /deals: a chat. A search is answered with each store's cheapest price; a pasted
// store link opens the create-group form. The chat lives in memory until the page is reloaded. ----
const dealChat = [];
let dealChatQuery = "", dealDraft = "";
const lastDeal = () => dealChat.findLast((message) => message.deal)?.deal || null;
const dealShare = (item) => item.link
  ? a(`/groups/create?${escape(new URLSearchParams({ link: item.link, title: item.name.slice(0, 100) }).toString())}`, t("หาคนหาร"), "button primary")
  : `<button class="button primary" type="button" data-deal-share="${escape(item.open)}" data-title="${escape(item.name.slice(0, 100))}">${t("หาคนหาร")}</button>`;
function dealProductRow(item, store = "") {
  return `<li class="deal-row">${item.image ? `<img src="${escape(item.image)}" alt="" loading="lazy" referrerpolicy="no-referrer"/>` : `<span class="deal-picture-blank">${icon("package", 24)}</span>`}<div class="deal-row-copy"><span><b>${escape(store || item.store)}</b>${item.price ? ` <strong>฿${item.price.toLocaleString("en-US")}</strong>` : ""}</span><a href="${escape(item.offerLink)}" target="_blank" rel="noopener noreferrer nofollow sponsored">${escape(item.name)}</a><small>${[item.clip ? t("คลิปใน TikTok") : "", item.price ? "" : t("เช็คราคาที่ร้าน"), item.promo === false ? t("อาจไม่ใช่ 1 แถม 1") : ""].filter(Boolean).join(" · ")}</small>${item.tooCheap ? `<small class="deal-warning">${t("⚠ ราคาถูกผิดปกติ เช็คของแท้ก่อนซื้อ")}</small>` : ""}</div>${dealShare(item)}</li>`;
}
// What this person would pay per seat, part or item: the same figures as groupCard.
function dealGroupPrice(g) {
  if (saleMode(g)) return g.costs.product;
  if (unitMode(g)) return joinEstimate(g);
  if (g.members.includes(state.user?.id)) return shares(g)[state.user.id];
  const count = g.members.length + 1;
  return seatPriced(g.costs) ? joinEstimate(g) : Math.ceil(totalCost(g.costs, count) / count);
}
// Open public groups for this search, within the budget: what was asked for, then close ones,
// cheapest first.
function dealGroups(deal) {
  return state.groups
    .filter((g) => g.visibility === "public" && g.status !== "cancelled" && !joinsOver(g) && !g.orderId && !groupFull(g))
    .map((g) => {
      const p = listing(g.listingId);
      const level = matchLevel(g.name, (g.categories?.length ? g.categories : [g.category || p?.category || ""]).join(" "), deal.keywords);
      return { g, level, price: level ? dealGroupPrice(g) : 0 };
    })
    .filter(({ level, price }) => level && (!deal.maxPrice || price <= deal.maxPrice * 100))
    .sort((x, y) => y.level - x.level || x.price - y.price);
}
function dealGroupRow({ g, price, level }) {
  const sale = saleMode(g), units = unitMode(g), count = openUnits(g), member = g.members.includes(state.user?.id);
  const left = sale ? t("เหลือ {count} ชิ้น", { count }) : units ? t("เหลือ {count} ส่วน", { count }) : t("ว่างอีก {count} ที่", { count });
  const image = isLocalImage(g.images?.[0]) ? `<img src="${g.images[0]}" alt="" loading="lazy"/>` : `<span class="deal-picture-blank">${icon("users", 26)}</span>`;
  return `<li class="deal-row">${image}<div class="deal-row-copy"><b>${escape(g.name)}</b><span><strong>${money(price)}</strong> ${sale ? t("/ชิ้น") : units ? t("/ส่วน") : t("/คน")}</span><small>${level === 1 ? `${t("ใกล้เคียง")} · ` : ""}${left}${g.billing === "monthly" ? ` · ${t("รายเดือน")}` : ""}</small></div>${a(`/groups/${encodeURIComponent(g.id)}`, member ? t("ดูกลุ่ม") : sale ? t("ดูสินค้า / ซื้อ") : t("เข้าร่วมเลย"), `button ${member ? "outline" : "primary"}`)}</li>`;
}
// Answers about the site. Same facts as the "why" section and the group page.
// First line = headline. "1." = step, "!" = caution, other lines = bullets, **x** = bold.
const DEAL_HELP = {
  what: "เว็บหาคนมา**หารค่าของ**ด้วยกัน\nเช่น ซื้อ **1 แถม 1** แล้วแบ่งกันคนละชิ้น\nหรือหารแอปรายเดือน\nแชตนี้ช่วย**หาของมาหาร**ให้",
  safe: "เงินพักที่กองกลาง ไม่ได้โอนตรงให้หัวกลุ่ม\nแอดมิน**ตรวจสลิปทุกใบ**\nหัวกลุ่มได้เงินเมื่อคุณ**ยืนยันว่าได้ของ** หรือครบ **{days} วัน**โดยไม่มีการแจ้งปัญหา\n!ของที่กดไปซื้อเองที่ร้าน ร้านนั้นเป็นคนดูแล",
  refund: "ของไม่มาหรือไม่ตรงปก กด “แจ้งปัญหา”\nกดในหน้ากลุ่ม ภายใน **{days} วัน**หลังส่งของ\nเงินจะ**พักไว้ก่อน** แล้วทีมงานตรวจสอบและตัดสินว่าคืนเงินหรือไม่",
  fee: "คนร่วมหารไม่เสียค่าธรรมเนียม\nหัวกลุ่มถูกหัก **2%** จากเงินที่ได้รับ",
  pay: "สแกน QR โอนเข้ากองกลาง\n1. เข้ากลุ่มแล้ว**ยืนยันยอด**\n2. **สแกน QR** แล้วโอน\n3. **แนบสลิป** แอดมินจะตรวจให้",
  how: "หารกันง่ายๆ 4 ขั้น\n1. **เลือกกลุ่ม** หรือกด “หาคนหาร” เพื่อเปิดกลุ่มใหม่\n2. **ยืนยันยอด**\n3. **โอนเข้ากองกลาง**แล้วแนบสลิป\n4. ได้ของแล้ว**กดยืนยัน** หัวกลุ่มถึงจะได้เงิน",
  payout: "หัวกลุ่มได้เงินหลังสมาชิกได้ของ\nหัวกลุ่ม**ออกเงินซื้อของไปก่อน**\nได้เงินเมื่อสมาชิก**ยืนยันว่าได้ของ** หรือครบ **{days} วัน**หลังส่งโดยไม่มีการแจ้งปัญหา\nหักค่าคอม **2%**",
  create: "เปิดกลุ่มได้ใน 3 ขั้น\n1. กด **“หาคนหาร”** ที่สินค้า หรือ**วางลิงก์สินค้า**ในแชตนี้\n2. เข้าสู่ระบบ แล้วตั้ง**ราคาและจำนวนที่นั่ง**\n3. **แชร์ลิงก์**ชวนเพื่อน",
  leave: "ออกได้ ถ้ากลุ่มยังไม่ถูกล็อก\nกด **“ออกจากกลุ่ม”** ในหน้ากลุ่ม\nหัวกลุ่มต้อง**โอนสิทธิ์ให้คนอื่นก่อน**\n!ยอดของคนที่เหลืออาจถูกคิดใหม่ และถ้าจะกลับเข้ามาต้องรอที่ว่าง",
  login: "ดูกลุ่มและหาของได้เลย ไม่ต้องสมัคร\nจะ**เข้าร่วมหรือสร้างกลุ่ม** ต้องเข้าสู่ระบบก่อน\nใช้ **Google** หรือ**อีเมล**ก็ได้",
  plus: "ใช้ฟรีได้ หรือ Plus เดือนละ ฿49\n**ฟรี** จัดการพร้อมกันได้ 2 กลุ่ม\n**Plus** จัดการได้ 5 กลุ่ม\n!บางฟีเจอร์ของ Plus ยังขึ้นว่าเร็วๆ นี้ ดูได้ในหน้าแพ็กเกจ",
  contact: "ติดต่อทีมงานได้เลย\nอีเมล **harnkhong@gmail.com**\nโทร **061-545-0471**\nLINE กับ Instagram อยู่ท้ายหน้าเว็บ",
  prices: "ราคามาจากผลค้นหาของ Google\nราคาอาจ**เปลี่ยนหรือหมดโปรแล้ว**\n!เว็บไม่ได้ตรวจว่าเป็นของแท้ เช็คราคา รีวิว และร้านก่อนซื้อทุกครั้ง",
  unknown: "ไม่เข้าใจคำถามนี้\nถามได้เฉพาะ**เรื่องเว็บ HarnKhong**\nหรือพิมพ์**ชื่อสินค้า**ที่อยากหาร",
};
const DEAL_MISSED = "ยังหา “{what}” ไม่เจอ หรือไม่เข้าใจคำถาม\nลองพิมพ์**ชื่อสินค้าให้สั้นลง**\nหรือกดคำถามด้านล่าง";
function dealText(text) {
  const [head, ...lines] = text.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").split("\n");
  const steps = lines.filter((line) => /^\d\. /.test(line)), notes = lines.filter((line) => line.startsWith("!"));
  const points = lines.filter((line) => !steps.includes(line) && !notes.includes(line));
  return `<div class="deal-text"><p class="deal-head">${head}</p>${steps.length ? `<ol>${steps.map((line) => `<li>${line.slice(3)}</li>`).join("")}</ol>` : ""}${points.length ? `<ul>${points.map((line) => `<li>${line}</li>`).join("")}</ul>` : ""}${notes.map((line) => `<p class="deal-note">${line.slice(1)}</p>`).join("")}</div>`;
}
const DEAL_QUESTIONS = ["หารกันยังไง", "จ่ายเงินยังไง", "โกงไหม"];
const DEAL_STARTERS = ["หูฟังไร้สาย 1 แถม 1", "เสื้อยืด ไม่เกิน 200 บาท", "หาร Netflix", ...DEAL_QUESTIONS];
const dealStarters = (list = DEAL_STARTERS) => `<div class="deal-starters">${list.map((text) => `<button type="button" data-deal-ask="${escape(t(text))}">${t(text)}</button>`).join("")}</div>`;
// "Anything cheaper?" is answered from the last search, without a new one.
function dealCheaper({ deal, products, first, loading }) {
  const stores = cheapestByStore(products, deal), priced = stores.map((store) => store.product).filter(Boolean).sort((x, y) => x.price - y.price);
  const what = escape(deal.keywords), links = stores.filter((store) => store.sorted);
  return `<p>${loading ? t("ยังค้นราคา {what} อยู่ รอสักครู่", { what }) : priced.length ? t("{what} ที่ถูกสุดเท่าที่เจอคือชิ้นนี้ ร้านอาจมีที่ถูกกว่า ลองเปิดดูแบบเรียงราคาได้", { what }) : t("ยังไม่มีราคา {what} ให้เทียบ ลองเปิดดูที่ร้านแบบเรียงราคาได้", { what })}</p>
    ${priced.length && !loading ? `<ul class="deal-links">${dealProductRow(priced[0])}</ul>` : ""}
    <p class="deal-self">${t("เปิดดูแบบถูกสุดก่อน")}: ${links.map((link) => `<a href="${escape(link.href)}" target="_blank" rel="noopener noreferrer">${link.name}</a>`).join(" · ")}</p>`;
}
function dealReply({ deal, ai, products, first, loading, note, topics, about, starters, missed }) {
  if (loading) return `<div class="deal-thinking" role="status"><span class="deal-ring" aria-hidden="true"></span><span>${t("กำลังคิด")}</span><span class="deal-dots" aria-hidden="true"><i></i><i></i><i></i></span></div>`;
  if (topics) return topics.map((topic) => dealText(t(DEAL_HELP[topic], { days: AUTO_RECEIPT_DAYS }))).join("") + (topics.includes("unknown") ? dealStarters(DEAL_QUESTIONS) : "");
  if (about) return dealCheaper(about);
  if (note) return `<p>${t(note)}</p>${starters ? dealStarters() : ""}`;
  const groups = dealGroups(deal);
  const groupPart = groups.length ? `<p>${groups[0].level === 2 ? t("มีกลุ่มเปิดหารอยู่ {count} กลุ่ม เข้าร่วมได้เลย ไม่ต้องเปิดใหม่", { count: groups.length }) : t("ยังไม่มีกลุ่มที่ตรงเป๊ะ แต่มีกลุ่มใกล้เคียง {count} กลุ่ม", { count: groups.length })}</p><ul class="deal-links deal-groups">${groups.slice(0, 3).map(dealGroupRow).join("")}</ul>${groups.length > 3 ? `<p>${a(`/explore?q=${encodeURIComponent(deal.keywords)}`, t("ดูกลุ่มทั้งหมด"))}</p>` : ""}` : "";
  if (isSubscriptionSearch(deal)) return groupPart || `<p>${t("ยังไม่มีกลุ่มที่ตรงกับคำค้นนี้")} ${a("/requests/new", t("โพสต์หาของหาร"))}</p>`;
  if (missed && !groups.length) return `${dealText(t(DEAL_MISSED)).replace("{what}", () => escape(deal.keywords))}${dealStarters(DEAL_QUESTIONS)}<p class="deal-self">${t("อยากหาเอง?")} ${storeLinks(deal).map((link) => `<a href="${escape(link.href)}" target="_blank" rel="noopener noreferrer">${link.name}</a>`).join(" · ")}</p>`;
  const stores = cheapestByStore(products, deal), firstOf = (name) => (first || []).find((item) => item.store === name), found = stores.some((store) => store.product), linked = stores.some((store) => firstOf(store.name)), promoFound = stores.some((store) => (store.product || firstOf(store.name))?.promo);
  // A product without a price may be over the budget, so the budget is not claimed for it.
  const amount = deal.maxPrice?.toLocaleString("en-US"), unpriced = stores.some((store) => !store.product && firstOf(store.name));
  const what = `<b class="deal-what">${escape([deal.keywords, deal.promo === "bogo" ? t("1 แถม 1") : deal.promo === "discount" ? t("ลดราคา") : "", amount && !unpriced ? t("งบไม่เกิน {amount} บาท", { amount }) : ""].filter(Boolean).join(" "))}</b>`;
  const best = new Set(stores.map((store) => store.product)), more = (products || []).filter((item) => !best.has(item));
  const rows = stores.map(({ name, href, sorted, product }) => product ? dealProductRow(product, name)
    : firstOf(name) ? dealProductRow(firstOf(name), name)
    : `<li class="deal-row"><span class="deal-picture-blank">${icon("tag", 22)}</span><div class="deal-row-copy"><b>${name}</b><small>${t("ยังไม่มีราคาจากร้านนี้")}</small></div><a class="button outline" href="${escape(href)}" target="_blank" rel="noopener noreferrer">${sorted ? t("เปิดดูแบบถูกสุดก่อน") : t("เปิดดูที่ร้าน")}</a></li>`);
  return `${groupPart}<p>${groupPart && found ? `${t("หรือถ้าอยากเปิดกลุ่มใหม่")} ` : ""}${(found || linked) && !promoFound ? t("ยังไม่เจอ {what} แต่เจอสินค้าที่ตรงชื่อตามนี้", { what }) : found ? t("เจอ {what} แล้ว ถูกสุดที่เจอของแต่ละร้านตามนี้", { what }) : linked ? t("เจอ {what} แล้ว กดชื่อสินค้าไปหน้าสินค้าได้เลย", { what }) : t("ยังดึงราคา {what} มาให้ไม่ได้ กดเข้าไปดูที่ร้านได้เลย", { what })}${ai ? ` <small>${t("จัดคำค้นด้วย Gemini")}</small>` : ""}</p>
    ${amount && unpriced ? `<p>${t("ชิ้นที่ยังไม่มีราคาอาจเกินงบ {amount} บาท เช็คราคาที่ร้านก่อนซื้อ", { amount })}</p>` : ""}
    <ul class="deal-links">${rows.join("")}</ul>
    ${more.length ? `<details class="deal-more"><summary>${t("ตัวเลือกอื่น")} (${more.length})</summary><ul class="deal-links">${more.map((item) => dealProductRow(item)).join("")}</ul></details>` : ""}
    <p>${t("สนใจชิ้นไหนกด “หาคนหาร” หรือคัดลอกลิงก์สินค้ามาวางในแชตนี้ แล้วจะพาไปสร้างกลุ่มให้เลย")}</p>
    ${found || linked ? `<p class="deal-self">${t("อยากหาเอง?")} ${storeLinks(deal).map((link) => `<a href="${escape(link.href)}" target="_blank" rel="noopener noreferrer">${link.name}</a>`).join(" · ")}</p><p class="deal-fine">${t("ข้อมูลจากชื่อสินค้าที่ร้านตั้ง โปรอาจหมดแล้ว กรุณาเช็คที่ร้านก่อนซื้อ เราอาจได้ค่าแนะนำเมื่อคุณซื้อผ่านลิงก์นี้")}</p>` : `<p class="deal-fine">${t("ผลค้นหาในร้านอาจมีของที่ไม่ใช่โปรนี้ปนมา กรุณาเช็คก่อนซื้อ")}</p>`}`;
}
const dealTurn = (message, index) => `<div class="deal-turn" data-turn="${index}">${message.text ? `<div class="deal-bubble mine">${escape(message.text)}</div>` : ""}<div class="deal-bubble">${dealReply(message)}</div></div>`;
function showDealTurn(message) {
  const index = dealChat.indexOf(message), log = document.querySelector("#deal-log");
  if (!log || index < 0) return;
  const old = log.querySelector(`[data-turn="${index}"]`);
  if (old) old.outerHTML = dealTurn(message, index);
  else log.insertAdjacentHTML("beforeend", dealTurn(message, index));
  if (index === dealChat.length - 1) scrollDealLog();
}
// The newest question goes to the top of the log, so its answer is read from the start.
function scrollDealLog() {
  const log = document.querySelector("#deal-log"), turn = log?.lastElementChild;
  if (turn) log.scrollTop += turn.getBoundingClientRect().top - log.getBoundingClientRect().top - 12;
}
// The ring turns only while the search is really running, and never longer than these limits.
const DEAL_WORDS_MS = 10_000, DEAL_PRICES_MS = 25_000;
function finishDealTurn(message) {
  message.loading = false;
  showDealTurn(message);
  dealChat.filter((later) => later.about === message).forEach(showDealTurn);
  softMove(document.querySelector(`#deal-log [data-turn="${dealChat.indexOf(message)}"] .deal-bubble:last-child`),
    [{ opacity: 0, transform: "translateY(18px) scale(.97)" }, { opacity: 1, transform: "none" }], 520);
}
function addDealNote(text, note) {
  const message = { text, note };
  dealChat.push(message);
  return message;
}
// Every message except a store link: a search, a question, or something we could not read.
function answerDealMessage(text, read) {
  if (read.kind === "search") return addDealSearch(text, read);
  if (read.kind === "help" || read.kind === "cheaper") {
    const message = read.kind === "help" ? { text, topics: read.topics } : { text, about: dealChat.findLast((earlier) => earlier.deal) };
    dealChat.push(message);
    if (read.topics?.includes("unknown")) {
      message.loading = true;
      void loadDeal(message, cleanQuery(text));
    }
    return message;
  }
  return addDealNote(text, read.kind === "badLink" ? "ใช้ได้เฉพาะลิงก์จาก Shopee, Lazada หรือ TikTok" : read.kind === "thanks" ? "ยินดีเลย อยากหาอะไรอีก พิมพ์ชื่อสินค้ามาได้" : "บอกชื่อสินค้าที่อยากได้มาได้เลย เช่น เสื้อ หูฟัง ครีมกันแดด");
}
function addDealSearch(text, { query, deal }) {
  const message = { text, deal, ai: false, products: null, loading: true };
  dealChat.push(message);
  void loadDeal(message, query);
  return message;
}
// First the AI keywords (when set up), then the products for those keywords.
async function loadDeal(message, query) {
  try {
    const response = await fetch("/api/deal-search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
      signal: AbortSignal.timeout(DEAL_WORDS_MS),
    });
    const answer = await response.json();
    const help = answer?.ai === true && Array.isArray(answer.help) ? answer.help.filter((topic) => Object.hasOwn(DEAL_HELP, topic)) : [];
    if (response.ok && help.length) {
      message.topics = help;
      delete message.deal;
      dealChat.filter((later) => later.about === message).forEach((later) => { later.topics = ["unknown"]; });
    } else if (response.ok && answer?.ai === true && answer.deal?.keywords) {
      delete message.topics;
      message.ai = true;
      message.deal = normalizeDeal(answer.deal, query);
    }
  } catch {
    /* The built-in rules already understood the search. */
  }
  if (message.topics) return finishDealTurn(message);
  try {
    if (!isSubscriptionSearch(message.deal)) {
      const response = await fetch(`/api/deal-products?${new URLSearchParams({ q: message.deal.keywords.toLocaleLowerCase(), p: message.deal.promo })}`, { signal: AbortSignal.timeout(DEAL_PRICES_MS) });
      const answer = await response.json();
      if (response.ok && Array.isArray(answer?.products)) message.products = cleanProducts(answer.products, message.deal);
      if (response.ok) message.first = firstProducts(answer?.first, message.deal);
      // null means the stores could not be asked, an empty list that they have nothing like it.
      message.missed = response.ok && Array.isArray(answer?.products) && !answer.products.length && !message.first.length && !knowsProduct(message.deal.keywords);
    }
  } catch {
    /* The answer still opens each store's search. */
  }
  finishDealTurn(message);
}
function createFromStoreLink(url) {
  const next = new URLSearchParams({ link: url }), product = lastDeal()?.keywords;
  if (product) next.set("title", product);
  dealDraft = "";
  go(`/groups/create?${next}`);
}
function sendDealMessage(text) {
  const read = readChatMessage(text, lastDeal());
  if (read.kind === "link") return createFromStoreLink(read.url);
  const message = answerDealMessage(text, read);
  if (read.kind === "search") {
    // A reload or a shared address asks the same thing again.
    dealChatQuery = read.query;
    history.replaceState(history.state, "", `/deals?q=${encodeURIComponent(read.query)}`);
  }
  showDealTurn(message);
}
document.addEventListener("click", (event) => {
  const starter = event.target.closest?.("[data-deal-ask]");
  if (starter) sendDealMessage(starter.dataset.dealAsk);
});
document.addEventListener("input", (event) => {
  if (event.target.matches?.("#deal-chat-form input")) dealDraft = event.target.value;
});
document.addEventListener("paste", (event) => {
  if (!event.target.matches?.("#deal-chat-form input")) return;
  const link = parseStoreLink(event.clipboardData?.getData("text"));
  if (!link) return;
  event.preventDefault();
  createFromStoreLink(link.url);
});
// Products found through Google have no store link yet, so it is looked up on this click.
document.addEventListener("click", async (event) => {
  const button = event.target.closest?.("[data-deal-share]");
  if (!button || button.disabled) return;
  button.disabled = true;
  button.textContent = t("กำลังเปิด...");
  let link = null;
  try {
    const response = await fetch(`${button.dataset.dealShare}&json=1`);
    link = parseStoreLink((await response.json())?.url);
  } catch {
    /* Handled below. */
  }
  if (!button.isConnected) return;
  button.disabled = false;
  button.textContent = t("หาคนหาร");
  if (link) go(`/groups/create?${new URLSearchParams({ link: link.url, title: button.dataset.title })}`);
  else alertWarning(t("ยังดึงลิงก์ร้านไม่ได้ กดชื่อสินค้าเพื่อเปิดร้าน แล้วคัดลอกลิงก์มาวางในแชต"));
});
// The home search box. Ask AI on: a question for the deal chat. Off: a plain group search.
const ASK_AI_KEY = "harnkhong-ask-ai";
let askAi = true, askDraft = "", askExample = 0;
try {
  askAi = localStorage.getItem(ASK_AI_KEY) !== "off";
} catch {
  /* Storage can be blocked; the switch still works for this visit. */
}
const ASK_EXAMPLES = ["อยากได้หูฟัง 1 แถม 1 งบไม่เกิน 300 บาท", "หาเสื้อยืด 1 แถม 1", "ครีมกันแดด 1 แถม 1 ไม่เกิน 500 บาท", "กางเกงขายาวลดราคา"];
// Soft spring: goes a little past the end, then settles. Skipped when the person asked for less motion.
const SOFT_SPRING = "cubic-bezier(.34, 1.45, .5, 1)";
const softMove = (node, frames, duration = 560) => {
  if (!node?.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  node.animate(frames, { duration, easing: SOFT_SPRING });
};
function hopCat(box) {
  const cat = box.querySelector(".ask-cat");
  if (!cat) return;
  cat.classList.remove("hop");
  void cat.offsetWidth; // restarts the CSS animation
  cat.classList.add("hop");
}
const askPlaceholder = () => (askAi ? t(ASK_EXAMPLES[0]) : t("ค้นหากลุ่มหารที่คุณต้องการ..."));
function askBox() {
  return `<form class="ask-box" id="deal-search-form" data-ai="${askAi}"><span class="ask-mascot" aria-hidden="true"><span class="ask-cat"><i class="ear left"></i><i class="ear right"></i><i class="head"></i></span></span><div class="ask-card">
    <button class="ask-find" type="submit" aria-label="${t("ค้นหา")}">${icon("search", 22)}</button>
    <textarea name="q" rows="1" maxlength="500" enterkeyhint="search" placeholder="${askPlaceholder()}" aria-label="${t("ค้นหาสินค้าหรือบริการ")}">${escape(askDraft)}</textarea>
    <button class="ask-try" type="button" data-ask-try>${icon("sparkles", 20)} ${t("ลองดู")}</button>
    <label class="ask-switch">${icon("sparkles", 18)}<span>Ask AI</span><input type="checkbox" role="switch"${askAi ? " checked" : ""}/><i aria-hidden="true"></i></label>
    <button class="ask-send" type="submit" aria-label="${t("ส่ง")}">${icon("arrow", 24)}</button>
  </div></form>`;
}
document.addEventListener("change", (event) => {
  if (!event.target.matches?.(".ask-switch input")) return;
  askAi = event.target.checked;
  try {
    localStorage.setItem(ASK_AI_KEY, askAi ? "on" : "off");
  } catch {
    /* Not remembered. */
  }
  const box = event.target.closest(".ask-box"), card = box.querySelector(".ask-card");
  // Measured first, so a quick second click continues from the height on screen.
  const from = card.getBoundingClientRect().height;
  card.getAnimations().forEach((animation) => animation.cancel());
  box.dataset.ai = String(askAi);
  box.elements.q.placeholder = askPlaceholder();
  softMove(card, [{ height: `${from}px`, overflow: "hidden" }, { height: `${card.getBoundingClientRect().height}px`, overflow: "hidden" }]);
  softMove(box.elements.q, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], 460);
  box.querySelectorAll(askAi ? ".ask-try, .ask-send" : ".ask-find").forEach((button) =>
    softMove(button, [{ opacity: 0, transform: "translateY(14px) scale(.7)" }, { opacity: 1, transform: "none" }]));
  hopCat(box);
});
document.addEventListener("input", (event) => {
  if (event.target.matches?.(".ask-box textarea")) askDraft = event.target.value;
});
document.addEventListener("keydown", (event) => {
  // Enter sends. While Thai or another input method is still composing, it only confirms the word.
  if (event.key !== "Enter" || event.shiftKey || event.isComposing || !event.target.matches?.(".ask-box textarea")) return;
  event.preventDefault();
  event.target.form.requestSubmit();
});
document.addEventListener("click", (event) => {
  const cat = event.target.closest?.(".ask-mascot");
  if (cat) return hopCat(cat.closest(".ask-box"));
  const box = event.target.closest?.("[data-ask-try]")?.closest(".ask-box");
  if (!box) return;
  askDraft = box.elements.q.value = t(ASK_EXAMPLES[askExample++ % ASK_EXAMPLES.length]);
  box.elements.q.focus();
});
function dealsPage() {
  const q = cleanQuery(new URLSearchParams(location.search).get("q"));
  if (!dealChat.length) dealChat.push({ text: "", note: "อยากหารอะไรดี? พิมพ์ชื่อสินค้ามาได้เลย เดี๋ยวหา 1 แถม 1 ที่ถูกที่สุดให้ หรือจะถามเรื่องเว็บก็ได้", starters: true });
  if (q && q !== dealChatQuery) {
    dealChatQuery = q;
    answerDealMessage(q, readChatMessage(q, lastDeal()));
  }
  const shown = document.querySelector("#deal-log"), kept = shown?.childElementCount === dealChat.length ? shown.scrollTop : null;
  requestAnimationFrame(() => {
    const log = document.querySelector("#deal-log");
    if (log && kept !== null) log.scrollTop = kept;
    else scrollDealLog();
    if (!shown) softMove(log?.closest(".deal-chat"), [{ opacity: 0, transform: "translateY(56px) scale(.96)" }, { opacity: 1, transform: "none" }], 620);
  });
  return `<section class="deal-chat" aria-labelledby="deal-chat-heading">
    <header><span>${icon("sparkles", 20)}</span><h1 id="deal-chat-heading">${t("ผู้ช่วยหาดีล")}</h1></header>
    <div id="deal-log" role="log" aria-live="polite" tabindex="0" aria-label="${t("ผู้ช่วยหาดีล")}">${dealChat.map(dealTurn).join("")}</div>
    <form id="deal-chat-form"><input name="q" value="${escape(dealDraft)}" maxlength="1000" autocomplete="off" placeholder="${t("ถามเรื่องเว็บ พิมพ์ชื่อสินค้า หรือวางลิงก์")}" aria-label="${t("ถามเรื่องเว็บ พิมพ์ชื่อสินค้า หรือวางลิงก์")}"/><button class="button primary" type="submit">${t("ส่ง")}</button></form>
  </section>`;
}
function createPage() {
  if (!requireAuth(location.pathname + location.search))
    return authRequiredView(
      t("สร้างกลุ่มหารใหม่"),
      t("กำหนดจำนวนคนและค่าใช้จ่ายให้ชัดก่อนชวนเพื่อน"),
    );
  const params = new URLSearchParams(location.search),
    requested = params.get("product"),
    // From /deals. Only links to known stores are filled in, since anyone can write this URL.
    storeLink = parseStoreLink(params.get("link"))?.url || "",
    storeTitle = storeLink ? cleanQuery(params.get("title")).slice(0, 100) : "",
    allListings = listings(),
    requestedListing = allListings.find((item) => item.id === requested);
  // The owner fills every field themselves: no sample product, price or category is preset.
  const selected = requestedListing?.id || allListings[0]?.id;
  const selectedCategory = selectedCreateCategories[0] || "",
    selectedListing =
      allListings.find((item) => item.category === selectedCategory) ||
      listing(selected);
  const appType = isAppCreate();
  const today = new Date();
  const groupDateMin = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return `${title(t("สร้างกลุ่มหารของ"), t("ชวนเพื่อนมาหารค่าใช้จ่าย เห็นยอดต่อคนก่อนสร้างกลุ่ม"))}<div class="create-group-layout"><form class="form-panel create-group-form" id="create-form" novalidate>
    <input type="hidden" name="requestId" value="${crypto.randomUUID()}"/><input type="hidden" name="listingId" value="${selectedListing?.id || selected || ""}"/><input type="hidden" name="category" value="${escape(selectedCategory)}"/>
    <nav class="create-stepper" aria-label="${t("ขั้นตอนการสร้างกลุ่ม")}">${[[1,"ข้อมูลสินค้า"],[2,"ตั้งค่ากลุ่ม"],[3,"สรุปกลุ่ม"]].map(([step,label])=>`<button type="button" data-action="create-step" data-step="${step}" aria-current="${createGroupStep===step?"step":"false"}" class="${createGroupStep===step?"active":""}"><span>${step}</span>${t(label)}</button>`).join("")}</nav>
    <section class="create-step-panel" data-create-step-panel="1" ${createGroupStep===1?"":"hidden"}>
      ${SALE_ENABLED ? `<div class="create-form-section listing-kind-section"><h2>${icon("sparkles",20)} ${t("คุณจะสร้างแบบไหน")}</h2><fieldset class="product-type-picker listing-kind-picker"><legend>${t("รูปแบบ")} <b>*</b></legend><label><input type="radio" name="listingKind" value="split" checked/><span>${icon("users",20)}<strong>${t("หารของ")}</strong><small>${t("ชวนคนมาหารค่าใช้จ่ายกัน")}</small></span></label><label><input type="radio" name="listingKind" value="sale"/><span>${icon("package",20)}<strong>${t("ขายของ (ไม่หาร)")}</strong><small>${t("ตั้งราคา จำนวน ค่าส่งเอง ขายผ่านตัวกลาง")}</small></span></label></fieldset></div>` : ""}<div class="create-form-section"><h2>${icon("package",20)} ${t("ข้อมูลสินค้า")}</h2><fieldset class="product-type-picker"><legend>${t("ประเภทสินค้า")} <b>*</b></legend><label><input type="radio" name="productType" value="physical" ${appType ? "" : "checked"}/><span>${icon("package",20)}<strong>${t("สินค้าทั่วไป")}</strong><small>${t("มีการจัดส่ง")}</small></span></label><label><input type="radio" name="productType" value="digital" ${appType ? "checked" : ""}/><span>${icon("lock",20)}<strong>${t("แอปพลิเคชัน / ดิจิทัล")}</strong><small>${t("รายวัน รายเดือน ไม่มีการจัดส่ง")}</small></span></label></fieldset>
      <div class="image-editor"><h3>${t("รูปสินค้า")} <b class="required-mark">*</b><small>${t("ต้องเพิ่มอย่างน้อย 1 รูป · สูงสุด 4 รูป")}</small></h3><label class="image-upload create-group-dropzone"><span class="create-group-upload-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4m0 0L8 8m4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg></span><strong>${t("คลิกเพื่ออัปโหลด หรือลากรูปมาวาง")}</strong><small>${t("JPG, PNG หรือ WebP · ไม่เกิน 5 MB ต่อรูป · ระบบย่อรูปให้อัตโนมัติ")}</small><span class="create-group-browse">${icon("plus",16)} ${t("เลือกไฟล์")}</span><input id="group-images" type="file" accept="image/jpeg,image/png,image/webp" multiple aria-label="${t("เลือกรูปสินค้า")}"/></label><div id="image-draft">${gallery(groupImages,true)}</div><p id="image-upload-status" role="status"></p></div>
      <label>${t("ชื่อสินค้า")} <b>*</b><input name="productTitle" maxlength="100" required value="${escape(storeTitle)}" placeholder="${t("เช่น คีย์บอร์ดสำหรับทำงาน")}"/></label>
      <label>${t("ลิงก์สินค้า")} <small>${t("ไม่บังคับ")}</small><input name="productUrl" type="url" maxlength="500" value="${escape(storeLink)}" placeholder="https://"/></label>
      <label>${t("รายละเอียดสินค้า")} <small>${t("ไม่บังคับ")}</small><textarea name="productDescription" maxlength="1000" placeholder="${t("เช่น ขนาด สี จำนวน หรือเงื่อนไขที่สมาชิกควรรู้")}"></textarea></label>
      <fieldset class="category-picker"><legend>${t("หมวดหมู่สินค้า")} <b>*</b></legend><div class="selected-categories" id="selected-categories">${createCategoryTags()}</div><div class="category-options" ${appType ? "hidden" : ""}>${CREATE_CATEGORY_NAMES.map((category) => `<button type="button" class="category-option ${selectedCreateCategories.includes(category) ? "selected" : ""}" data-action="toggle-category" data-category="${escape(category)}" aria-pressed="${selectedCreateCategories.includes(category)}">${t(category)}</button>`).join("")}</div></fieldset>
      <label id="other-category-wrap" ${selectedCreateCategories.includes("อื่น ๆ (ระบุชื่อเอง)") ? "" : "hidden"}>${t("ระบุชื่อหมวดหมู่")}<input name="otherCategory" maxlength="60" ${selectedCreateCategories.includes("อื่น ๆ (ระบุชื่อเอง)") ? "required" : ""} placeholder="${t("ระบุชื่อหมวดหมู่")}"/></label>
      <div class="digital-product-fields" id="digital-product-fields" hidden><label>${t("แพลตฟอร์ม")} <b>*</b><select name="digitalPlatform"><option value="">${t("เลือกแพลตฟอร์ม")}</option><option value="${t("ทุกแพลตฟอร์ม")}">${t("ทุกแพลตฟอร์ม")}</option>${["iOS","Android","Windows","macOS","Website"].map(x=>`<option>${x}</option>`).join("")}</select></label><div class="form-grid"><label>${t("ประเภทบริการ")} <b>*</b><select name="digitalService"><option value="">${t("เลือกประเภท")}</option>${["Subscription","License","In-app Purchase"].map(x=>`<option>${x}</option>`).join("")}</select></label><label>${t("ระยะเวลาใช้งาน")} <b>*</b><input name="usageDuration" maxlength="60" placeholder="${t("เช่น 1 วัน, 7 วัน, 1 เดือน")}"/></label></div><div class="form-grid"><label>${t("สิทธิ์ที่แชร์ได้")} <b>*</b><input name="sharedSeats" type="number" min="2" max="20" placeholder="${t("เช่น 2")}"/></label><label>${t("เงื่อนไขการแชร์")} <small>${t("ไม่บังคับ")}</small><input name="sharingConditions" maxlength="300" placeholder="${t("เช่น ใช้ได้พร้อมกัน 2 เครื่อง")}"/></label></div></div></div>
      <div class="create-step-actions"><span></span><button type="button" class="button primary" data-action="create-step" data-step="2">${t("ต่อไป: ตั้งค่ากลุ่ม")} ${icon("arrow",18)}</button></div>
    </section>
    <section class="create-step-panel" data-create-step-panel="2" ${createGroupStep===2?"":"hidden"}>
      <div class="create-form-section"><h2>${icon("users",20)} ${t("ตั้งค่ากลุ่ม")}</h2><label>${t("ชื่อกลุ่ม")} <b>*</b><input name="name" maxlength="70" required placeholder="${t("เช่น หารค่าสมัครกับเพื่อน")}"/></label><div data-kind-field="split"><div class="form-grid"><label>${t("สมาชิกขั้นต่ำ")} <b>*</b><input name="minimumMembers" type="number" min="2" max="6" placeholder="${t("เช่น 3")}" required/></label><label>${t("สมาชิกสูงสุด")} <b>*</b><input name="capacity" type="number" min="2" max="6" placeholder="${t("เช่น 4")}" required/></label></div><fieldset class="visibility-picker billing-picker"><legend>${t("รูปแบบการจ่าย")} <b>*</b></legend><label><input type="radio" name="billing" value="one_time" checked/><span>${t("รอบเดียวจบ")}</span></label><label><input type="radio" name="billing" value="monthly"/><span>${t("จ่ายรายเดือน")}</span></label><small>${t("รายเดือน: ยอดต่อที่นั่งคงที่ทุกเดือน ทุกคนยืนยันเดือนละครั้ง")}</small></fieldset><label data-billing-field="one_time">${t("วันปิดรับสมาชิก")} <b>*</b><input name="closesAt" type="date" min="${groupDateMin}" required/></label><fieldset class="payday-picker" data-billing-field="monthly" hidden><legend>${t("จ่ายทุกวันที่")} <b>*</b></legend>${payDayGrid(null, true)}<small>${t("สมาชิกต้องจ่ายภายในวันนี้ของทุกเดือน ระบบเตือนล่วงหน้า 1 วัน (เลือกได้ 1–28 เพราะบางเดือนไม่มีวันที่ 29–31)")}</small></fieldset></div><fieldset class="visibility-picker"><legend>${t("การมองเห็นกลุ่ม")}</legend>${[["public","สาธารณะ"],["link","เฉพาะผู้มีลิงก์"],["private","ส่วนตัว"]].map(([value,label])=>`<label><input type="radio" name="visibilityMode" value="${value}" ${value==="public"?"checked":""}/><span>${t(label)}</span></label>`).join("")}</fieldset><label>${t("หมายเหตุถึงสมาชิก")} <small>${t("ไม่บังคับ")}</small><textarea name="memberNote" maxlength="500" placeholder="${t("เช่น นัดโอนภายใน 2 วันหลังครบจำนวน")}"></textarea></label></div>
      <div class="create-form-section"><h2>${icon("calc",20)} ${t("ค่าใช้จ่าย")}</h2>${SALE_ENABLED ? `<div class="form-grid" data-kind-field="sale"><label>${t("ราคาขายต่อชิ้น (บาท)")} <b>*</b><input name="salePrice" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="${t("เช่น 250")}" required/></label><label>${t("จำนวนที่มีขาย (ชิ้น)")} <b>*</b><input name="stock" type="number" inputmode="numeric" min="1" max="${MAX_STOCK}" step="1" placeholder="${t("เช่น 10")}" required/></label><label>${t("ค่าส่งต่อผู้ซื้อ 1 คน (บาท)")}<input name="saleDelivery" type="number" inputmode="decimal" min="0" step="0.01" placeholder="0.00"/><small>${t("ใส่ 0 ถ้าส่งฟรีหรือนัดรับ")}</small></label></div><p class="create-fee-note" data-kind-field="sale">${t("ผู้ซื้อจ่ายผ่านตัวกลาง ระบบหักค่าคอม 2% จากยอดขาย แล้วโอนให้คุณเมื่อผู้ซื้อยืนยันรับสินค้า โค้ดยกเว้นค่าคอมใช้ไม่ได้กับการขาย")}</p>` : ""}<div class="form-grid" data-kind-field="split"><label>${t("ราคาสินค้ารวม (บาท)")} <b>*</b><input name="product" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="${t("เช่น 1200")}" required/></label><label id="shipping-total-wrap">${t("ค่าจัดส่งรวม (บาท)")}<input name="shippingTotal" type="number" inputmode="decimal" min="0" step="0.01" placeholder="0.00"/></label></div><p class="create-fee-note" data-kind-field="split" data-split-fee-note>${t("ผู้ร่วมหารจ่ายเฉพาะราคาที่นั่ง แพลตฟอร์มหักค่าคอม 2% จากเงินที่สมาชิกโอน ก่อนโอนต่อให้คุณ")}</p><div class="preview-cost" id="create-preview"></div></div>
      <section class="create-form-section" id="physical-delivery-section"><h2>${icon("truck",20)} ${t("การรับสินค้า")}</h2><fieldset class="delivery-picker">${[["pickup","นัดรับ"],["ship_separately","จัดส่งให้สมาชิก"]].map(([value,label],i)=>`<label><input type="radio" name="deliveryMethod" value="${value}" ${i===0?"checked":""}/><span>${t(label)}</span></label>`).join("")}</fieldset><label id="pickup-location-wrap" hidden>${t("สถานที่นัดรับ")} <b>*</b><input name="pickupLocation" maxlength="180" placeholder="${t("ระบุสถานที่นัดรับ")}"/></label></section>
      <section class="create-form-section digital-handoff" id="digital-handoff-section" hidden><h2>${icon("lock",20)} ${t("วิธีให้สิทธิ์ใช้งาน")}</h2><p>${t("บอกว่าสมาชิกจะเข้าใช้งานได้ยังไงหลังจ่ายเงิน")}</p><textarea name="digitalHandoff" maxlength="500" placeholder="${t("เช่น ส่งคำเชิญทางอีเมลหลังชำระเงิน")}"></textarea></section>
      <div class="create-step-actions"><button type="button" class="button outline" data-action="create-step" data-step="1">${t("ย้อนกลับ")}</button><button type="button" class="button primary" data-action="create-step" data-step="3">${t("ตรวจสอบสรุป")} ${icon("arrow",18)}</button></div>
    </section>
    <section class="create-step-panel create-review-panel" data-create-step-panel="3" ${createGroupStep===3?"":"hidden"}><div class="create-form-section"><h2>${icon("check",20)} ${t("ตรวจสอบก่อนสร้างกลุ่ม")}</h2><p>${t("ตรวจดูข้อมูลสินค้า จำนวนสมาชิก และยอดต่อคนให้เรียบร้อย")}</p><div id="create-review-summary"></div><div class="info-box">${t("การสร้างกลุ่มยังไม่มีการเรียกเก็บเงิน ระบบจะแสดงยอดให้สมาชิกยืนยันก่อนดำเนินการ")}</div><p id="create-error" class="create-error" role="alert" hidden></p></div><div class="create-step-actions"><button type="button" class="button outline" data-action="create-step" data-step="2">${t("ย้อนกลับ")}</button><button class="button primary" type="submit">${t("สร้างกลุ่ม")}</button></div></section>
  </form><aside class="create-group-summary" aria-live="polite"><div class="create-summary-heading"><h2>${t("สรุปกลุ่ม")}</h2>${icon("package",28)}</div><div class="create-summary-product"><div id="create-summary-image">${groupImages[0]?`<img src="${groupImages[0]}" alt=""/>`:icon("package",32)}</div><div><strong id="summary-product-title">${t("ชื่อสินค้า")}</strong><small id="summary-product-category">${selectedCategory ? escape(t(selectedCategory)) : "—"}</small></div></div><dl><div><dt>${t("ราคาสินค้า")}</dt><dd id="summary-product-price">—</dd></div><div id="summary-shipping-row"><dt>${t("ค่าจัดส่ง")}</dt><dd id="summary-shipping">—</dd></div><div><dt>${t("ค่าคอม 2% (หักจากเงินที่คุณได้รับ)")}</dt><dd id="summary-fee">—</dd></div><div class="summary-per-person"><dt>${t("ประมาณต่อคน")}</dt><dd id="summary-per-person">—</dd></div><div><dt>${t("สมาชิก")}</dt><dd id="summary-members">—</dd></div><div><dt>${t("ปิดรับสมาชิก")}</dt><dd id="summary-deadline">—</dd></div><div><dt>${t("วิธีรับ")}</dt><dd id="summary-delivery">—</dd></div><div><dt>${t("การมองเห็น")}</dt><dd id="summary-visibility">—</dd></div></dl><p>${t("ยอดต่อคนเป็นประมาณการเมื่อสมาชิกครบ")}</p></aside></div>`;
}
function secondhandCheckoutPage(id) {
  if (!requireAuth(`/checkout/secondhand/${encodeURIComponent(id)}`))
    return authRequiredView(
      t("สั่งซื้อสินค้า"),
      t("เข้าสู่ระบบก่อนสั่งซื้อสินค้า"),
    );
  const product = listing(id);
  if (!product || product.listingType !== "secondhand") return notFound();
  const pickup = [
    "นัดรับ",
    "รับสินค้าเอง",
    "นัดรับและจัดส่ง",
    "รับสินค้าเองหรือจัดส่ง",
  ].includes(product.delivery);
  const shipping = [
    "จัดส่ง",
    "นัดรับและจัดส่ง",
    "รับสินค้าเองหรือจัดส่ง",
  ].includes(product.delivery);
  const deliveryOptions = `${pickup ? `<option value="นัดรับ">${t("รับสินค้าเอง")}</option>` : ""}${shipping ? `<option value="จัดส่ง">${t("จัดส่ง")}</option>` : ""}`;
  const address = state.user?.address || {};
  const addressParts = [
    [t("บ้านเลขที่"), address.houseNo],
    [t("หมู่"), address.villageNo],
    [t("ซอย"), address.alley],
    [t("ถนน"), address.road],
    [t("ตำบล"), address.subdistrict],
    [t("อำเภอ"), address.district],
    [t("จังหวัด"), address.province],
    [t("รหัสไปรษณีย์"), address.postalCode],
  ].filter(([, value]) => String(value || "").trim());
  const reference = demoReference(),
    expires = Date.now() + 8 * 60 * 60 * 1000;
  const orderNumber = `HK${new Date().toISOString().slice(2, 10).replaceAll("-", "")}${crypto.randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase()}`;
  const coverImage = product.images?.[0] || product.image;
  const itemImage = coverImage
    ? `<img src="${escape(coverImage)}" alt="${escape(product.title)}"/>`
    : `<div class="checkout-product-art">${art(product)}</div>`;
  return `<div class="group-checkout-page secondhand-market-checkout"><div class="checkout-page-head"><div><span class="chip">${t("ตลาดมือสอง")}</span><h1>${t("สั่งซื้อสินค้า")}</h1></div>${a(`/products/${encodeURIComponent(product.id)}`, `← ${t("กลับไปดูสินค้า")}`, "checkout-back-link")}</div><div class="checkout-steps"><span class="active">1 · ${t("ตรวจสอบข้อมูล")}</span><i></i><span>2 · ${t("ชำระเงิน")}</span><i></i><span>3 · ${t("เสร็จสิ้น")}</span></div><form id="secondhand-checkout-form" data-id="${escape(product.id)}" data-price="${Number(product.price) || 0}" data-seller="${escape(product.sellerId)}" data-reference="${escape(reference)}" data-order-number="${escape(orderNumber)}" data-expires="${expires}" class="checkout-layout"><div class="checkout-info-column"><section class="checkout-panel"><h3>${icon("map-pin", 20)} ${t("ที่อยู่ในการจัดส่ง")}</h3><div class="checkout-address"><div class="checkout-address-contact"><strong>${escape(state.user?.name || "—")}</strong><span>${escape(address.phone || "—")}</span></div>${addressParts.length ? `<div class="checkout-address-details">${addressParts.map(([label, value]) => `<span><small>${escape(label)}</small><b>${escape(value)}</b></span>`).join("")}</div>` : `<p>${t("ยังไม่ได้ระบุที่อยู่")} · ${a("/profile", t("เพิ่มที่อยู่"), "checkout-address-edit")}</p>`}${addressParts.length ? a("/profile", t("แก้ไขที่อยู่"), "checkout-address-edit") : ""}</div></section><section class="checkout-panel"><h3>${icon("package", 20)} ${t("รายละเอียดสินค้า")}</h3><div class="checkout-product">${itemImage}<div><strong>${escape(product.title)}</strong><span>${t("สภาพ")}: ${escape(t(product.condition || "—"))}</span><span>${t("คำอธิบาย")}: ${escape(product.description || "—")}</span><label>${t("จำนวนสินค้า")}<input name="quantity" type="number" min="1" max="${Math.max(1, Number(product.quantity) || 1)}" value="1" required/></label><label>${t("วิธีรับสินค้า")}<select name="delivery" required>${deliveryOptions}</select></label></div><b>${money(product.price)}</b></div></section><section class="checkout-panel checkout-note"><h3>${icon("edit", 20)} ${t("หมายเหตุถึงผู้ขาย")}</h3><textarea name="note" maxlength="200" placeholder="${t("เช่น นัดรับ / ขอรูปเพิ่มเติม / สอบถามสภาพสินค้า...")}" aria-label="${t("หมายเหตุถึงผู้ขาย")}"></textarea><small>0 / 200</small></section></div><section class="checkout-panel checkout-pay-panel"><h3>${icon("package", 22)} ${t("ชำระเงิน")}</h3><p>${t("สแกน QR เพื่อชำระค่าสินค้า")}</p><div class="checkout-qr-row bank-transfer-qr-row"><div class="bank-payment-qr-frame"><img src="${BANK_PAYMENT_QR_SRC}" alt="${t("QR สำหรับโอนเงินเข้าบัญชี")}"/></div><div class="checkout-bank"><span>${t("ชื่อบัญชีรับโอน")}</span><strong>${BANK_PAYMENT_RECIPIENT}</strong><small>${t("โอนตามยอดชำระทั้งหมดด้านล่าง")}</small></div></div><div class="checkout-amount"><span>${t("ยอดชำระทั้งหมด")}</span><strong id="secondhand-checkout-total">${money(product.price)}</strong></div><div class="demo-expiry-box"><span>${t("กรุณาชำระภายใน")}<b>8 ${t("ชั่วโมง")}</b></span><strong class="demo-countdown">08 : 00 : 00</strong></div><small class="demo-expired-message" hidden>${t("หมดเวลาชำระเงิน กรุณาสร้างคำสั่งซื้อใหม่")}</small><small class="checkout-reference">${t("รหัสอ้างอิง")}: ${escape(reference)}</small><p class="payment-next-step-note">${t("หลังสร้างคำสั่งซื้อ ระบบจะแสดง QR ตัวกลางสำหรับขั้นตอนยืนยันแบบ Demo")}</p><button class="button primary full checkout-confirm-button" type="submit">${icon("check", 20)} ${t("ยืนยันการสั่งซื้อ")}</button></section></form></div>`;
}
function secondhandPaymentPendingPage() {
  let pending = null;
  try {
    pending = JSON.parse(
      sessionStorage.getItem("harnkhong-secondhand-pending") || "null",
    );
  } catch {
    /* Treat missing session data as no pending order. */
  }
  if (
    !pending?.orderNumber ||
    !pending?.listingId ||
    !Number.isFinite(Number(pending.expiresAt))
  )
    return notFound();
  const product = listing(pending.listingId) || pending;
  const image = pending.image || product.images?.[0] || product.image;
  const itemImage = image
    ? `<img src="${escape(image)}" alt="${escape(pending.title || product.title)}"/>`
    : `<div class="pending-order-image-placeholder">${icon("package", 34)}</div>`;
  const total = Number(pending.total) || 0;
  return `<section class="secondhand-pending-page"><div class="pending-page-decoration" aria-hidden="true">${icon("package", 150)}</div><header class="pending-page-heading"><span class="pending-payment-icon"><svg viewBox="0 0 96 76" fill="none" aria-hidden="true"><rect x="6" y="8" width="70" height="48" rx="8" stroke="currentColor" stroke-width="5"/><path d="M8 23h66M18 38h18M18 47h10" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>${icon("clock", 34)}</span><h1>${t("รอชำระเงิน")}</h1><p>${t("กรุณาชำระเงินและยืนยันยอดภายใน 8 ชั่วโมง")}<br/>${t("หลังจากสร้างคำสั่งซื้อ")}</p></header><article class="pending-order-card"><div class="pending-order-number"><strong>${t("เลขที่คำสั่งซื้อ")}</strong><b>${escape(pending.orderNumber)}</b></div><div class="pending-order-item">${itemImage}<div><strong>${escape(pending.title || product.title)}</strong><small>${pending.condition ? `${t("สภาพ")}: ${escape(t(pending.condition))} · ` : ""}${money(pending.unitPrice || product.price)} · ${t("{count} ชิ้น", { count: pending.quantity || 1 })}</small>${pending.description ? `<small>${t("คำอธิบาย")}: ${escape(pending.description)}</small>` : ""}</div><b>${money(total)}</b></div><div class="pending-order-total"><strong>${t("ยอดชำระทั้งหมด")}</strong><b>${money(total)}</b></div><div class="pending-order-countdown"><span>${icon("clock", 22)} ${t("เหลือเวลาชำระ")}</span><strong data-pending-deadline="${Number(pending.expiresAt)}">08:00:00</strong></div><p class="pending-order-expired" hidden>${t("หมดเวลาชำระเงิน กรุณาสร้างคำสั่งซื้อใหม่")}</p><section class="pending-payment-section"><h2>${t("ชำระเงินด้วย QR")}</h2><div class="pending-payment-qr-grid"><div class="pending-qr-card"><div class="bank-payment-qr-frame"><img src="${BANK_PAYMENT_QR_SRC}" alt="${t("QR สำหรับโอนเงินเข้าบัญชี")}"/></div><div><strong>${t("QR สำหรับโอนเงิน")}</strong><span>${t("ชื่อบัญชีรับโอน")}</span><b>${BANK_PAYMENT_RECIPIENT}</b><small>${money(total)} · ${t("รหัสอ้างอิง")}: ${escape(pending.reference || pending.orderNumber)}</small></div></div><div class="pending-qr-card pending-demo-qr-card"><img id="secondhand-pending-demo-qr" data-reference="${escape(pending.reference || pending.orderNumber)}" data-amount="${total}" data-expires="${Number(pending.expiresAt)}" data-listing-id="${escape(pending.listingId)}" data-order-number="${escape(pending.orderNumber)}" alt="${t("QR ตัวกลางสำหรับยืนยันคำสั่งซื้อแบบ Demo")}"/><div><strong>${t("QR ตัวกลาง (Demo)")}</strong><span>${t("สแกนเพื่อเปิดขั้นตอนยืนยันในระบบจำลอง")}</span><small>${t("QR นี้ใช้เปิดหน้าตรวจสอบและยืนยันสถานะคำสั่งซื้อ")}</small></div></div></div></section></article><div class="pending-order-actions">${a("/", `${icon("home", 20)} ${t("ไปหน้าแรก")}`, "button outline")}${a("/my-orders", `${icon("package", 20)} ${t("ไปหน้าคำสั่งซื้อของฉัน")}`, "button primary")}</div></section>`;
}
function secondhandPurchaseSuccessPage(listingId, orderNumber, amount, paidAt) {
  const product = listing(listingId) || {};
  const image = product.images?.[0] || product.image;
  const itemImage = image
    ? `<img src="${escape(image)}" alt="${escape(product.title || t("สินค้า"))}"/>`
    : `<div class="success-order-image-placeholder">${icon("package", 30)}</div>`;
  const dateText = new Date(Number(paidAt) || Date.now()).toLocaleString(
    locale === "en" ? "en-GB" : "th-TH",
    { dateStyle: "medium", timeStyle: "short" },
  );
  const confettiColors = [
    "#ff5918",
    "#ffc12e",
    "#1dbb22",
    "#27a9ed",
    "#ff6fa9",
  ];
  const confetti = Array.from({ length: 18 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / 18,
      distance = 34 + (index % 3) * 11;
    return `<i class="success-confetti-piece" style="--x:${Math.round(Math.cos(angle) * distance)}px;--y:${Math.round(Math.sin(angle) * distance)}px;--r:${index * 47}deg;--c:${confettiColors[index % confettiColors.length]}" aria-hidden="true"></i>`;
  }).join("");
  return `<section class="secondhand-success-page"><div class="success-page-decoration" aria-hidden="true">${icon("package", 150)}</div><header class="success-page-heading"><span class="success-bag-icon" aria-hidden="true"><span class="success-confetti" aria-hidden="true">${confetti}</span><svg viewBox="0 0 120 120" fill="none"><path d="M31 43h58l5 63H26l5-63Z" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/><path d="M43 45V33a17 17 0 0 1 34 0v12" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><circle cx="87" cy="85" r="22" fill="currentColor"/><path d="m77 85 7 7 13-15" stroke="white" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M98 21v-9m15 17 8-5m-25-8 5-8" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg></span><h1>${t("สั่งซื้อสำเร็จ!")}</h1><p>${t("ขอบคุณสำหรับการสั่งซื้อ คุณได้ชำระเงินเรียบร้อยแล้ว")}</p></header><article class="success-order-card"><div class="success-order-number"><strong>${t("เลขที่คำสั่งซื้อ")}</strong><b>${escape(orderNumber)}</b></div><div class="success-order-item">${itemImage}<div><strong>${escape(product.title || t("สินค้า"))}${product.listingType === "secondhand" ? ` (${t("มือสอง")})` : ""}</strong>${product.condition ? `<small>${t("สภาพ")}: ${escape(t(product.condition))}</small>` : ""}${product.description ? `<small>${t("คำอธิบาย")}: ${escape(product.description)}</small>` : ""}</div><b>${money(amount)}</b></div><div class="success-order-total"><strong>${t("ยอดชำระทั้งหมด")}</strong><b>${money(amount)}</b></div><div class="success-payment-status"><span class="success-check">✓</span><div><strong>${t("ชำระเงินแล้ว")}</strong><small>${t("วันที่ชำระ")}: ${escape(dateText)}</small></div></div></article><div class="success-order-actions">${a("/", `${icon("home", 20)} ${t("ไปหน้าแรก")}`, "button outline")}${a("/my-orders", `${icon("package", 20)} ${t("ไปหน้าคำสั่งซื้อของฉัน")}`, "button primary")}</div></section>`;
}
function secondhandPaymentApprovalPage(
  reference,
  amount,
  expires,
  listingId,
  orderNumber,
  expired,
) {
  const product = listing(listingId) || {};
  const image = product.images?.[0] || product.image;
  const itemImage = image
    ? `<img src="${escape(image)}" alt="${escape(product.title || t("สินค้า"))}"/>`
    : `<div class="success-order-image-placeholder">${icon("package", 30)}</div>`;
  return `<section class="secondhand-payment-approval-page"><article class="secondhand-payment-approval-card">${itemImage}<h1>${expired ? t("QR หมดอายุแล้ว") : t("ยืนยันการชำระเงิน")}</h1><p>${expired ? t("QR นี้หมดเวลายืนยันแล้ว กรุณาสร้างคำสั่งซื้อใหม่") : t("ตรวจสอบสินค้าและยอดชำระก่อนยืนยัน")}</p><div class="approval-order-row"><span>${t("สินค้า")}</span><strong>${escape(product.title || t("สินค้า"))}</strong></div><div class="approval-order-row"><span>${t("เลขที่คำสั่งซื้อ")}</span><strong>${escape(orderNumber)}</strong></div><div class="approval-order-amount"><span>${t("ยอดชำระทั้งหมด")}</span><strong>${money(amount)}</strong></div><div class="demo-pending-status"><span>${t("สถานะการยืนยัน")}</span><b>${t("รอยืนยัน")}</b></div>${expired ? "" : `<button type="button" class="button primary full" data-action="accept-demo-amount" data-ref="${escape(reference)}" data-amount="${amount}" data-expires="${expires}" data-secondhand="${escape(listingId)}">${t("ยืนยันการชำระเงิน")}</button>`}</article></section>`;
}
function initializeSecondhandPendingCountdown() {
  clearInterval(secondhandPendingTimer);
  const clock = document.querySelector("[data-pending-deadline]");
  if (!clock) return;
  const expiresAt = Number(clock.dataset.pendingDeadline),
    expired = document.querySelector(".pending-order-expired");
  const tick = () => {
    const remaining = Math.max(0, expiresAt - Date.now()),
      seconds = Math.floor(remaining / 1000);
    clock.textContent = `${String(Math.floor(seconds / 3600)).padStart(2, "0")}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    if (!remaining) {
      if (expired) expired.hidden = false;
      clearInterval(secondhandPendingTimer);
    }
  };
  tick();
  secondhandPendingTimer = setInterval(tick, 1000);
}
async function initializeSecondhandPendingQr() {
  const qr = document.querySelector("#secondhand-pending-demo-qr");
  if (!qr) return;
  try {
    qr.src = await (await loadQRCode()).toDataURL(
      demoAcceptUrl(qr.dataset.reference, qr.dataset.amount, {
        expires: Number(qr.dataset.expires),
        secondhandListing: qr.dataset.listingId,
        orderNumber: qr.dataset.orderNumber,
      }).href,
      {
        errorCorrectionLevel: "M",
        margin: 2,
        width: 320,
        color: { dark: "#092847", light: "#ffffff" },
      },
    );
  } catch {
    /* Keep the payment instructions visible if QR rendering fails. */
  }
}

function newProduct() {
  const editMatch = location.pathname.match(
    /^\/seller\/products\/([^/]+)\/edit$/,
  );
  if (!requireAuth(editMatch ? location.pathname : "/seller/products/new"))
    return authRequiredView(
      t("ลงประกาศขาย"),
      t("เข้าสู่ระบบเพื่อเริ่มลงขายสินค้ามือสอง"),
    );
  const editing = editMatch ? listing(decodeURIComponent(editMatch[1])) : null;
  if (editMatch && (!editing || editing.sellerId !== state.user?.id))
    return notFound();
  const categories = [
    "เสื้อผ้าและแฟชั่น",
    "อุปกรณ์อิเล็กทรอนิกส์และไอที",
    "ของใช้ทั่วไป",
    "กีฬาและงานอดิเรก",
    "โมเดล / งานศิลปะ",
    "อื่น ๆ (ระบุชื่อเอง)",
  ];
  return `<div class="listing-create-page"><div class="listing-create-heading"><div>${a(editing ? `/products/${encodeURIComponent(editing.id)}` : "/profile", `← ${t("กลับ")}`, "listing-back-link")}<h1>${t(editing ? "แก้ไขประกาศสินค้า" : "ลงขายสินค้ามือสอง")}</h1><p>${t("กรอกข้อมูลสินค้าให้ครบ เพื่อให้ผู้ซื้อเห็นภาพและติดต่อคุณได้ง่าย")}</p></div><span class="listing-create-step">${t("ประกาศขาย · Marketplace")}</span></div>
    <form id="product-form" class="listing-create-layout" data-editing-id="${escape(editing?.id || "")}">
      <div class="listing-create-main">
        <section class="listing-form-card listing-photos-card"><div class="listing-card-heading"><span class="listing-card-number">01</span><div><h2>${t("รูปภาพสินค้า")}</h2><p>${t("เพิ่มรูปได้สูงสุด 6 รูป รูปแรกจะเป็นภาพหน้าปก")}</p></div></div><label class="listing-upload-zone" for="listing-images"><span class="listing-upload-icon">${icon("plus", 22)}</span><strong>${t("เพิ่มรูปสินค้า")}</strong><small>${t("JPG, PNG หรือ WebP · ไม่เกิน 5 MB ต่อรูป")}</small><input id="listing-images" type="file" accept="image/jpeg,image/png,image/webp" multiple/></label><div class="listing-image-thumbnails" id="listing-image-draft">${listingImages.map((src, index) => `<div class="listing-image-thumb ${index === 0 ? "is-cover" : ""}"><button type="button" data-action="listing-cover" data-index="${index}" aria-label="${index === 0 ? t("ภาพหน้าปก") : t("เลือกเป็นภาพหน้าปก")}"><img src="${src}" alt=""/><span>${index === 0 ? t("หน้าปก") : t("ตั้งเป็นหน้าปก")}</span></button><button class="listing-image-delete" type="button" data-action="listing-image-remove" data-index="${index}" aria-label="${t("ลบรูปที่ {number}", { number: index + 1 })}">×</button></div>`).join("")}</div><p class="listing-field-status" id="listing-image-status" role="status"></p></section>
        <section class="listing-form-card"><div class="listing-card-heading"><span class="listing-card-number">02</span><div><h2>${t("ข้อมูลสินค้า")}</h2><p>${t("ระบุชื่อ หมวดหมู่ และรายละเอียดของสินค้า")}</p></div></div><label>${t("ชื่อสินค้า")}<input name="title" maxlength="100" required placeholder="${t("เช่น เสื้อแจ็กเก็ตยีนส์มือสอง")}"/></label><label>${t("หมวดหมู่สินค้า")}<select name="category" required>${categories.map((c) => `<option value="${escape(c)}">${t(c)}</option>`).join("")}</select></label><label>${t("รายละเอียดสินค้า")}<textarea name="description" rows="5" maxlength="1200" required placeholder="${t("อธิบายการใช้งาน สภาพสินค้า ตำหนิ และข้อมูลเพิ่มเติม")}"></textarea><small class="listing-input-hint">${t("แจ้งตำหนิหรือร่องรอยการใช้งานให้ชัดเจน เพื่อให้ผู้ซื้อมั่นใจ")}</small></label></section>
        <section class="listing-form-card"><div class="listing-card-heading"><span class="listing-card-number">03</span><div><h2>${t("ราคาและสภาพสินค้า")}</h2><p>${t("กำหนดราคาขายและเลือกสภาพที่ตรงกับสินค้ามากที่สุด")}</p></div></div><div class="listing-form-row"><label>${t("ราคาขาย")}<div class="listing-price-input"><input name="price" inputmode="decimal" required placeholder="0.00"/><span>${t("บาท")}</span></div></label><label>${t("สภาพสินค้า")}<select name="condition" required><option value="">${t("เลือกสภาพสินค้า")}</option><option value="มือหนึ่ง">${t("มือหนึ่ง")}</option><option value="สภาพดี">${t("สภาพดี")}</option><option value="มีตำหนิ">${t("มีตำหนิ")}</option></select></label></div><label>${t("จำนวนสินค้า")}<input name="quantity" type="number" min="1" max="9999" step="1" value="1" required/><small class="listing-input-hint">${t("จำนวนชิ้นที่มีขาย")}</small></label></section>
        <section class="listing-form-card"><div class="listing-card-heading"><span class="listing-card-number">04</span><div><h2>${t("การรับสินค้าและช่องทางติดต่อ")}</h2><p>${t("แจ้งวิธีรับสินค้าและช่องทางที่ผู้ซื้อจะติดต่อคุณ")}</p></div></div><fieldset class="listing-radio-group"><legend>${t("วิธีรับสินค้า")}</legend><label class="listing-radio-option"><input type="radio" name="delivery" value="นัดรับ" checked/><span><strong>${t("รับสินค้าเอง")}</strong><small>${t("นัดหมายสถานที่และเวลารับสินค้า")}</small></span></label><label class="listing-radio-option"><input type="radio" name="delivery" value="จัดส่ง"/><span><strong>${t("จัดส่ง")}</strong><small>${t("ส่งสินค้าตามที่อยู่ผู้ซื้อ")}</small></span></label><label class="listing-radio-option"><input type="radio" name="delivery" value="นัดรับและจัดส่ง"/><span><strong>${t("รับสินค้าเองหรือจัดส่ง")}</strong><small>${t("ให้ผู้ซื้อเลือกวิธีที่สะดวก")}</small></span></label></fieldset><div id="listing-area-wrap" class="listing-location-fields"><label for="listing-market-name">${t("ตลาดหรือสถานที่ขาย")}<input id="listing-market-name" name="area" maxlength="120" required placeholder="${t("เช่น ตลาดนัดจตุจักร หรือชื่อตลาดใกล้คุณ")}"/><small class="listing-input-hint">${t("พิมพ์ชื่อตลาดหรือพิกัด เช่น 13.636065, 100.770565 แล้วกดค้นหา")}</small></label><div class="listing-map-search-row"><button type="button" class="button outline" data-action="listing-map-search">${icon("search", 16)} ${t("ค้นหาบน OpenStreetMap")}</button><small>${t("แตะบนแผนที่หรือขยับหมุดเพื่อเลือกตำแหน่ง")}</small></div><div id="listing-map-canvas" class="listing-map-canvas" role="application" aria-label="${t("แผนที่เลือกตำแหน่งตลาด")}"></div><p id="listing-map-status" class="listing-map-status" role="status"></p><input type="hidden" name="latitude"/><input type="hidden" name="longitude"/><input type="hidden" name="marketAddress"/></div><label>${t("ช่องทางติดต่อผู้ขาย")}<input name="contact" maxlength="120" required placeholder="${t("เช่น LINE ID หรือเบอร์โทรศัพท์")}"/></label></section>
        <div class="listing-submit-row"><small>${t("ตรวจสอบรายละเอียดและภาพตัวอย่างก่อนลงประกาศ")}</small><button class="button primary listing-publish-button" type="submit">${t(editing ? "บันทึกการแก้ไข" : "ลงประกาศขาย")}</button></div>
      </div>
      <aside class="listing-preview-card"><div class="listing-preview-heading"><span>${t("ตัวอย่างประกาศ")}</span><small>${t("แสดงตัวอย่างก่อนเผยแพร่")}</small></div><div id="listing-preview-content" class="listing-preview-content"><div class="listing-preview-image empty">${icon("package", 32)}<span>${t("รูปสินค้าจะแสดงที่นี่")}</span></div><div class="listing-preview-copy"><span class="listing-preview-category">${t(categories[0])}</span><h3>${t("ชื่อสินค้าของคุณ")}</h3><strong>฿0.00</strong><div class="listing-preview-meta"><span>${t("เลือกสภาพสินค้า")}</span><span>${t("นัดรับ")}</span></div><p>${t("รายละเอียดสินค้าจะปรากฏในส่วนนี้")}</p></div></div><div class="listing-preview-tip">${icon("shield", 18)}<span>${t("รายละเอียดที่ชัดเจนช่วยให้ผู้ซื้อมั่นใจก่อนติดต่อ")}</span></div></aside>
    </form></div>`;
}
function secondhandMarketPage() {
  const params = new URLSearchParams(location.search);
  const query = String(params.get("q") || "").trim();
  const selectedCategory = params.get("category") || "ทั้งหมด";
  const items = listings()
    .filter(
      (item) => item.listingType === "secondhand" && item.active !== false,
    )
    .sort((left, right) => {
      const leftBoosted = Date.parse(left.boostedUntil || "") > Date.now();
      const rightBoosted = Date.parse(right.boostedUntil || "") > Date.now();
      return Number(rightBoosted) - Number(leftBoosted);
    });
  const baseCategories = [
    "เสื้อผ้าและแฟชั่น",
    "อุปกรณ์อิเล็กทรอนิกส์และไอที",
    "ของใช้ทั่วไป",
    "กีฬาและงานอดิเรก",
    "โมเดล / งานศิลปะ",
  ];
  const categories = [
    "ทั้งหมด",
    ...new Set([
      ...baseCategories,
      ...items.map((item) => item.category).filter(Boolean),
    ]),
  ];
  const normalizedQuery = query.toLocaleLowerCase();
  const filteredItems = items.filter((item) => {
    const text =
      `${item.title || ""} ${item.category || ""} ${item.description || ""} ${item.sellerName || ""} ${item.area || ""} ${item.marketAddress || ""}`.toLocaleLowerCase();
    return (
      (selectedCategory === "ทั้งหมด" || item.category === selectedCategory) &&
      (!normalizedQuery || text.includes(normalizedQuery))
    );
  });
  const marketHref = (category, q = query) => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (category && category !== "ทั้งหมด") next.set("category", category);
    const search = next.toString();
    return `/marketplace/secondhand${search ? `?${search}` : ""}`;
  };
  const categoryFilters = `<div class="filter-carousel"><button type="button" class="filter-scroll-button filter-scroll-prev" data-action="scroll-filter" data-direction="prev" aria-label="${t("เลื่อนหมวดหมู่ไปซ้าย")}" hidden><span aria-hidden="true">‹</span></button><nav class="filter-row" aria-label="${t("หมวดหมู่สินค้า")}">${categories.map((category) => a(marketHref(category), t(category), `filter ${selectedCategory === category ? "active" : ""}`)).join("")}</nav><button type="button" class="filter-scroll-button filter-scroll-next" data-action="scroll-filter" data-direction="next" aria-label="${t("เลื่อนหมวดหมู่ไปขวา")}" hidden><span aria-hidden="true">›</span></button></div>`;
  const listingCards = filteredItems
    .map((item) =>
      a(
        `/products/${item.id}`,
        `${item.images?.[0] ? `<img src="${item.images[0]}" alt="${escape(item.title)}" loading="lazy"/>` : `<div class="secondhand-market-placeholder">${icon("package", 30)}</div>`}<div class="secondhand-market-card-copy">${item.boostedUntil && Date.parse(item.boostedUntil) > Date.now() ? `<span class="secondhand-boost-badge">${icon("sparkles", 13)} ${t("Boost")}</span>` : ""}<span>${escape(t(item.category))}</span><h3>${escape(item.title)}</h3><strong>${money(item.price)}</strong><small>${escape(t(item.condition))} · ${escape(t(item.delivery))}</small></div>`,
        "secondhand-market-card",
      ),
    )
    .join("");
  return `${title(t("ตลาดมือสอง"), t("ดูประกาศสินค้าและข้อมูลผู้ขาย"))}<section class="secondhand-market"><form class="search-bar secondhand-market-search" id="secondhand-search-form"><span>${icon("search", 22)}</span><input type="hidden" name="category" value="${escape(selectedCategory)}"/><input name="q" value="${escape(query)}" placeholder="${t("ค้นหาชื่อสินค้า หมวดหมู่ หรือรายละเอียด")}" aria-label="${t("ค้นหาสินค้าในตลาดมือสอง")}"/><button type="submit">${t("ค้นหาสินค้า")}</button></form>${categoryFilters}<div class="section-header"><h2>${query || selectedCategory !== "ทั้งหมด" ? t("ผลการค้นหา") : t("ประกาศขายล่าสุด")} <small>${filteredItems.length}</small></h2>${a("/seller/products/new", `${icon("plus", 17)} ${t("ลงขายมือสอง")}`, "button primary")}</div>${filteredItems.length ? `<div class="secondhand-market-grid">${listingCards}</div>` : `<div class="empty secondhand-market-empty"><div class="secondhand-market-placeholder">${icon("search", 34)}</div><h3>${t("ไม่พบสินค้าที่ค้นหา")}</h3><p>${t("ลองเปลี่ยนคำค้นหาหรือเลือกหมวดหมู่อื่น")}</p>${a("/marketplace/secondhand", t("ล้างตัวกรอง"), "button outline")}</div>`}</section>`;
}
/** Apps have one fixed category, so there is nothing to pick. Goods keep their own picks for switching back. */
let goodsCategories = [];
const isAppCreate = () => selectedCreateCategories.length === 1 && selectedCreateCategories[0] === APP_CATEGORIES[0];
function createCategoryTags() {
  if (isAppCreate()) return `<div class="selected-category is-locked">${icon("lock", 14)} ${escape(t(APP_CATEGORIES[0]))}</div>`;
  return selectedCreateCategories
    .map((category) => `<button type="button" class="selected-category" data-action="remove-category" data-category="${escape(category)}" aria-label="${t("นำหมวดหมู่ออก {category}", { category: t(category) })}">${escape(t(category))}<span aria-hidden="true">×</span></button>`)
    .join("") || `<span class="category-selection-hint">${t("เลือกอย่างน้อย 1 หมวดหมู่")}</span>`;
}
/** Keeps the category in step with the product type. Returns true when it had to change the category. */
function lockAppCategory(form) {
  const digital = form.querySelector('[name="productType"]:checked')?.value === "digital";
  if (digital === isAppCreate()) return false;
  if (digital) {
    goodsCategories = selectedCreateCategories.filter((category) => !APP_CATEGORIES.includes(category));
    selectedCreateCategories = [APP_CATEGORIES[0]];
  } else selectedCreateCategories = goodsCategories;
  return true;
}
function syncCreateCategoryUI() {
  const form = document.querySelector("#create-form");
  if (!form) return;
  lockAppCategory(form);
  const primary = form.querySelector('[name="category"]'),
    first = selectedCreateCategories[0] || "";
  primary.value = first;
  const tags = form.querySelector("#selected-categories");
  tags.innerHTML = createCategoryTags();
  form.querySelector(".category-options").hidden = isAppCreate();
  form.querySelectorAll('[data-action="toggle-category"]').forEach((button) => {
    const active = selectedCreateCategories.includes(button.dataset.category);
    button.classList.toggle("selected", active);
    button.setAttribute("aria-pressed", String(active));
  });
  const otherSelected = selectedCreateCategories.includes(
      "อื่น ๆ (ระบุชื่อเอง)",
    ),
    otherWrap = form.querySelector("#other-category-wrap"),
    otherInput = form.querySelector('[name="otherCategory"]');
  otherWrap.hidden = !otherSelected;
  otherInput.required = otherSelected;
  const listingsForCategory = listings().filter(
      (item) => item.category === first,
    ),
    nextListing = listingsForCategory[0] || listings()[0];
  if (nextListing) {
    form.querySelector('[name="listingId"]').value = nextListing.id;
  }
  updateCreateFormUI();
  updatePreview();
}
function getCreateCategoryValues(form) {
  return selectedCreateCategories
    .map((category) =>
      category === "อื่น ๆ (ระบุชื่อเอง)"
        ? String(new FormData(form).get("otherCategory") || "").trim()
        : category,
    )
    .filter(Boolean);
}
function authPage(register = false) {
  if (authModalActive) return "";
  if (mockupCurrentStep !== 3) mockupCurrentStep = register ? 2 : 1;
  return `<div class="auth-page-wrapper">${renderPhoneMockup(mockupCurrentStep === 3 ? 3 : register ? 2 : 1, false)}<a href="/" data-link class="auth-return-link">← ${t("กลับสู่หน้าหลัก HarnKhong")}</a></div>`;
}
function myGroups() {
  if (!requireAuth("/my-groups"))
    return authRequiredView(
      t("กลุ่มของฉัน"),
      t(
        "ติดตามสมาชิกและยอดที่ต้องยืนยันในแต่ละกลุ่ม เข้าสู่ระบบหรือลงทะเบียนเพื่อเริ่มต้น",
      ),
    );
  const mine = state.groups.filter((g) => g.members.includes(state.user.id));
  const gs = mine.filter((g) => !inHistory(g));
  const past = mine.filter(inHistory);
  const upcoming = gs.map((g) => ({ g, f: nextCycleForecast(g, state.user.id) })).filter(({ f }) => f && !f.owner).sort((x, y) => Date.parse(x.f.startsAt) - Date.parse(y.f.startsAt));
  const upcomingBox = upcoming.length
    ? `<section class="next-month-summary"><small>${t("รอบถัดไปของกลุ่มรายเดือน")}</small><strong>${money(upcoming.reduce((sum, { f }) => sum + f.amount, 0))}</strong><span class="next-month-sub">${t("รวม {count} กลุ่ม · ใกล้สุด {date}", { count: upcoming.length, date: shortDate(upcoming[0].f.startsAt) })}</span><dl class="owner-payout-lines">${upcoming.map(({ g, f }) => `<div><dt>${a(`/groups/${g.id}`, escape(g.name))} · ${shortDate(f.startsAt)}${f.changed ? ` <em>${t("ยอดเปลี่ยน")}</em>` : ""}</dt><dd>${money(f.amount)}</dd></div>`).join("")}</dl></section>`
    : "";
  return `${title(t("กลุ่มของฉัน"), t("ติดตามสมาชิกและยอดที่ต้องยืนยันในแต่ละกลุ่ม"))}${upcomingBox}<div class="section-header"><h2>${t("{count} กลุ่ม", { count: gs.length })}</h2>${a("/groups/create", `${icon("plus", 18)} ${t("สร้างกลุ่ม")}`, "button secondary")}</div>${gs.length ? `<div class="group-grid">${gs.map(groupCard).join("")}</div>` : `<div class="empty"><h2>${t("ยังไม่มีกลุ่มที่เข้าร่วม")}</h2><p>${t("ลองสำรวจสินค้าที่อยากหารก่อน")}</p>${a("/explore", t("ไปสำรวจ"), "button primary")}</div>`}${past.length ? `<details class="group-history-list"><summary>${t("ประวัติ · กลุ่มที่จบแล้ว ({count})", { count: past.length })}</summary><ul>${past.map((g) => `<li>${a(`/groups/${g.id}`, `<span><b>${escape(g.name)}</b><small>${g.closedAt ? t("ปิดกลุ่ม {date}", { date: shortDate(g.closedAt) }) : t("ซ่อนจากรายการ")}</small></span>${icon("arrow", 16)}`)}</li>`).join("")}</ul></details>` : ""}`;
}
function getGroupMessages(groupId) {
  const defaultGroupMessages = {
    g1: [
      {
        id: "gm1",
        sender: "นที",
        senderId: "u2",
        text: "สวัสดีครับทุกคน มีใครพร้อมโอนเงินรอบนี้บ้างครับ",
        time: "14:20",
      },
      {
        id: "gm2",
        sender: "พิม",
        senderId: "u3",
        text: "เราพร้อมโอนค่ะ รอของครบคน",
        time: "14:25",
      },
    ],
  };
  try {
    const raw = localStorage.getItem(`hk_group_chat_${groupId}`);
    if (raw) return JSON.parse(raw);
  } catch {}
  return defaultGroupMessages[groupId] || [];
}
function rememberGroupMessages(groupId, messages) {
  groupMessageCache.set(groupId, messages);
  if (!supabaseConfigured) {
    try {
      localStorage.setItem(
        `hk_group_chat_${groupId}`,
        JSON.stringify(messages),
      );
    } catch {}
  }
}
function groupMessageSyncError(error) {
  if (error?.code === "42P01" || error?.code === "PGRST205")
    return t("ไม่พบตาราง group_messages ใน Supabase กรุณาเชื่อมโปรเจกต์แล้วรัน npx supabase db push");
  if (error?.code === "42501")
    return t("บัญชีนี้ไม่มีสิทธิ์อ่านแชตกลุ่ม กรุณาตรวจสอบการเป็นสมาชิกและนโยบาย RLS");
  if (error?.code === "PGRST200")
    return t("Supabase ยังไม่พบความสัมพันธ์โปรไฟล์ผู้ส่ง กรุณา reload schema cache");
  return t("แชตกลุ่มยังซิงก์ไม่ได้ กรุณาตรวจสอบการตั้งค่าฐานข้อมูล");
}
async function refreshGroupChatMessages(groupId, { rerender = true } = {}) {
  if (!supabaseConfigured || !state.user || groupChatPollId !== groupId) return;
  try {
    const messages = await loadGroupMessages(groupId);
    const previous = groupMessageCache.get(groupId) || [];
    const changed =
      messages.length !== previous.length ||
      messages.some((message, index) => message.id !== previous[index]?.id);
    groupMessageCache.set(groupId, messages);
    groupMessageLoadState.set(groupId, "loaded");
    groupMessageErrors.delete(groupId);
    if (changed && rerender && location.pathname === `/groups/${groupId}/chat`)
      render();
  } catch (error) {
    const firstFailure = !groupMessageErrors.has(groupId);
    groupMessageLoadState.set(groupId, "error");
    groupMessageErrors.set(groupId, error);
    console.warn("Unable to load group messages", error);
    if (
      firstFailure &&
      rerender &&
      location.pathname === `/groups/${groupId}/chat`
    )
      render();
  }
}
function startGroupChatSync(groupId) {
  if (!supabaseConfigured) {
    if (groupChatPollTimer) {
      clearInterval(groupChatPollTimer);
      groupChatPollTimer = null;
    }
    groupChatPollId = null;
    return;
  }
  if (groupChatPollId === groupId) return;
  if (groupChatPollTimer) clearInterval(groupChatPollTimer);
  groupChatPollId = groupId;
  if (groupMessageLoadState.get(groupId) !== "loaded")
    void refreshGroupChatMessages(groupId, { rerender: false }).then(() => {
      if (location.pathname === `/groups/${groupId}/chat`) render();
    });
  groupChatPollTimer = setInterval(
    () => void refreshGroupChatMessages(groupId),
    3000,
  );
}
async function refreshSecondhandChatMessages(conversationId, rerender = false) {
  try {
    const messages = await loadSecondhandMessages(
      conversationId,
      state.user?.id,
    );
    const cacheKey = secondhandChatCacheKey(conversationId);
    const previous = secondhandChatMessages.get(cacheKey) || [];
    const changed =
      messages.length !== previous.length ||
      messages.at(-1)?.id !== previous.at(-1)?.id;
    secondhandChatMessages.set(cacheKey, messages);
    if (rerender && changed && location.pathname.startsWith("/chat/")) render();
  } catch (error) {
    console.error("Could not load marketplace chat", error);
  }
}
function startSecondhandChatSync(conversationId) {
  if (!supabaseConfigured || !conversationId) return;
  if (secondhandChatPollId === conversationId) return;
  if (secondhandChatPollTimer) clearInterval(secondhandChatPollTimer);
  secondhandChatPollId = conversationId;
  void refreshSecondhandChatMessages(conversationId, true);
  secondhandChatPollTimer = setInterval(
    () => void refreshSecondhandChatMessages(conversationId, true),
    4000,
  );
}
/** A steady colour per name, so each conversation keeps its own avatar tint. */
function avatarHue(text = "") {
  let hash = 0;
  for (const ch of String(text)) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return 190 + (hash % 70); // blues through teals and indigos
}
function chatAvatar(name, label = name) {
  return `<span class="avatar chat-avatar" style="--hue:${avatarHue(name)}">${escape(String(label).slice(0, 1).toUpperCase())}</span>`;
}
function chatWorkspaceSidebar(selectedHref = "") {
  const userId = state.user.id;
  if (
    supabaseConfigured &&
    secondhandConversationListLoadedFor !== userId &&
    secondhandConversationListLoadingFor !== userId
  ) {
    secondhandConversationListLoadingFor = userId;
    void loadSecondhandConversations(userId)
      .then((rows) => {
        if (state.user?.id === userId) {
          secondhandConversationRows = rows;
          secondhandConversationListLoadedFor = userId;
        }
      })
      .catch((error) => {
        console.error("Could not load marketplace conversations", error);
        if (state.user?.id === userId)
          secondhandConversationListLoadedFor = userId;
      })
      .finally(() => {
        if (secondhandConversationListLoadingFor === userId)
          secondhandConversationListLoadingFor = null;
        if (state.user?.id === userId && (location.pathname === "/chat" || location.pathname.startsWith("/chat/") || /^\/groups\/[^/]+\/chat$/.test(location.pathname)))
          render();
      });
  }
  // Finished groups (closed, or hidden by me) leave the chat list too.
  const myGroups = state.groups.filter((g) => g.members.includes(userId) && !inHistory(g));
  const isSelected = (href) =>
    selectedHref === href ||
    (!href.includes("?") && selectedHref.split("?")[0] === href);
  const marketplaceThreads = secondhandConversationRows
    .filter(
      (conversation) =>
        conversation.buyer_id === userId || conversation.seller_id === userId,
    )
    .map((conversation) => {
      const peerId =
        conversation.buyer_id === userId
          ? conversation.seller_id
          : conversation.buyer_id;
      const product = listing(conversation.listing_id);
      const peerName =
        conversation.seller_id === userId
          ? state.profiles?.[peerId]?.name || t("ผู้ซื้อ")
          : product?.sellerName || seller(peerId).name || t("ผู้ขาย");
      const href = `/chat/${encodeURIComponent(peerId)}?product=${encodeURIComponent(conversation.listing_id)}&conversation=${encodeURIComponent(conversation.id)}`;
      return a(
        href,
        `${chatAvatar(peerName)}<span><b>${escape(product?.title || t("ประกาศขาย"))}</b><small>${escape(peerName)} · ${t("แชทสินค้า")}</small></span>`,
        `chat-entry${isSelected(href) ? " active" : ""}`,
      );
    })
    .join("");
  const groupThreads = myGroups
    .map((g) => {
      const msgs = supabaseConfigured
        ? groupMessageCache.get(g.id) || []
        : getGroupMessages(g.id);
      const lastMsg = msgs.at(-1);
      const href = `/groups/${g.id}/chat`;
      return a(
        href,
        `${chatAvatar(g.name)}<span><b>${escape(g.name)}</b><small>${escape(lastMsg?.text || lastMsg?.body || t("เริ่มคุยกับสมาชิกในกลุ่มได้ที่นี่"))}</small></span>`,
        `chat-entry${isSelected(href) ? " active" : ""}`,
      );
    })
    .join("");
  const sellerThreads = Object.keys(state.conversations)
    .map((id) => {
      const contact = seller(id);
      const messages = state.conversations[id];
      const href = `/chat/${id}`;
      return a(
        href,
        `${chatAvatar(contact.name, contact.initials)}<span><b>${escape(contact.name)}</b><small>${escape(messages.at(-1)?.body || t("เริ่มต้นสนทนา"))}</small></span>`,
        `chat-entry${isSelected(href) ? " active" : ""}`,
      );
    })
    .join("");

  return `<aside class="chat-sidebar" aria-label="${t("รายการแชต")}">
    <div class="chat-sidebar-head"><h1>${t("แชต")}</h1><a href="/my-groups" data-link class="chat-sidebar-action" aria-label="${t("กลุ่มของฉัน")}">${icon("users", 20)}</a></div>
    <label class="chat-search">${icon("search", 18)}<input type="search" data-chat-search placeholder="${t("ค้นหาแชต")}" aria-label="${t("ค้นหาแชต")}" autocomplete="off"/></label>
    <div class="chat-list-scroll">
      ${groupThreads ? `<h2 class="chat-list-label">${t("แชทกลุ่มของฉัน")}</h2>${groupThreads}` : ""}
      ${marketplaceThreads ? `<h2 class="chat-list-label">${t("แชทสินค้า")}</h2>${marketplaceThreads}` : ""}
      ${sellerThreads ? `<h2 class="chat-list-label">${t("แชตกับผู้ขาย")}</h2>${sellerThreads}` : ""}
      ${!groupThreads && !marketplaceThreads && !sellerThreads ? `<div class="chat-list-empty"><span>${icon("chat", 24)}</span><strong>${t("ยังไม่มีการสนทนา")}</strong><small>${t("เริ่มแชตจากกลุ่มหรือหน้าสินค้าที่สนใจ")}</small></div>` : ""}
      <p class="chat-search-empty" hidden>${t("ไม่พบแชตที่ค้นหา")}</p>
    </div>
  </aside>`;
}

function chatList() {
  if (!requireAuth("/chat"))
    return authRequiredView(
      t("แชตกับผู้ขาย"),
      t("เข้าสู่ระบบเพื่อดูประวัติการสนทนาและติดต่อร้านค้า"),
    );
  return `<section class="chat-workspace" aria-label="${t("แชต")}">
    ${chatWorkspaceSidebar()}
    <div class="chat-workspace-pane chat-workspace-empty"><span class="chat-empty-ring">${icon("chat", 44)}</span><h2>${t("ข้อความของคุณ")}</h2><p>${t("เลือกกลุ่มหรือผู้ติดต่อจากรายการด้านซ้ายเพื่อเริ่มคุย")}</p>${a("/my-groups", t("ไปที่กลุ่มของฉัน"), "button primary")}</div>
  </section>`;
}
function groupChatPage(id) {
  const g = group(id);
  if (!g) return notFound();
  if (!state.user || !g.members.includes(state.user.id)) return notFound();
  if (inHistory(g))
    return `<div class="empty"><h1>${t("แชทของกลุ่มนี้ปิดแล้ว")}</h1><p>${t("กลุ่มนี้จบแล้วหรือถูกซ่อนจากรายการของคุณ")}</p>${a(`/groups/${id}`, t("ดูกลุ่ม"), "button outline")}${a("/chat", t("กลับไปหน้าแชท"), "button primary")}</div>`;
  startGroupChatSync(id);
  const p = listing(g.listingId);
  const me = state.user?.id;
  const isMember = g.members.includes(me);
  const msgs = supabaseConfigured
    ? groupMessageCache.get(id) || []
    : getGroupMessages(id);
  const destination = `/groups/${id}`;
  return `<section class="chat-workspace" data-active="true" aria-label="${t("แชต")}">
  ${chatWorkspaceSidebar(`/groups/${id}/chat`)}
  <div class="chat-workspace-pane chat-workspace-active">
  <div class="chat-shell group-chat-shell">
    <div class="chat-head group-chat-head">
      <a href="/chat" class="chat-mobile-back" aria-label="${t("รายการแชต")}">${icon("back", 22)}</a>
      ${chatAvatar(g.name)}
      <div class="group-chat-meta">
        <div class="group-chat-title-row">
          <h1>${escape(g.name)}</h1>
          <span class="group-chat-badge">${icon("users", 14)} ${g.members.length}/${g.capacity}</span>
        </div>
        <small>${t(supabaseConfigured ? "แชทสำหรับสมาชิกในกลุ่มเท่านั้น" : "แชทจำลองสำหรับสมาชิกในกลุ่ม")}</small>
      </div>
      ${a(destination, `${icon("info", 18)} <span>${t("ดูกลุ่ม")}</span>`, "button subtle group-chat-view-btn")}
    </div>
    ${p ? `<div class="chat-product">${t("กลุ่ม")}: ${a(destination, escape(g.name))} · <strong style="color:var(--primary-600);">${money(g.costs.product)}</strong></div>` : ""}
    <div class="messages group-messages">
      ${
        msgs.length
          ? msgs
              .map((m) => {
                const isMine = m.senderId === me;
                const avatar = m.avatar || (isMine ? state.user?.avatar : "");
                const avatarMarkup =
                  avatar && /^(https?:|data:image\/)/i.test(avatar)
                    ? `<img src="${escape(avatar)}" alt=""/>`
                    : escape((m.sender || "?").slice(0, 1));
                return `<div class="group-msg-row ${isMine ? "mine" : "theirs"}">
          <span class="avatar tiny group-message-avatar" aria-label="${escape(m.sender || t("สมาชิกในกลุ่ม"))}">${avatarMarkup}</span>
          <div class="group-msg-col">
            <div class="group-msg-sender">${escape(m.sender || t("สมาชิกในกลุ่ม"))}</div>
            <div class="bubble ${isMine ? "mine" : "theirs"}">${escape(m.text || m.body || "")}</div>
            <time class="group-msg-time">${escape(m.time || "")}</time>
          </div>
        </div>`;
              })
              .join("")
          : `<div class="chat-empty">${icon("chat", 32)}<p><strong>${t("เริ่มคุยกับสมาชิกในกลุ่มได้ที่นี่")}</strong></p><small>${group(id) && isAppGroup(group(id)) ? t("พูดคุยเรื่องการเข้าใช้งาน หรือแชร์รายละเอียดกับสมาชิกในกลุ่มได้ที่นี่") : t("พูดคุย ปรึกษาเรื่องสินค้า นัดรับ หรือแชร์รายละเอียดกับสมาชิกในกลุ่มได้ที่นี่")}</small></div>`
      }
    </div>
    ${supabaseConfigured && groupMessageErrors.has(id) ? `<div class="group-chat-sync-error" role="alert">${groupMessageSyncError(groupMessageErrors.get(id))} <button type="button" class="button outline" data-action="retry-group-messages" data-id="${escape(id)}">${t("ลองอีกครั้ง")}</button></div>` : ""}
    ${
      isMember
        ? `<form id="group-chat-form" data-id="${id}" class="chat-input group-chat-input">
      <input name="body" maxlength="500" required placeholder="${t("พิมพ์ข้อความถึงสมาชิกในกลุ่ม...")}" aria-label="${t("ข้อความ")}" autocomplete="off"/>
      <button class="chat-send" type="submit" aria-label="${t("ส่ง")}">${icon("arrow", 20)}</button>
    </form>`
        : ""
    }
  </div></div></section>`;
}
function chatPage(id) {
  if (!requireAuth(location.pathname + location.search))
    return authRequiredView(
      t("แชตกับผู้ขาย"),
      t("เข้าสู่ระบบเพื่อเริ่มต้นการสนทนากับร้านค้านี้"),
    );
  const params = new URLSearchParams(location.search);
  const productId = params.get("product");
  const conversationId = params.get("conversation");
  const marketplaceChat = Boolean(
    productId && (conversationId || params.has("listingChat")),
  );
  const threadKey = conversationId || `secondhand-${productId}-${id}`;
  if (conversationId) startSecondhandChatSync(conversationId);
  const product = productId ? listing(productId) : null;
  const peerName =
    marketplaceChat && product?.sellerId === state.user.id
      ? t("ผู้ซื้อ")
      : seller(id).name;
  const peerInitial = peerName.slice(0, 1).toUpperCase();
  const msgs = marketplaceChat
    ? conversationId && supabaseConfigured
      ? secondhandChatMessages.get(secondhandChatCacheKey(conversationId)) || []
      : state.conversations[threadKey] || []
    : state.conversations[id] || [];
  const selectedHref = location.pathname + location.search;
  return `<section class="chat-workspace" data-active="true" aria-label="${t("แชต")}">
    ${chatWorkspaceSidebar(selectedHref)}
    <div class="chat-workspace-pane chat-workspace-active">
      <div class="chat-shell"><div class="chat-head"><a href="/chat" class="chat-mobile-back" aria-label="${t("รายการแชต")}">${icon("back", 22)}</a>${chatAvatar(peerName, peerInitial)}<div><h1>${escape(peerName)}</h1><small>${marketplaceChat ? t("แชทสินค้า") : t("แชตจำลอง · ไม่ส่งถึงผู้ขายจริง")}</small></div></div>${product ? `<div class="chat-product">${t(marketplaceChat ? "กำลังคุยเรื่องสินค้า" : "กำลังสอบถามเรื่อง")} ${a(`/products/${productId}`, escape(product.title || t("สินค้า")))}</div>` : ""}<div class="messages">${msgs.length ? msgs.map((m) => `<div class="bubble ${m.from === "me" ? "mine" : "theirs"}">${escape(m.body)}</div>`).join("") : `<div class="chat-empty">${t("เริ่มคุยเรื่องสินค้า เงื่อนไขรับของ หรือค่าส่งได้ที่นี่")}</div>`}</div><form id="chat-form" data-id="${marketplaceChat ? threadKey : id}" ${marketplaceChat ? `data-marketplace="true" data-conversation="${escape(conversationId || "")}" data-product="${escape(productId)}" data-peer="${escape(id)}"` : ""} class="chat-input"><input name="body" maxlength="500" required placeholder="${t(marketplaceChat ? "พิมพ์ข้อความ" : "พิมพ์ข้อความเดโม...")}" aria-label="${t("ข้อความ")}"/><button class="chat-send" type="submit" aria-label="${t("ส่ง")}">${icon("arrow", 20)}</button></form></div>
    </div>
  </section>`;
}
/* ---------- Notification feed: payment reminders, group updates, system updates ---------- */
const NOTE_KINDS = [
  ["payment", "การชำระเงิน", "calc"],
  ["group", "อัปเดตกลุ่ม", "users"],
  ["system", "อัปเดตระบบ", "sparkles"],
  ["request", "ประกาศหากลุ่ม", "search"],
];
const CYCLE_EVENT_TEXT = {
  started: "เริ่มรอบที่ {number} แล้ว ยืนยันยอดและชำระภายใน 3 วัน",
  confirmed: "รอบที่ {number}: ทุกคนยืนยันยอดแล้ว",
  paid: "รอบที่ {number}: ชำระครบทุกคนแล้ว",
  closed: "รอบที่ {number} ปิดแล้ว",
};
const readNotesKey = () => `harnkhong-read-notes:${state.user?.id || ""}`;
function readNoteIds() {
  let local = [];
  try {
    local = JSON.parse(localStorage.getItem(readNotesKey()) || "[]");
  } catch {
    /* no local marks */
  }
  // Marks saved on the account (any device) count too.
  return new Set([...local, ...(state.remoteNoteReads || [])]);
}
function markNotesRead(ids) {
  requestMarketplace.markRead(ids);
  const read = readNoteIds();
  ids.forEach((id) => read.add(id));
  try {
    localStorage.setItem(readNotesKey(), JSON.stringify([...read].slice(-600)));
  } catch {
    /* private mode: the account copy below still keeps them */
  }
  if (supabaseConfigured && state.user) {
    const fresh = ids.filter((id) => !(state.remoteNoteReads || []).includes(id));
    state.remoteNoteReads = [...(state.remoteNoteReads || []), ...fresh];
    void markSupabaseNotesRead(fresh).catch((error) => console.error("Could not save read marks", error));
  }
}
/** The text and colour of a payment reminder, by how close its due date is. */
function reminderCopy(reminder) {
  if (reminder.rejected) return { title: t("สลิปไม่ผ่าน กรุณาโอนใหม่"), tone: "urgent" };
  if (reminder.level === "overdue") return { title: t("เลยกำหนดชำระแล้ว กรุณาชำระโดยเร็ว"), tone: "urgent" };
  if (reminder.level === "today") return { title: t("คุณต้องชำระเงินภายในวันนี้"), tone: "urgent" };
  if (reminder.level === "tomorrow") return { title: t("ครบกำหนดชำระพรุ่งนี้"), tone: "soon" };
  return { title: t("รอชำระเงิน"), tone: "normal" };
}
function notificationFeed() {
  const me = state.user?.id;
  if (!me) return [];
  const read = readNoteIds();
  const items = [];
  const now = Date.now();
  const recent = (at, days) => at && now - Date.parse(at) <= days * 86_400_000;
  // Payment reminders: only while the money is still owed, so none after paying.
  for (const reminder of paymentReminders(state.groups, me)) {
    const copy = reminderCopy(reminder);
    items.push({
      id: `${reminder.id}:${reminder.rejected ? "rejected" : reminder.level}`,
      kind: "payment",
      tone: copy.tone,
      title: copy.title,
      body: `${reminder.groupName}${reminder.cycle ? ` · ${t("รอบที่ {number}", { number: reminder.cycle })}` : ""} · ${money(reminder.amount)} · ${t("ครบกำหนด {date}", { date: shortDate(reminder.dueAt) })}`,
      href: `/groups/${reminder.groupId}`,
      at: new Date(now).toISOString(),
    });
  }
  // Group updates: changes in groups I am in, cycle history and payouts to me.
  for (const g of state.groups.filter((x) => x.members.includes(me))) {
    for (const event of g.history || []) {
      if (!recent(event.at, 7)) continue;
      items.push({ id: `grp:${g.id}:${event.at}:${event.reason}`, kind: "group", title: g.name, body: t(event.reason), href: `/groups/${g.id}`, at: event.at });
    }
    for (const entry of recentCycleHistory(g.cycleHistory)) {
      items.push({ id: `cyc:${g.id}:${entry.cycle}:${entry.event}`, kind: "group", title: g.name, body: t(CYCLE_EVENT_TEXT[entry.event] || "รอบชำระมีการเปลี่ยนแปลง", { number: entry.cycle }), href: `/groups/${g.id}`, at: entry.at });
    }
    for (const payout of g.payoutsReceived || []) {
      items.push({ id: `out:${g.id}:${payout.paid_at}`, kind: "group", title: t("ได้รับเงินจากกลุ่มแล้ว"), body: `${g.name} · ${money(Number(payout.net_satang) || 0)}`, href: `/groups/${g.id}`, at: payout.paid_at });
    }
    if (g.meetup && g.ownerId !== me && meetsFirst(g))
      items.push({ id: `meet:${g.id}:${g.meetup.setAt}`, kind: "group", title: t("หัวกลุ่มนัดรับของแล้ว"), body: `${g.name} · ${g.meetup.place}`, href: `/groups/${g.id}`, at: g.meetup.setAt });
    if (g.ownerId === me) for (const [memberId, answer] of Object.entries(g.meetAnswers || {}))
      if (answer.state !== "seen") items.push({ id: `meet:${g.id}:${memberId}:${answer.state}:${answer.at}`, kind: "group", title: answer.state === "declined" ? t("มีสมาชิกไม่รับของ") : t("มีสมาชิกตกลงนัดรับ"), body: `${g.name} · ${name(memberId)}`, href: `/groups/${g.id}`, at: answer.at });
    const report = g.paymentReport;
    if (report?.status === "verified" && Number(report.revision) === Number(g.revision))
      items.push({ id: `slip:${g.id}:r${g.revision}:verified`, kind: "system", title: t("สลิปผ่านแล้ว"), body: `${g.name} · ${money(Number(report.amount_satang) || 0)}`, href: `/groups/${g.id}`, at: report.reported_at });
  }
  // System updates: plan, promo and older stored notices.
  const sub = mySubscription(me);
  if (sub) {
    const endsAt = sub.periodEnd;
    const daysLeft = endsAt ? Math.ceil((Date.parse(endsAt) - now) / 86_400_000) : null;
    if (sub.status === "pending_payment" || (sub.payments || []).some((p) => p.status === "reported"))
      items.push({ id: `plus:pending:${sub.payments?.at(-1)?.reportedAt || ""}`, kind: "system", title: t("ได้รับสลิป Plus แล้ว"), body: t("แอดมินกำลังตรวจ เมื่อยืนยันแล้ว Plus จะเริ่มใช้งานทันที"), href: "/subscription", at: sub.payments?.at(-1)?.reportedAt });
    if (subscriptionFor(me) === "plus" && sub.periodStart)
      items.push({ id: `plus:active:${sub.periodStart}`, kind: "system", title: t("Plus ใช้งานได้แล้ว"), body: t("ใช้งานถึง {date}", { date: shortDate(endsAt) }), href: "/subscription", at: sub.periodStart });
    if (subscriptionFor(me) === "plus" && daysLeft !== null && daysLeft <= 3)
      items.push({ id: `plus:ending:${endsAt}`, kind: "system", tone: "soon", title: t("Plus ใกล้หมดอายุ"), body: t("เหลืออีก {days} วัน ต่ออายุได้ที่หน้าแพ็กเกจ", { days: Math.max(0, daysLeft) }), href: "/subscription", at: new Date(now).toISOString() });
    if (sub.status === "expired")
      items.push({ id: `plus:expired:${endsAt}`, kind: "system", title: t("Plus หมดอายุแล้ว"), body: t("บัญชีกลับเป็น Free สมัครใหม่ได้ทุกเมื่อ"), href: "/subscription", at: endsAt });
  }
  // Admin: who paid, and how many members of that group have paid so far.
  for (const pay of state.adminPayments || []) {
    const waiting = pay.status === "reported", done = pay.paid >= pay.total;
    items.push({
      id: `adm:${pay.id}:${pay.status}`, kind: "system", tone: waiting ? "soon" : undefined,
      title: waiting ? t("มีสลิปรอแอดมินตรวจ") : done ? t("จ่ายครบทุกคนแล้ว เช็กเงินเข้าได้เลย") : t("มีคนโอนเข้ามาแล้ว"),
      body: `${pay.payer} · ${money(Number(pay.amount_satang))} · ${pay.group_name}${pay.cycle ? ` · ${t("รอบที่ {number}", { number: pay.cycle })}` : ""} · ${t("จ่ายแล้ว {done} / {count} คน", { done: pay.paid, count: pay.total })}`,
      href: "/admin", at: pay.at,
    });
  }
  for (const note of state.remoteAnnouncements || []) {
    items.push({ id: `ann:${note.id}`, kind: "system", title: note.title, body: note.body, href: "/notifications?tab=system", at: note.created_at });
  }
  const waiver = myFeeWaiverUntil(me);
  if (waiver)
    items.push({ id: `promo:${waiver}`, kind: "system", title: t("ยกเว้นค่าคอม 2% ด้วยโค้ดพิเศษ"), body: t("ใช้ได้ถึง {date}", { date: shortDate(waiver) }), href: "/subscription", at: new Date(Date.parse(waiver) - 60 * 86_400_000).toISOString() });
  for (const n of state.notifications.filter((x) => x.recipient === me)) {
    items.push({ id: `local:${n.id}`, localId: n.id, kind: n.href?.startsWith("/requests") ? "request" : n.href?.startsWith("/groups") || n.href?.startsWith("/orders") ? "group" : "system", title: n.title, body: n.body, href: n.href, at: n.at, read: n.read });
  }
  // Request Marketplace notifications stored in Supabase (test mode already uses state.notifications).
  items.push(...requestMarketplace.feedItems());
  return items
    .map((item) => ({ ...item, read: item.read || read.has(item.id) }))
    .sort((a, b) => (a.kind === "payment") !== (b.kind === "payment") ? (a.kind === "payment" ? -1 : 1) : Date.parse(b.at || 0) - Date.parse(a.at || 0));
}
const unreadNoteCount = () => notificationFeed().filter((n) => !n.read).length;
/** Red or amber toast once a day for payments due today, tomorrow or overdue. */
function remindDuePayments() {
  const me = state.user?.id;
  if (!me) return;
  const today = new Date().toDateString();
  const key = `harnkhong-reminded:${me}:${today}`;
  let shown;
  try {
    shown = new Set(JSON.parse(localStorage.getItem(key) || "[]"));
  } catch {
    return;
  }
  const fresh = paymentReminders(state.groups, me).filter((r) => (r.rejected || r.level !== "upcoming") && !shown.has(r.id));
  if (!fresh.length) return;
  const urgent = fresh.filter((r) => r.rejected || r.level === "today" || r.level === "overdue");
  const first = (urgent[0] || fresh[0]);
  const more = fresh.length > 1 ? ` ${t("และอีก {count} รายการ", { count: fresh.length - 1 })}` : "";
  const message = `${reminderCopy(first).title}: ${first.groupName} ${money(first.amount)}${more}`;
  if (urgent.length) alertError(message);
  else alertWarning(message);
  fresh.forEach((r) => shown.add(r.id));
  try {
    localStorage.setItem(key, JSON.stringify([...shown]));
  } catch {
    /* ignore */
  }
}
function noteItem(n) {
  const kind = NOTE_KINDS.find(([k]) => k === n.kind);
  return `<button type="button" class="note-item ${n.read ? "" : "unread"} ${n.tone ? `tone-${n.tone}` : ""}" data-action="open-note" data-id="${escape(n.id)}" data-href="${escape(n.href || "/notifications")}"${n.localId ? ` data-local="${escape(n.localId)}"` : ""}><span class="note-icon kind-${n.kind}">${icon(n.tone === "urgent" ? "alert-circle" : kind?.[2] || "bell", 20)}</span><span class="note-text"><b>${escape(n.title)}</b><small>${escape(n.body || "")}</small>${n.at && n.kind !== "payment" ? `<time>${escape(dateTime(n.at))}</time>` : ""}</span>${n.read ? "" : '<i class="note-dot" aria-hidden="true"></i>'}</button>`;
}
/* ---------- Phone notifications (Web Push) ---------- */
const push = supabaseConfigured
  ? createPush({
      supabase,
      vapidKey: import.meta.env?.VITE_VAPID_PUBLIC_KEY?.trim(),
      userId: () => state.user?.id || null,
      onChange: () => {
        if (location.pathname === "/notifications") render();
      },
    })
  : null;
let pushSyncedFor = null;
let pushSyncedAt = 0;
let pushBusy = false;
/** Per signed-in account, and hourly after that: register the service worker and keep this device saved. */
function syncPushDevice() {
  const me = state.user?.id;
  if (!push || !me || (pushSyncedFor === me && Date.now() - pushSyncedAt < 3_600_000)) return;
  pushSyncedFor = me;
  pushSyncedAt = Date.now();
  void push.refresh()
    .catch((error) => console.error("Could not check phone notifications", error))
    .finally(() => {
      pushChecked = true;
      scheduleAppPrompt();
    });
}
/* ---------- One-time pop-ups: turn on notifications, add to Home Screen ---------- */
let pushChecked = false;
let appPromptTimer = null;
let appPromptDone = false;
/** Chrome on Android hands over its own install pop-up; kept until the person presses our button. */
let installEvent = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    if (!installKind(window, true)) return;
    event.preventDefault();
    installEvent = event;
  });
  window.addEventListener("appinstalled", () => {
    installEvent = null;
    markPromptSeen(localStorage, "install");
  });
}
/** Wait for a quiet moment: signed in, page loaded, nothing open and no form being filled in. */
function scheduleAppPrompt() {
  if (appPromptDone || appPromptTimer || !push || !pushChecked || !state.user) return;
  appPromptTimer = setTimeout(() => {
    appPromptTimer = null;
    showAppPrompt();
  }, 1500);
}
function showAppPrompt() {
  if (appPromptDone || !state.user || groupsLoading || authModalActive || mobileMenuOpen) return;
  // Not in the middle of something; the next page shows it instead.
  if (/^\/(groups\/create|checkout|admin|login|register|requests\/new|notifications)/.test(location.pathname)) return;
  if (document.visibilityState !== "visible" || document.querySelector("dialog[open]") || hasUnsavedInput()) return;
  const install = installKind(window, Boolean(installEvent));
  const kind = nextPrompt({
    seen: seenPrompts(localStorage),
    support: push.support(),
    subscribed: push.subscribed,
    install,
  });
  appPromptDone = true;
  if (kind && markPromptSeen(localStorage, kind)) openAppPrompt(kind, install);
}
function openAppPrompt(kind, install) {
  const later = t("เปลี่ยนใจเมื่อไหร่ กดไอคอนกระดิ่งมุมขวาบน แล้วกด \"เปิดแจ้งเตือน\" ได้เลย");
  const steps = {
    ios: [t("กดปุ่มแชร์ของเบราว์เซอร์ (สี่เหลี่ยมมีลูกศรชี้ขึ้น)"), t("เลื่อนลงแล้วเลือก \"เพิ่มไปยังหน้าจอโฮม\""), t("เปิดหารของจากไอคอนบนหน้าจอโฮม")],
    android: [t("กดเมนู ⋮ มุมขวาบนของเบราว์เซอร์"), t("เลือก \"เพิ่มลงในหน้าจอหลัก\" หรือ \"ติดตั้งแอป\""), t("เปิดหารของจากไอคอนบนหน้าจอหลัก")],
    "in-app": [t("กดเมนูของแอปนี้ แล้วเลือกเปิดในเบราว์เซอร์ (Safari หรือ Chrome)"), t("เข้าสู่ระบบในเบราว์เซอร์ แล้วเพิ่มหารของไปยังหน้าจอโฮม")],
  }[install];
  const dialog = document.createElement("dialog");
  dialog.className = "app-prompt";
  dialog.setAttribute("aria-labelledby", "app-prompt-title");
  dialog.innerHTML = kind === "push"
    ? `<span class="app-prompt-icon">${icon("bell", 30)}</span><h2 id="app-prompt-title">${t("เปิดการแจ้งเตือนไหม?")}</h2>
      <p>${t("จะได้ไม่พลาดยอดที่ต้องจ่าย แชต และความเคลื่อนไหวของกลุ่ม แม้ไม่ได้เปิดเว็บอยู่")}</p>
      <div class="app-prompt-actions"><button type="button" class="button primary" data-prompt="push">${icon("bell", 18)} ${t("เปิดแจ้งเตือน")}</button><button type="button" class="button outline" data-prompt="no-push">${t("ไม่เปิด")}</button></div>
      <small>${later}</small>`
    : `<img class="app-prompt-logo" src="/icon-192.png" alt=""/><h2 id="app-prompt-title">${t("เพิ่มหารของไว้หน้าจอโฮม")}</h2>
      <p>${isIos() ? t("เข้าได้ในแตะเดียวเหมือนแอป และบน iPhone/iPad ต้องเพิ่มก่อนถึงจะเปิดแจ้งเตือนได้") : t("เข้าได้ในแตะเดียวเหมือนแอป ไม่ต้องโหลดจากสโตร์")}</p>
      ${steps ? `<ol>${steps.map((step) => `<li>${step}</li>`).join("")}</ol>` : ""}
      <div class="app-prompt-actions">${steps ? `<button type="button" class="button primary" data-prompt="close">${t("เข้าใจแล้ว")}</button>` : `<button type="button" class="button primary" data-prompt="install">${icon("plus", 18)} ${t("เพิ่มไปหน้าจอโฮม")}</button><button type="button" class="button outline" data-prompt="close">${t("ไว้ทีหลัง")}</button>`}</div>`;
  dialog.addEventListener("close", () => dialog.remove());
  dialog.addEventListener("click", async (event) => {
    const choice = event.target.closest("[data-prompt]")?.dataset.prompt;
    if (!choice) return;
    dialog.close();
    if (choice === "no-push") alertMessage(later, "info");
    if (choice === "install") {
      const ready = installEvent;
      installEvent = null;
      await ready?.prompt?.().catch?.((error) => console.error("Install prompt failed", error));
    }
    if (choice === "push") {
      // Called straight from the tap: phones only show their permission question then.
      try {
        await push.enable();
        alertMessage(t("เปิดแจ้งเตือนบนมือถือแล้ว"));
      } catch (error) {
        console.error(error);
        if (error?.message === "PUSH_DISMISSED") alertMessage(later, "info");
        else alertError(t(PUSH_ERRORS[error?.message] || "ตั้งค่าแจ้งเตือนไม่สำเร็จ ลองใหม่อีกครั้ง"));
      }
    }
  });
  document.body.append(dialog);
  dialog.showModal();
}
function pushCard() {
  if (!push) return "";
  const support = push.support();
  if (support === "unconfigured" || support === "unsupported") return "";
  const head = (text, sub) => `<div class="push-card-text"><strong>${text}</strong><small>${sub}</small></div>`;
  let body;
  if (support === "install")
    body = `${head(t("รับแจ้งเตือนบนมือถือ"), t("บน iPhone/iPad ให้กดปุ่มแชร์ใน Safari แล้วเลือก \"เพิ่มไปยังหน้าจอโฮม\" จากนั้นเปิดหารของจากไอคอนบนหน้าจอโฮม แล้วกลับมาเปิดแจ้งเตือนที่หน้านี้"))}`;
  else if (support === "denied")
    body = head(t("แจ้งเตือนบนมือถือถูกปิดอยู่"), t("เปิดอนุญาตการแจ้งเตือนของหารของในการตั้งค่าเครื่องหรือเบราว์เซอร์ แล้วรีเฟรชหน้านี้"));
  else if (push.subscribed)
    body = `${head(t("เปิดแจ้งเตือนบนมือถือแล้ว"), t("ยอดที่ต้องจ่าย ความเคลื่อนไหวของกลุ่ม แชต และข่าวจากระบบจะเด้งขึ้นที่เครื่องนี้"))}<div class="push-card-actions"><button type="button" class="button subtle" data-action="push-test"${pushBusy ? " disabled" : ""}>${t("ทดสอบ")}</button><button type="button" class="button subtle" data-action="push-disable"${pushBusy ? " disabled" : ""}>${t("ปิดแจ้งเตือน")}</button></div>`;
  else
    body = `${head(t("รับแจ้งเตือนบนมือถือ"), t("ให้ยอดที่ต้องจ่าย ความเคลื่อนไหวของกลุ่ม แชต และข่าวจากระบบเด้งขึ้นหน้าจอ แม้ไม่ได้เปิดเว็บอยู่"))}<div class="push-card-actions"><button type="button" class="button primary" data-action="push-enable"${pushBusy ? " disabled" : ""}>${icon("bell", 18)} ${t("เปิดแจ้งเตือน")}</button></div>`;
  return `<section class="push-card${push.subscribed ? " is-on" : ""}" aria-label="${t("แจ้งเตือนบนมือถือ")}"><span class="push-card-icon">${icon("bell", 22)}</span>${body}</section>`;
}
const PUSH_ERRORS = {
  PUSH_DENIED: "คุณไม่ได้อนุญาตการแจ้งเตือน เปิดได้ในการตั้งค่าเครื่อง",
  PUSH_DISMISSED: "ยังไม่ได้เปิดแจ้งเตือน",
  PUSH_NOT_READY: "เครื่องนี้ยังเปิดแจ้งเตือนไม่ได้",
};

function notifications() {
  if (!requireAuth("/notifications"))
    return authRequiredView(
      t("การแจ้งเตือน"),
      t("เข้าสู่ระบบเพื่อดูการแจ้งเตือนกิจกรรมและยอดสมาชิก"),
    );
  const feed = notificationFeed();
  const tab = new URLSearchParams(location.search).get("tab") || "all";
  const shown = tab === "all" ? feed : feed.filter((n) => n.kind === tab);
  const count = (kind) => feed.filter((n) => (kind === "all" || n.kind === kind) && !n.read).length;
  const tabs = [["all", "ทั้งหมด", "bell"], ...NOTE_KINDS]
    .map(([kind, label]) => `<a href="/notifications${kind === "all" ? "" : `?tab=${kind}`}" data-link class="note-tab${tab === kind ? " active" : ""}"${tab === kind ? ' aria-current="page"' : ""}>${t(label)}${count(kind) ? `<i>${count(kind)}</i>` : ""}</a>`)
    .join("");
  const unread = feed.filter((n) => !n.read).length;
  push?.clearBadge();
  return `${title(t("การแจ้งเตือน"), t("การชำระเงิน การเปลี่ยนแปลงของกลุ่ม และข่าวจากระบบ"))}<div class="narrow notes-page">${pushCard()}<div class="note-toolbar"><nav class="note-tabs" aria-label="${t("หมวดการแจ้งเตือน")}">${tabs}</nav>${unread ? `<button type="button" class="button subtle note-read-all" data-action="read-all-notes">${t("อ่านทั้งหมด")}</button>` : ""}</div>${shown.length ? `<div class="note-list">${shown.map(noteItem).join("")}</div>` : `<div class="empty"><h2>${t("ยังไม่มีการแจ้งเตือน")}</h2><p>${t(tab === "payment" ? "ไม่มียอดค้างชำระ เมื่อกลุ่มพร้อมจ่ายจะแจ้งที่นี่" : "เมื่อมีความเคลื่อนไหว รายการจะปรากฏที่นี่")}</p>${a("/explore", t("สำรวจกลุ่ม"), "button secondary")}</div>`}<p class="note-footnote">${t("แจ้งเตือนการชำระล่วงหน้า 1 วันและในวันครบกำหนด ประวัติรอบเก็บไว้ {days} วัน", { days: HISTORY_KEEP_DAYS })}</p></div>`;
}
function subscriptionStatusSection(sub, { current, pending, active, endsAt, daysLeft }) {
  const payments = sub?.payments || [];
  const showForm = plusPaymentOpen && !pending;
  // A Free member who has never paid sees nothing here until they press "สมัคร Plus".
  if (!showForm && !pending && !active && !payments.length && sub?.status !== "expired") return "";
  const label = { reported: "รอแอดมินตรวจ", verified: "ยืนยันแล้ว", rejected: "ไม่ผ่าน" };
  const rejected = payments.find((p) => p.status === "rejected" && !payments.some((q) => q.status !== "rejected" && q.reportedAt > p.reportedAt));
  return `<section class="subscription-status group-payment-panel" id="plus-payment" aria-labelledby="plus-status-heading">
    <span class="chip">${current === "plus" ? "Plus" : "Free"}</span>
    <h2 id="plus-status-heading">${active ? t("Plus ใช้งานอยู่") : pending ? t("รอแอดมินตรวจสลิป") : sub?.status === "expired" ? t("Plus หมดอายุแล้ว") : t("สมัคร Plus ฿49 ต่อเดือน")}</h2>
    <p>${active ? t("รอบปัจจุบัน {start} ถึง {end} เหลือ {days} วัน ต่ออายุก่อนหมดได้ เดือนใหม่จะต่อจากวันสิ้นสุดเดิม", { start: shortDate(sub.periodStart), end: shortDate(endsAt), days: daysLeft }) : pending ? t("ได้รับสลิปแล้ว แอดมินตรวจแล้ว Plus จะเริ่มใช้งานทันที") : t("โอน ฿49 ตาม QR แล้วแนบสลิป แอดมินตรวจแล้วเริ่มนับ 1 เดือนจากวันที่ยืนยัน หมดอายุแล้วกลับเป็น Free อัตโนมัติ")}</p>
    ${rejected && !pending ? `<p class="summary-warning">${t("สลิปก่อนหน้าไม่ผ่าน")}${rejected.note ? `: ${escape(rejected.note)}` : ""}</p>` : ""}
    ${pending
      ? !supabaseConfigured ? `<button class="button outline" data-action="demo-verify-subscription">${t("ยืนยันสลิป (แอดมินเดโม)")}</button>` : ""
      : showForm
        ? `<div class="cycle-pay"><strong class="plus-amount">${money(PLUS_PRICE_SATANG)}</strong>${paymentQr()}${subscriptionSlipForm()}</div><button type="button" class="button subtle" data-action="close-plus-payment">${t("ยกเลิก")}</button>`
        : ""}
    ${payments.length ? `<details class="cycle-history"><summary>${t("ประวัติการชำระ")}</summary><ul>${payments.map((p) => `<li><span>${shortDate(p.reportedAt)}</span><span>${p.coversFrom ? `${shortDate(p.coversFrom)} – ${shortDate(p.coversTo)}` : "–"}</span><b>${t(label[p.status] || p.status)}</b></li>`).join("")}</ul></details>` : ""}
  </section>`;
}
/** Bottom of /subscription: enter a code; HARN-WITH-JINN waives the 2% commission for 2 months. */
function promoSection() {
  const until = myFeeWaiverUntil();
  const used = supabaseConfigured ? (state.remoteSubscription?.promoCodes || []).length > 0 : Boolean(state.promos?.[state.user?.id]);
  return `<section class="promo-section" aria-labelledby="promo-heading"><h2 id="promo-heading">${icon("sparkles", 20)} ${t("โค้ดส่วนลด")}</h2>${
    until
      ? `<div class="promo-success" role="status"><strong>${t("ยินดีด้วย! คุณได้รับโค้ดพิเศษ")}</strong><p>${t("ไม่เสียค่าธรรมเนียมเว็บ 2% ถึงวันที่ {date}", { date: shortDate(until) })}</p></div>`
      : used
        ? `<p class="promo-note">${t("โค้ดพิเศษของคุณหมดอายุแล้ว")}</p>`
        : !state.user
          ? `<p class="promo-note">${t("เข้าสู่ระบบเพื่อกรอกโค้ดส่วนลด")}</p>`
          : `<p class="promo-note">${t("มีโค้ดส่วนลด? กรอกเพื่อรับสิทธิ์ยกเว้นค่าธรรมเนียมเว็บ")}</p><div class="promo-form"><input id="promo-code-input" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" placeholder="${t("กรอกโค้ด")}" aria-label="${t("โค้ดส่วนลด")}"/><button type="button" class="button primary" data-action="redeem-promo">${t("ใช้โค้ด")}</button></div>`
  }</section>`;
}
function subscriptionSlipForm() {
  const localNow = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  return `<div class="group-payment-proof-fields"><label>${t("แนบสลิปโอนเงิน")}<input type="file" accept="image/jpeg,image/png,image/webp" data-payment-slip-input required/><small data-payment-slip-status>${t("ยังไม่ได้เลือกสลิป (ไม่เกิน 8 MB)")}</small></label><label>${t("วันที่และเวลาที่โอนจริง")}<input type="datetime-local" data-payment-transfer-time value="${localNow}" required/></label><button class="button primary full" type="button" data-action="report-subscription-payment" data-slip-submit disabled>${t("แนบสลิปแล้วแจ้งแอดมิน")}</button></div>`;
}
// The Plus transfer form stays hidden until the member chooses to subscribe or renew.
let plusPaymentOpen = false;
/** One plan card: name, a price that counts up, what is included, the action and a short note. */
function pricingCard({ index, name, price, popular = false, tagline, features, current, action, note }) {
  return `<article class="hk-plan ${popular ? "is-popular" : "is-side"} ${current ? "is-current" : ""}" style="--plan-index:${index}">
    ${popular ? `<span class="hk-plan-badge">${icon("sparkles", 14)} ${t("ยอดนิยม")}</span>` : ""}
    <p class="hk-plan-name">${escape(name)}</p>
    <div class="hk-plan-price"><strong><span aria-hidden="true">฿</span><span data-count-to="${Number(price)}">${Number(price)}</span><span class="sr-only">${money(price * 100)}</span></strong><span>/ ${t("เดือน")}</span></div>
    <p class="hk-plan-billing">${price ? t("ชำระรายเดือน") : t("ไม่มีค่าใช้จ่าย")}</p>
    <p class="hk-plan-tagline">${escape(tagline)}</p>
    <ul class="hk-plan-features">${features.map((feature) => {
      const { label, soon } = typeof feature === "string" ? { label: feature } : feature;
      return `<li${soon ? ' class="is-soon"' : ""}>${icon(soon ? "clock" : "check", 16)}<span>${escape(label)}${soon ? ` <span class="plan-soon">${t("เร็วๆ นี้")}</span>` : ""}</span></li>`;
    }).join("")}</ul>
    <hr/>
    ${action}
    <p class="hk-plan-note">${escape(note)}</p>
    ${current ? `<span class="hk-plan-current">${t("แพ็กเกจปัจจุบัน")}</span>` : ""}
  </article>`;
}
/** Prices count up from zero the first time the cards appear (skipped for reduced motion). */
function animatePricing() {
  const root = document.querySelector("[data-pricing]");
  if (!root || root.dataset.animated) return;
  root.dataset.animated = "1";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  root.querySelectorAll("[data-count-to]").forEach((el) => {
    const target = Number(el.dataset.countTo) || 0;
    if (!target) return;
    const start = performance.now(), duration = 700;
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) requestAnimationFrame(step);
    };
    el.textContent = "0";
    setTimeout(() => requestAnimationFrame(step), 350);
  });
}
function subscriptionPage() {
  const current = subscriptionFor();
  const sub = mySubscription();
  const pending = sub?.status === "pending_payment" || (sub?.payments || []).some((p) => p.status === "reported");
  const active = current === "plus";
  const endsAt = sub?.periodEnd;
  const daysLeft = active && endsAt ? Math.max(0, Math.ceil((new Date(endsAt) - Date.now()) / 86400000)) : 0;
  const features = [
    [t("ค้นหาและเข้าร่วมกลุ่ม"), true, true],
    [t("คำนวณยอดหาร"), true, true],
    [t("ดูสถานะชำระเงิน"), true, true],
    [
      t("จัดการกลุ่มพร้อมกัน"),
      t("{count} กลุ่ม", { count: 2 }),
      t("{count} กลุ่ม", { count: 5 }),
    ],
    [t("แจ้งเตือนวันครบกำหนด"), true, true],
    // Plus extras not built yet are listed as coming soon, so nobody pays for them expecting them now.
    [t("แจ้งเตือนซ้ำแบบกำหนดเอง"), false, true, true],
    [t("รายงานค่าใช้จ่าย"), t("พื้นฐาน"), t("ละเอียด"), true],
    [t("ส่งออก CSV"), false, true, true],
    [t("สร้างกลุ่มจากข้อมูลเดิม"), false, true, true],
    [t("AI วิเคราะห์ค่าใช้จ่าย"), false, t("จำกัดโควตา"), true],
  ];
  const soonTag = `<span class="plan-soon">${t("เร็วๆ นี้")}</span>`;
  const mark = (value) =>
    value === true
      ? `<span class="subscription-check" aria-label="${t("รวมในแพ็กเกจ")}">✓</span>`
      : value === false
        ? '<span class="subscription-dash">—</span>'
        : `<strong>${escape(value)}</strong>`;
  return `<section class="subscription-page">
    <header class="subscription-hero"><div class="subscription-hero-copy"><span class="subscription-badge">${t("แพ็กเกจ")}</span><h1>${t("เลือกแพ็กเกจ")}</h1><p>${t("เริ่มด้วยแพ็กเกจฟรี หรือเลือกแพ็กเกจ Plus")}</p></div><div class="subscription-hero-art" aria-hidden="true"><span class="subscription-art-card"><i>●　━　 + ฿120</i><i>●　━　 - ฿65</i><i>●　━　 - ฿42</i></span><span class="subscription-art-coin">฿</span><span class="subscription-art-spark">✦</span></div></header>
    <div class="hk-pricing" data-pricing>
      ${pricingCard({
        index: 0,
        name: "Free",
        price: 0,
        tagline: t("ใช้งานแพ็กเกจหลักได้ฟรี"),
        features: features.filter(([, free]) => free !== false).map(([label, free]) => (free === true ? label : `${label} ${free}`)),
        current: current === "free",
        action: `<button class="button outline full" disabled>${current === "free" ? t("ใช้งานแพ็กเกจนี้อยู่") : t("กลับเป็น Free เมื่อ Plus หมดอายุ")}</button>`,
        note: t("เหมาะสำหรับเริ่มต้น"),
      })}
      ${pricingCard({
        index: 1,
        name: "Plus",
        price: 49,
        popular: true,
        tagline: t("เครื่องมือเพิ่มเติมเพื่อจัดการกลุ่มได้มากขึ้น"),
        features: features.map(([label, , plus, soon]) => ({ label: plus === true ? label : `${label} ${plus}`, soon })),
        current: current === "plus",
        action: !state.user
          ? a("/login", t("เข้าสู่ระบบเพื่อสมัคร Plus"), "button primary full")
          : pending
            ? `<button class="button primary full" disabled>${t("รอแอดมินตรวจสลิป")}</button>`
            : `<button type="button" class="button primary full" data-action="open-plus-payment">${active ? t("ต่ออายุอีก 1 เดือน") : t("สมัคร Plus")} ${icon("arrow", 18)}</button>`,
        note: active
          ? t("ใช้งานถึง {date} (เหลือ {days} วัน)", { date: shortDate(endsAt), days: daysLeft })
          : t("ชำระรายเดือนด้วยการโอนและแนบสลิป แอดมินตรวจแล้วเริ่มใช้งานทันที"),
      })}
    </div>
    ${state.user ? subscriptionStatusSection(sub, { current, pending, active, endsAt, daysLeft }) : ""}
    <section class="subscription-comparison"><h2>${t("เปรียบเทียบแพ็กเกจ")}</h2><div class="subscription-table-wrap"><table class="subscription-table"><thead><tr><th scope="col">${t("ฟีเจอร์")}</th><th scope="col">Free</th><th scope="col">Plus</th></tr></thead><tbody>${features.map(([label, free, plus, soon]) => `<tr><th scope="row">${escape(label)}${soon ? ` ${soonTag}` : ""}</th><td>${mark(free)}</td><td>${mark(plus)}</td></tr>`).join("")}</tbody></table></div></section>
    ${promoSection()}
  </section>`;
}
function accountOrderRow(o) {
  const p = listing(o.listingId);
  const payment = o.payments?.[state.user.id] || {
    amountSatang: 0,
    status: "unpaid",
  };
  const isPhysical = p ? p.kind === "สินค้า" : true;
  const orderDate =
    o.createdAt || (o.history && o.history[0]?.at) || new Date().toISOString();
  const d = new Date(orderDate);
  const pad = (n) => String(n).padStart(2, "0");
  const dateStr = `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;

  let titleText = "";
  let statusTone = "default";
  let descText = "";

  if (o.status === "refunded" || o.refund) {
    titleText = t("ยกเลิกแล้ว");
    statusTone = "cancelled";
    descText =
      t("เหตุผล ถูกยกเลิกโดยระบบแล้ว") +
      (o.refund?.note ? ` (${o.refund.note})` : "");
  } else if (o.status === "completed" || o.status === "delivered") {
    titleText = t("คำสั่งซื้อสำเร็จแล้ว");
    statusTone = "completed";
    const reviewDeadline = `${pad(d.getDate() + 14 > 28 ? 7 : d.getDate() + 14)}-${pad((d.getMonth() + 2) % 12 || 12)}-${d.getFullYear()}`;
    descText = t("โปรดรีวิวสินค้าก่อนวันที่ {date} และรับคะแนนพิเศษ", {
      date: reviewDeadline,
    });
  } else if (o.status === "shipped") {
    titleText = t("กำลังจัดส่งพัสดุ");
    statusTone = "shipped";
    const carrier = o.shipment?.carrier || t("ขนส่ง");
    const trackingNumber = o.shipment?.trackingNumber || "";
    descText = trackingNumber
      ? t(
          "พัสดุถูกส่งมอบให้ {carrier} เรียบร้อยแล้ว (เลขพัสดุ: {trackingNumber})",
          { carrier, trackingNumber },
        )
      : t("พัสดุกำลังจัดส่ง");
  } else if (o.status === "preparing_order") {
    titleText = t("ผู้ขายกำลังจัดเตรียมพัสดุ");
    statusTone = "preparing";
    descText = t("ผู้ขายกำลังจัดเตรียมสินค้าเพื่อส่งมอบให้บริษัทขนส่ง");
  } else {
    titleText = t("รอชำระเงิน / ยืนยันยอด");
    statusTone = "pending";
    descText = t("รอสมาชิกในกลุ่มแจ้งชำระและตรวจยอดเดโม");
  }

  const thumbImg = p?.image
    ? `<img src="${p.image}" alt="${escape(t(p.title))}" class="order-card-thumb-img"/>`
    : p
      ? art(p)
      : `<div class="order-card-thumb-fallback">${icon("package", 32)}</div>`;

  return `<article class="order-update-card ${statusTone}">
    <a href="/orders/${o.groupId}" data-link class="order-update-card-link">
      <div class="order-update-content">
        <div class="order-update-head">
          <strong class="order-update-title">${escape(titleText)}</strong>
          ${isPhysical ? `<span class="order-kind-pill physical">${icon("package", 13)} ${t("สินค้าพัสดุ")}</span>` : `<span class="order-kind-pill digital">${t("บริการ/ดิจิทัล")}</span>`}
        </div>
        <p class="order-update-desc">${escape(descText)}</p>
        <div class="order-update-footer">
          <time class="order-update-time">${dateStr}</time>
          <span class="order-update-price">${money(payment.amountSatang)}</span>
          <span class="order-update-btn">${isPhysical && ["shipped", "delivered", "completed"].includes(o.status) ? t("ติดตามพัสดุ") : t("ดูคำสั่งซื้อ")} ${icon("arrow", 14)}</span>
        </div>
      </div>
      <div class="order-update-thumb" role="img" aria-label="${escape(t(p?.title || t("รายการสินค้า")))}">
        ${thumbImg}
      </div>
    </a>
  </article>`;
}
function myOrdersPage() {
  if (!requireAuth("/my-orders"))
    return authRequiredView(
      t("อัปเดตคำสั่งซื้อ"),
      t("เข้าสู่ระบบเพื่อดูคำสั่งซื้อเดโมของคุณ"),
    );
  const orders = state.orders
    .filter(
      (o) =>
        o &&
        typeof o === "object" &&
        o.members?.includes(state.user.id) &&
        o.payments?.[state.user.id],
    )
    .sort(
      (a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0),
    );
  return `<div class="account-page account-orders-page">${title(t("อัปเดตคำสั่งซื้อ"), t("รายการและสถานะการชำระเงินในโหมดเดโม"))}<section class="account-card"><div class="account-card-heading"><h2>${t("รายการทั้งหมด")}</h2>${a("/profile", t("กลับไปบัญชีของฉัน"), "button subtle")}</div>${orders.length ? `<div class="order-updates-grid">${orders.map(accountOrderRow).join("")}</div>` : `<div class="account-empty"><span>${icon("calc", 26)}</span><strong>${t("ยังไม่มีคำสั่งซื้อเดโม")}</strong><p>${t("เมื่อกลุ่มครบและสรุปคำสั่งซื้อ รายการจะปรากฏที่นี่")}</p>${a("/my-groups", t("ดูกลุ่มของฉัน"), "button outline")}</div>`}</section></div>`;
}
const myMoneySummary = (userId = state.user?.id) => moneySummary(state.groups, userId, { paysHost });
function moneyEntryRow(entry) {
  const labels = { due: "ต้องโอน", reported: "รอตรวจสลิป", verified: "ชำระแล้ว", rejected: "สลิปไม่ผ่าน", received: "ได้รับเงินแล้ว" };
  const tone = { due: "warn", reported: "info", verified: "ok", rejected: "bad", received: "ok" }[entry.status] || "info";
  return a(
    `/groups/${entry.group.id}`,
    `<span class="account-pay-name"><b>${escape(entry.group.name)}</b><small>${entry.cycle ? t("รอบที่ {number}", { number: entry.cycle }) : entry.at ? shortDate(entry.at) : t("รอชำระ")}</small></span><span class="account-pay-amount"><b>${entry.status === "received" ? "+" : ""}${money(entry.amount)}</b><span class="account-pay-chip ${tone}">${t(labels[entry.status] || entry.status)}</span></span>`,
    "account-pay-row",
  );
}
function profile() {
  if (!requireAuth("/profile"))
    return authRequiredView(
      t("บัญชีของฉัน"),
      t("เข้าสู่ระบบหรือลงทะเบียนเพื่อจัดการข้อมูลส่วนตัว"),
    );
  const sellerRole = state.user.role === "seller";
  const mine = state.groups.filter((g) => g.members.includes(state.user.id));
  const orders = state.orders
    .filter(
      (o) =>
        o &&
        typeof o === "object" &&
        o.members?.includes(state.user.id) &&
        o.payments?.[state.user.id],
    )
    .sort(
      (a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0),
    );
  const unpaid = orders.filter(
    (o) =>
      o.status === "pending_payment" &&
      o.payments?.[state.user.id]?.status === "unpaid",
  );
  const verified = orders.filter(
    (o) => o.payments?.[state.user.id]?.status === "verified",
  );
  const sumPayments = (entries) =>
    entries.reduce(
      (sum, o) => sum + (o.payments[state.user.id]?.amountSatang || 0),
      0,
    );
  const unpaidAmount = sumPayments(unpaid);
  const verifiedAmount = sumPayments(verified);
  const mySums = myMoneySummary();
  const avatar = profileAvatarMarkup(state.user);
  const stat = (iconName, label, value, sub, tone) =>
    `<div class="account-stat"><span class="account-stat-icon ${tone}">${icon(iconName, 22)}</span><div><small>${label}</small><strong>${value}</strong><span>${sub}</span></div></div>`;
  const shortcut = (href, iconName, label, sub, tone) =>
    a(
      href,
      `<span class="account-shortcut-icon ${tone}">${icon(iconName, 22)}</span><strong title="${escape(sub)}">${label}</strong>`,
      "account-shortcut",
    );
  return `<div class="account-page account-dashboard">
    <div class="account-dashboard-layout">
      <aside class="account-dashboard-sidebar"><div class="account-profile-badge"><div id="profile-lanyard-badge"></div></div></aside>
      <header class="account-dashboard-heading">${title(t("บัญชีของฉัน"), t(supabaseConfigured ? "จัดการโปรไฟล์และกลุ่มของคุณ" : "จัดการบทบาทและทดลองใช้งานหลายบัญชี"))}${a("/subscription", `${icon("sparkles", 20)} <span><strong>${t("แพ็กเกจสมาชิก")}</strong><small>${subscriptionFor() === "plus" ? t("Plus · 49 บาท/เดือน") : t("Free · ใช้งานฟรี")}</small></span>${icon("arrow", 18)}`, "account-shortcut subscription-account-link")}</header>
      <main class="account-dashboard-content">
    <div class="account-layout">
      <div class="account-main">
        <section class="account-card account-overview" aria-labelledby="account-name">
          <div class="account-profile-line"><span class="avatar large">${avatar}</span><div class="account-profile-identity"><h2 id="account-name">${escape(state.user.name)}</h2><p>${sellerRole ? t("บัญชีผู้ขายเดโม") : t(supabaseConfigured ? "สมาชิก" : "สมาชิกเดโม")}</p><div class="account-profile-actions"><button class="button outline" data-action="edit-profile">${icon("settings", 17)} ${t("ตั้งค่าบัญชี")}</button>${supabaseConfigured && activeSupabaseSession?.user?.app_metadata?.role === "admin" ? a("/admin", "Admin", "button outline") : ""}${supabaseConfigured ? `<button class="button subtle" data-action="logout">${t("ออกจากระบบ")}</button>` : ""}</div></div></div>
          <div class="account-demo-note">${icon("shield", 21)}<div><strong>${t("ความปลอดภัยของเว็บไซต์")}</strong><p>${t(supabaseConfigured ? "ข้อมูลส่วนตัวและการทำรายการของคุณได้รับการปกป้อง เพื่อให้ใช้งานได้อย่างปลอดภัยและมั่นใจ" : "บัญชีตัวอย่างเก็บข้อมูลไว้ในเบราว์เซอร์นี้เท่านั้น")}</p></div></div>
        </section>
        <section class="account-card account-summary" aria-labelledby="account-summary-title"><div class="account-card-heading"><div><h2 id="account-summary-title">${t("สรุปข้อมูลของฉัน")}</h2><p>${t("นับเฉพาะกลุ่มที่ยังไม่จบ ส่วนยอดชำระแล้วรวมทุกกลุ่ม")}</p></div>${a("/my-groups", t("ดูกลุ่มของฉัน"), "button subtle")}</div><div class="account-summary-grid"><div class="account-summary-tile blue"><span class="account-summary-icon">${icon("users", 22)}</span><div><span>${t("กลุ่มที่เข้าร่วม")}</span><strong>${mySums.groups}</strong><small>${mySums.owned ? t("เป็นหัวกลุ่ม {count} กลุ่ม", { count: mySums.owned }) : t("กลุ่ม")}</small></div></div><div class="account-summary-tile violet"><span class="account-summary-icon">${icon("calc", 22)}</span><div><span>${t("ต้องโอน")}</span><strong>${money(mySums.due)}</strong><small>${mySums.waiting ? t("อีก {amount} เมื่อกลุ่มครบ", { amount: money(mySums.waiting) }) : t("กลุ่มที่ครบและยืนยันยอดแล้ว")}</small></div></div><div class="account-summary-tile amber"><span class="account-summary-icon">${icon("clock", 22)}</span><div><span>${t("รอตรวจสลิป")}</span><strong>${mySums.pendingCount}</strong><small>${t("สลิป · แอดมินกำลังตรวจ")}</small></div></div><div class="account-summary-tile mint"><span class="account-summary-icon">${icon("check", 22)}</span><div><span>${t("ชำระแล้ว")}</span><strong>${money(mySums.paid)}</strong><small>${mySums.owned || mySums.received ? t("ได้รับจากกลุ่ม {amount}", { amount: money(mySums.received) }) : t("ยืนยันโดยแอดมินแล้ว")}</small></div></div></div></section>
        ${
          supabaseConfigured
            ? ""
            : `<details class="account-card account-test-tools"><summary>${t("เครื่องมือทดสอบบัญชี")}</summary><p>${t("ใช้ทดสอบการยืนยันยอดของสมาชิกแต่ละคน")}</p><div class="account-switch"><button data-action="switch-user" data-id="demo-owner" class="button outline">${escape(demoNames["demo-owner"])}</button>${Object.entries(
                demoNames,
              )
                .filter(([id]) => id !== "demo-owner")
                .map(
                  ([id, n]) =>
                    `<button data-action="switch-user" data-id="${id}" class="button outline">${escape(n)}</button>`,
                )
                .join(
                  "",
                )}<button data-action="switch-user" data-id="demo-seller" class="button outline">${t("ผู้ขายเดโม")} · ${escape(seller("s1").name)}</button><button data-action="switch-user" data-id="demo-seller-s2" class="button outline">${t("ผู้ขายเดโม")} · ${escape(seller("s2").name)}</button></div><div class="account-test-actions"><button class="button subtle" data-action="logout">${t("ออกจากระบบเดโม")}</button><button class="button subtle" data-action="reset-demo">${t("เริ่มข้อมูลเดโมใหม่")}</button></div></details>`
        }
      </div>
      <aside class="account-aside">
        ${payoutAccountCard()}
        ${supabaseConfigured ? `<section class="account-card account-orders" id="account-orders" aria-labelledby="account-orders-title"><div class="account-card-heading"><h2 id="account-orders-title">${t("การชำระเงินล่าสุด")}</h2>${a("/my-groups", `${t("ดูกลุ่ม")} ${icon("arrow", 17)}`, "account-all-link")}</div>${mySums.entries.length ? `<div class="account-pay-list">${mySums.entries.slice(0, 5).map(moneyEntryRow).join("")}</div>` : `<div class="account-empty"><span>${icon("calc", 26)}</span><strong>${t("ยังไม่มีรายการชำระเงิน")}</strong><p>${t("เมื่อกลุ่มครบและทุกคนยืนยันยอด ยอดที่ต้องโอนจะขึ้นที่นี่")}</p>${a("/explore", t("หากลุ่มเข้าร่วม"), "button outline")}</div>`}</section>` : `<section class="account-card account-orders" id="account-orders" aria-labelledby="account-orders-title"><div class="account-card-heading"><h2 id="account-orders-title">${t("อัปเดตคำสั่งซื้อ")}</h2>${a("/my-orders", `${t("ดูทั้งหมด")} ${icon("arrow", 17)}`, "account-all-link")}</div>${orders.length ? `<div class="order-updates-grid">${orders.slice(0, 3).map(accountOrderRow).join("")}</div>` : `<div class="account-empty"><span>${icon("calc", 26)}</span><strong>${t("ยังไม่มีคำสั่งซื้อเดโม")}</strong><p>${t("เมื่อกลุ่มครบและสรุปคำสั่งซื้อ รายการจะปรากฏที่นี่")}</p>${a("/my-groups", t("ดูกลุ่มของฉัน"), "button outline")}</div>`}</section>`}
        <section class="account-card account-shortcuts" aria-labelledby="account-shortcuts-title"><h2 id="account-shortcuts-title">${t("ทางลัด")}</h2><div class="account-shortcut-grid">${shortcut("/my-groups", "users", t("กลุ่มของฉัน"), t("ดูและจัดการกลุ่มที่เข้าร่วม"), "blue")}${shortcut("/notifications", "bell", t("แจ้งเตือน"), t("อัปเดตยอดและกิจกรรม"), "amber")}${shortcut("/explore", "search", t("สำรวจ"), t("ค้นหาสินค้าและเข้าร่วมกลุ่ม"), "violet")}${shortcut("/my-requests", "search", t("ประกาศหากลุ่ม"), t("ประกาศหาของหารและข้อเสนอที่ได้รับ"), "violet")}${shortcut("/my-offers", "users", t("ข้อเสนอของฉัน"), t("ข้อเสนอที่คุณส่งให้คนที่กำลังหากลุ่ม"), "violet")}${shortcut(supabaseConfigured ? "/subscription" : "/my-orders", supabaseConfigured ? "sparkles" : "check", t(supabaseConfigured ? "แพ็กเกจ" : "คำสั่งซื้อ"), t(supabaseConfigured ? "Free หรือ Plus" : "ดูสถานะคำสั่งซื้อของฉัน"), "mint")}<button type="button" class="account-shortcut account-shortcut-report" data-action="report-app-problem"><span class="account-shortcut-icon red">${icon("alert-circle", 22)}</span><strong>${t("รายงานปัญหา")}</strong></button></div></section>
      </aside>
      </div>
    </main>
    </div>${profileDialog()}
  </div>`;
}
function profileBadgeFace(user, back = false) {
  const e = React.createElement;
  const joinedGroups = (state.groups || []).filter(
    (group) =>
      Array.isArray(group.members) &&
      group.members.includes(user.id) &&
      !groupOver(group),
  );
  const base = {
    position: "relative",
    boxSizing: "border-box",
    width: "100%",
    height: "100%",
    padding: "24px 22px",
    display: "flex",
    flexDirection: "column",
    color: "#102f5b",
    background: back
      ? "linear-gradient(155deg, #f8fbff 0%, #eaf2ff 100%)"
      : "linear-gradient(155deg, #ffffff 0%, #f2efff 100%)",
  };
  const labelStyle = {
    fontSize: 9,
    fontWeight: 700,
    letterSpacing: ".14em",
    textTransform: "uppercase",
    color: "#56708e",
  };
  if (back) {
    return e(
      "div",
      { style: base },
      e("span", { style: labelStyle }, t("กลุ่มที่เข้าร่วมตอนนี้")),
      joinedGroups.length
        ? e(
            "div",
            {
              style: {
                display: "grid",
                gap: 9,
                margin: "12px 0 auto",
                maxHeight: 340,
                overflow: "hidden",
              },
            },
            ...joinedGroups.slice(0, 6).map((group) =>
              e(
                "div",
                {
                  key: group.id,
                  style: {
                    border: "1px solid rgba(16,47,91,.12)",
                    borderRadius: 10,
                    padding: "9px 11px",
                    background: "rgba(255,255,255,.56)",
                    fontSize: 14,
                    lineHeight: 1.35,
                    overflowWrap: "anywhere",
                  },
                },
                group.name || t("กลุ่มไม่มีชื่อ"),
              ),
            ),
            joinedGroups.length > 6
              ? e(
                  "small",
                  { style: { color: "#56708e" } },
                  t("และอีก {count} กลุ่ม", { count: joinedGroups.length - 6 }),
                )
              : null,
          )
        : e(
            "p",
            {
              style: {
                fontSize: 15,
                lineHeight: 1.55,
                overflowWrap: "anywhere",
                margin: "12px 0 auto",
              },
            },
            t("ยังไม่ได้เข้าร่วมกลุ่ม"),
          ),
      e(
        "div",
        {
          style: {
            borderTop: "1px solid rgba(16,47,91,.18)",
            paddingTop: 12,
          },
        },
        e("span", { style: labelStyle }, t("สถานะสมาชิก")),
        e(
          "strong",
          { style: { display: "block", marginTop: 5, fontSize: 16 } },
          user.role === "seller" ? t("ผู้ขาย") : t("สมาชิก HarnKhong"),
        ),
        e(
          "small",
          { style: { display: "block", marginTop: 9, color: "#56708e" } },
          t("แตะบัตรเพื่อพลิกกลับ"),
        ),
      ),
    );
  }
  const avatarSrc = profileAvatarSrc(user.avatar);
  return e(
    "div",
    { style: base },
    e(
      "div",
      {
        "aria-hidden": true,
        style: {
          position: "absolute",
          inset: "auto 0 0",
          height: 96,
          overflow: "hidden",
          pointerEvents: "none",
        },
      },
      e(
        "svg",
        {
          viewBox: "0 0 320 96",
          preserveAspectRatio: "none",
          style: { position: "absolute", inset: 0, width: "100%", height: "100%" },
        },
        e("path", {
          d: "M0 82 C65 68 107 92 170 65 C222 42 264 12 320 18 L320 96 L0 96 Z",
          fill: "#e9e5ff",
        }),
        e("path", {
          d: "M0 96 C72 80 117 95 191 71 C243 54 278 38 320 43 L320 96 Z",
          fill: "#dcd6ff",
          opacity: 0.85,
        }),
      ),
      e(
        "svg",
        {
          viewBox: "0 0 64 64",
          fill: "none",
          stroke: "#fff",
          strokeWidth: 4,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          style: { position: "absolute", width: 54, height: 54, right: 20, bottom: 13, opacity: 0.9 },
        },
        e("path", { d: "M7 11h7l6 30h29l7-22H18" }),
        e("path", { d: "M22 27h29M25 20l3 21m15-21-3 21" }),
        e("circle", { cx: 26, cy: 51, r: 3.5, fill: "#fff", stroke: "none" }),
        e("circle", { cx: 47, cy: 51, r: 3.5, fill: "#fff", stroke: "none" }),
      ),
    ),
    e(
      "div",
      { style: { position: "relative", zIndex: 1, display: "flex", alignItems: "center", gap: 8 } },
      e("img", {
        src: "/images/harnkhong-logo.png",
        alt: "",
        style: { width: 38, height: 38, objectFit: "contain" },
      }),
      e(
        "strong",
        { style: { fontSize: 14, letterSpacing: "-.02em" } },
        "HarnKhong",
      ),
    ),
    e(
      "div",
      {
        style: {
          display: "grid",
          placeItems: "center",
          width: 76,
          height: 76,
          margin: "20px 0 0",
          overflow: "hidden",
          borderRadius: "50%",
          background: "#c9f1e7",
          color: "#087e68",
          fontSize: 30,
          fontWeight: 700,
        },
      },
      avatarSrc
        ? e("img", {
            src: avatarSrc,
            alt: "",
            style: { width: "100%", height: "100%", objectFit: "cover" },
          })
        : user.name?.slice(0, 1) || "?",
    ),
    e(
      "div",
      { style: { position: "relative", zIndex: 1, marginTop: 24 } },
      e("span", { style: labelStyle }, t("โปรไฟล์สมาชิก")),
      e(
        "strong",
        {
          style: {
            display: "block",
            marginTop: 7,
            fontSize: 24,
            lineHeight: 1.15,
            overflowWrap: "anywhere",
          },
        },
        user.name,
      ),
    ),
    e(
      "div",
      {
        style: {
          position: "relative",
          zIndex: 1,
          borderTop: "1px solid rgba(16,47,91,.16)",
          marginTop: 18,
          paddingTop: 14,
        },
      },
      e("span", { style: labelStyle }, t("แนะนำตัว")),
      e(
        "p",
        {
          style: {
            margin: "6px 0 0",
            fontSize: 13,
            lineHeight: 1.5,
            overflowWrap: "anywhere",
            whiteSpace: "pre-wrap",
          },
        },
        user.bio || t("ยังไม่ได้เพิ่มคำแนะนำตัว"),
      ),
    ),
    e(
      "div",
      {
        style: {
          position: "relative",
          zIndex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginTop: "auto",
          borderTop: "1px solid rgba(16,47,91,.16)",
          paddingTop: 12,
        },
      },
      e("span", { style: { ...labelStyle, letterSpacing: ".04em" } }, t("เรตโปรไฟล์")),
      e(
        "div",
        { style: { textAlign: "right" } },
        e("strong", { style: { display: "block", fontSize: 13 } }, "— / 5"),
        e("small", { style: { color: "#56708e", fontSize: 9 } }, t("ยังไม่มีรีวิว")),
      ),
    ),
  );
}
function myProfilePage() {
  if (!requireAuth("/profile/me"))
    return authRequiredView(
      t("หน้าโปรไฟล์ของฉัน"),
      t("เข้าสู่ระบบเพื่อดูหน้าโปรไฟล์ของคุณ"),
    );
  const user = state.user;
  const avatar = profileAvatarMarkup(user);
  return `<div class="my-profile-page">
    ${title(t("หน้าโปรไฟล์ของฉัน"), t("ข้อมูลที่แสดงบนบัตรสมาชิกของคุณ"))}
    <div class="my-profile-actions">${a("/profile", `← ${t("กลับไปบัญชีของฉัน")}`, "button subtle")}<button class="button outline" data-action="edit-profile">${icon("settings", 17)} ${t("แก้ไขโปรไฟล์")}</button></div>
    <div class="my-profile-layout">
      <section class="my-profile-badge-panel" aria-label="${t("บัตรโปรไฟล์คล้องสาย")}"><div id="profile-lanyard-badge"></div></section>
      <section class="my-profile-details" aria-labelledby="my-profile-details-heading"><div class="my-profile-user-heading"><span class="avatar large">${avatar}</span><div><h2 id="my-profile-details-heading">${escape(user.name)}</h2><p>${escape(user.email || "—")}</p></div></div><dl><div><dt>${t("ชื่อ")}</dt><dd>${escape(user.name)}</dd></div><div><dt>${t("อีเมล")}</dt><dd>${escape(user.email || "—")}</dd></div><div><dt>${t("เรตโปรไฟล์")}</dt><dd><span class="my-profile-rating-empty">— / 5 · ${t("ยังไม่มีรีวิว")}</span><small>${t("คะแนนจะแสดงเมื่อมีรีวิวจากผู้ใช้")}</small></dd></div></dl>${user.bio ? `<div class="my-profile-bio"><h3>${t("เกี่ยวกับฉัน")}</h3><p>${escape(user.bio)}</p></div>` : `<div class="my-profile-bio is-empty"><h3>${t("เกี่ยวกับฉัน")}</h3><p>${t("เพิ่มคำแนะนำตัวได้จากปุ่มแก้ไขโปรไฟล์")}</p></div>`}</section>
    </div>
  </div>`;
}
function memberProfilePage(memberId) {
  const groupId = new URLSearchParams(location.search).get("group");
  const currentGroup = group(groupId);
  if (!requireAuth(location.pathname + location.search))
    return authRequiredView(
      t("โปรไฟล์สมาชิก"),
      t("เข้าสู่ระบบเพื่อดูโปรไฟล์สมาชิกในกลุ่ม"),
    );
  // The group page lists members to anyone who can open the group, so the
  // profile only needs the person to be in that group, not the viewer.
  if (!currentGroup || !state.user || !currentGroup.members.includes(memberId))
    return notFound();
  const viewerIsMember = currentGroup.members.includes(state.user.id);
  const profile =
    memberId === state.user.id
      ? state.user
      : state.profiles?.[memberId] || { id: memberId, name: name(memberId) };
  const memberName = profile.name || name(memberId);
  const avatar = profileAvatarMarkup({
    name: memberName,
    avatar: profile.avatar || profile.avatar_url || "",
  });
  return `<section class="member-profile-page">
    ${a(`/groups/${encodeURIComponent(currentGroup.id)}`, `← ${t("กลับไปดูกลุ่ม")}`, "button subtle")}
    <article class="member-profile-card">
      <header class="member-profile-heading"><span class="avatar large">${avatar}</span><div><span class="member-profile-kicker">${t("สมาชิกในกลุ่ม")}</span><h1>${escape(memberName)}</h1><p>${escape(currentGroup.name)}</p></div></header>
      <section class="member-profile-bio"><h2>${t("เกี่ยวกับฉัน")}</h2><p>${escape(profile.bio || t("ยังไม่ได้เพิ่มคำแนะนำตัว"))}</p></section>
      <div class="member-profile-rating"><span>${t("เรตโปรไฟล์")}</span><div><strong>— / 5</strong><small>${t("ยังไม่มีรีวิว")}</small></div></div>
      <footer class="member-profile-actions">${viewerIsMember ? a(`/groups/${encodeURIComponent(currentGroup.id)}/chat`, `${icon("chat", 18)} ${t("แชทกลุ่ม")}`, "button primary") : ""}${a(`/groups/${encodeURIComponent(currentGroup.id)}`, t("ดูกลุ่ม"), viewerIsMember ? "button outline" : "button primary")}</footer>
    </article>
  </section>`;
}
function sellerOrders() {
  const orders = state.orders.filter(
    (o) => o && typeof o === "object" && orderPermissions(o, state.user).seller,
  );
  return `<section class="activity seller-orders"><h2>${t("คำสั่งซื้อของร้าน")}</h2>${orders.length ? orders.map((o) => a(`/orders/${o.groupId}`, `<b>${escape(group(o.groupId)?.name || o.id)}</b><span>${orderStatus(o.status)}</span>`, "profile-link")).join("") : `<p>${t("ยังไม่มีคำสั่งซื้อของร้าน")}</p>`}</section>`;
}
function sellerDashboard() {
  if (!requireAuth("/seller/dashboard"))
    return authRequiredView(
      t("แดชบอร์ดผู้ขาย"),
      t("เข้าสู่ระบบเพื่อจัดการประกาศของคุณ"),
    );
  const items = listings().filter(
    (item) =>
      item.listingType === "secondhand" && item.sellerId === state.user.id,
  );
  return `<section class="seller-listings-page">${title(t("สินค้าของฉัน"), t("จัดการประกาศขายและโปรโมทสินค้า"))}<div class="seller-listings-toolbar">${a("/marketplace/secondhand", t("กลับไปตลาดมือสอง"), "button outline")}${a("/seller/products/new", t("ลงขายสินค้าใหม่"), "button primary")}</div>${items.length ? `<div class="seller-listings-grid">${items.map((item) => `<article class="seller-listing-card">${item.images?.[0] ? `<img src="${escape(item.images[0])}" alt=""/>` : `<div class="secondhand-market-placeholder">${icon("package", 30)}</div>`}<div><h2>${escape(item.title)}</h2><strong>${money(item.price)}</strong><p>${item.boostedUntil && Date.parse(item.boostedUntil) > Date.now() ? t("Boost แล้ว · เหลือ {hours} ชม.", { hours: Math.ceil((Date.parse(item.boostedUntil) - Date.now()) / 3600000) }) : t("ยังไม่ได้ Boost")}</p><div class="secondhand-seller-actions"><a class="button outline" href="/products/${encodeURIComponent(item.id)}" data-link>${t("ดูประกาศ")}</a><button class="button outline" data-action="secondhand-edit" data-id="${escape(item.id)}">${t("แก้ไข")}</button></div></div></article>`).join("")}</div>` : `<div class="empty"><h2>${t("ยังไม่มีประกาศสินค้า")}</h2><p>${t("ลงประกาศสินค้าแรกของคุณเพื่อเริ่มขายในตลาดมือสอง")}</p>${a("/seller/products/new", t("ลงขายสินค้า"), "button primary")}</div>`}</section>`;
}
function orderHistory(order) {
  return `<section class="activity"><h2>${t("ประวัติคำสั่งซื้อ")}</h2><ol class="order-timeline">${order.history
    .map(
      (
        h,
      ) => `<li><strong>${t("orderEvent_" + h.type)}</strong><p>${escape(actorName(h.actorId))} · <time datetime="${escape(h.at)}">${escape(dateTime(h.at))}</time></p>
    ${h.memberId ? `<p>${escape(actorName(h.memberId))}</p>` : ""}
    ${typeof h.newState === "string" ? `<p>${h.previousState ? escape(h.type === "payment_status_changed" || h.type === "payment_reported" ? paymentStatus(h.previousState) : orderStatus(h.previousState)) + " → " : ""}${escape(h.type === "payment_status_changed" || h.type === "payment_reported" ? paymentStatus(h.newState) : orderStatus(h.newState))}</p>` : ""}
    ${h.type === "shipment_updated" ? `<p>${escape(h.previousState?.trackingNumber || h.previousState?.url || "—")} → ${escape(h.newState.carrier)} ${escape(h.newState.trackingNumber || h.newState.url)}</p>` : ""}
    ${h.inspection ? `<p>${t("สิ้นสุดตรวจรับ")}: ${escape(dateTime(h.inspection.deadline))}</p>` : ""}
    ${h.amountSatang !== undefined ? `<p>${money(h.amountSatang)} · ${t("จำลองเท่านั้น")}</p>` : ""}
    ${h.disputeId ? `<small>${t("รหัสข้อพิพาท")}: ${escape(h.disputeId)}</small>` : ""}${h.note ? `<p class="user-content">${escape(h.note)}</p>` : ""}</li>`,
    )
    .join("")}</ol></section>`;
}
function disputePanel(order, permissions) {
  return `<section class="activity"><h2>${t("ข้อพิพาท")}</h2>${
    order.disputes.length
      ? order.disputes
          .map(
            (
              d,
            ) => `<article class="dispute-entry"><h3>${t("disputeReason_" + d.reason)} · ${t("disputeStatus_" + d.status)}</h3>
    <p>${t("ผู้รายงาน")}: ${escape(actorName(d.reporterId))} · ${escape(dateTime(d.createdAt))}</p><p class="user-content">${escape(d.description)}</p>
    ${d.evidence ? `<p class="user-content">${t("หลักฐานอ้างอิง")}: ${escape(d.evidence)}</p>` : ""}
    ${d.proposals.map((p) => `<div class="info-box"><b>${t("resolution_" + p.decision)} · ${t("proposal_" + p.status)}</b><p class="user-content">${escape(p.note)}</p><small>${escape(actorName(p.proposerId))} · ${escape(dateTime(p.proposedAt))}</small></div>`).join("")}
    ${d.resolution ? `<p>${t("ยอมรับโดย")}: ${escape(actorName(d.resolution.resolverId))} · ${escape(dateTime(d.resolution.resolvedAt))}</p>` : ""}
    ${d.status === "open" && permissions.propose ? `<form id="resolution-form" data-id="${order.id}" data-dispute="${d.id}" class="form-panel"><label>${t("ผลลัพธ์ที่เสนอ")}<select name="decision"><option value="resume">${t("resolution_resume")}</option><option value="refund">${t("resolution_refund")}</option></select></label><label>${t("เหตุผลการตัดสินใจ")}<textarea name="note" required maxlength="1000"></textarea></label><p>${t("คืนเงินจำลองนับเฉพาะยอดที่ตรวจยืนยันเดโมแล้ว")}</p><button class="button primary" type="submit">${t("เสนอผลลัพธ์ให้ผู้รายงาน")}</button></form>` : ""}
    ${d.status === "resolution_proposed" && permissions.respond ? `<div class="order-actions"><button class="button primary" data-action="resolution-response" data-id="${order.id}" data-dispute="${d.id}" data-accept="true">${t("ยอมรับผลลัพธ์")}</button><button class="button outline" data-action="resolution-response" data-id="${order.id}" data-dispute="${d.id}" data-accept="false">${t("ไม่ยอมรับผลลัพธ์")}</button></div>` : ""}
    </article>`,
          )
          .join("")
      : `<p>${t("ยังไม่มีข้อพิพาท")}</p>`
  }
    ${permissions.dispute ? `<details><summary>${t("แจ้งปัญหาคำสั่งซื้อ")}</summary><form id="dispute-form" data-id="${order.id}" class="form-panel"><label>${t("เหตุผล")}<select name="reason" required><option value="">${t("เลือกเหตุผล")}</option>${DISPUTE_REASONS.map((reason) => `<option value="${reason}">${t("disputeReason_" + reason)}</option>`).join("")}</select></label><label>${t("รายละเอียดปัญหา")}<textarea name="description" required maxlength="1000"></textarea></label><label>${t("หลักฐานอ้างอิง (ข้อความ ไม่อัปโหลดไฟล์)")}<textarea name="evidence" maxlength="1000"></textarea></label><button class="button primary" type="submit">${t("ส่งรายงานปัญหา")}</button></form></details>` : ""}
    </section>`;
}
function renderPhysicalShipmentTracker(order, p, permissions, id) {
  let currentStep = 1;
  if (["completed", "delivered"].includes(order.status) || order.deliveredAt) {
    currentStep = 5;
  } else if (order.status === "shipped") {
    currentStep = order.shipment?.trackingNumber ? 4 : 3;
  } else if (order.status === "preparing_order") {
    currentStep = 2;
  } else if (["payment_secured", "inspection_period"].includes(order.status)) {
    currentStep = order.status === "inspection_period" ? 5 : 2;
  }

  const steps = [
    { num: 1, title: t("ชำระเงินเรียบร้อย"), icon: "check" },
    { num: 2, title: t("ผู้ขายเตรียมพัสดุ"), icon: "package" },
    { num: 3, title: t("ขนส่งรับพัสดุ"), icon: "truck" },
    { num: 4, title: t("กำลังนำส่งพัสดุ"), icon: "arrow" },
    { num: 5, title: t("พัสดุจัดส่งสำเร็จ"), icon: "check" },
  ];

  const carrier = order.shipment?.carrier || "";
  const trackingNumber = order.shipment?.trackingNumber || "";

  let trackingUrl = order.shipment?.url || "";
  if (!trackingUrl && trackingNumber) {
    if (/flash/i.test(carrier))
      trackingUrl = `https://www.flashexpress.co.th/tracking/?se=${encodeURIComponent(trackingNumber)}`;
    else if (/kerry|kex/i.test(carrier))
      trackingUrl = `https://th.kerryexpress.com/th/track/?track=${encodeURIComponent(trackingNumber)}`;
    else if (/ไปรษณีย์|ems|thai/i.test(carrier))
      trackingUrl = `https://track.thailandpost.co.th/?trackNumber=${encodeURIComponent(trackingNumber)}`;
    else if (/j&t|jtexpress/i.test(carrier))
      trackingUrl = `https://www.jtexpress.co.th/index/query/gzquery.html?bills=${encodeURIComponent(trackingNumber)}`;
  }

  const addr = state.user?.address;
  const addressDisplay =
    addr && addr.province
      ? `
    <div class="tracker-address-card">
      <div class="tracker-address-head">
        <span class="tracker-address-icon">${icon("map-pin", 18)}</span>
        <strong>${t("ที่อยู่จัดส่งพัสดุ")}</strong>
      </div>
      <p class="tracker-address-text">
        <strong>${escape(state.user.name)}</strong> (${t("เบอร์ติดต่อ")}: ${escape(addr.phone || "—")})<br/>
        ${escape(addr.houseNo || "")} ${addr.villageNo ? "หมู่ " + escape(addr.villageNo) : ""}
        ${addr.alley ? "ซ. " + escape(addr.alley) : ""} ${addr.road ? "ถ. " + escape(addr.road) : ""}
        ต.${escape(addr.subdistrict || "")} อ.${escape(addr.district || "")} จ.${escape(addr.province || "")} ${escape(addr.postalCode || "")}
      </p>
    </div>
  `
      : `
    <div class="tracker-address-card">
      <div class="tracker-address-head">
        <span class="tracker-address-icon">${icon("map-pin", 18)}</span>
        <strong>${t("ที่อยู่จัดส่งพัสดุ")}</strong>
      </div>
      <p class="tracker-address-text">${t("ที่อยู่ตัวแทนรับพัสดุประจำกลุ่ม")} (${escape(t(p?.terms || t("สินค้าเป็นแพ็กเดียว สมาชิกตกลงการแบ่งรับกันในกลุ่ม")))})</p>
    </div>
  `;

  const timelineMilestones = [];
  if (["completed", "delivered"].includes(order.status) || order.deliveredAt) {
    timelineMilestones.push({
      time: order.deliveredAt || new Date().toISOString(),
      title: t("พัสดุส่งถึงผู้รับเรียบร้อยแล้ว มีผู้รับลงชื่อรับของ"),
      status: "done",
    });
  }
  if (currentStep >= 4) {
    timelineMilestones.push({
      time:
        order.shipment?.updatedAt ||
        order.shipment?.shippedAt ||
        new Date().toISOString(),
      title: t("พนักงานขนส่งกำลังนำจ่ายพัสดุให้คุณ"),
      status: currentStep === 4 ? "active" : "done",
    });
  }
  if (currentStep >= 3) {
    timelineMilestones.push({
      time: order.shipment?.shippedAt || new Date().toISOString(),
      title: `${t("บริษัทขนส่งเข้ารับพัสดุจากร้านค้าแล้ว")} (${escape(carrier || t("ขนส่ง"))})`,
      status: currentStep === 3 ? "active" : "done",
    });
  }
  if (currentStep >= 2) {
    timelineMilestones.push({
      time:
        order.history?.find(
          (h) =>
            h.type === "order_status_changed" &&
            h.newState === "preparing_order",
        )?.at ||
        order.createdAt ||
        new Date().toISOString(),
      title: t("ผู้ขายบรรจุสินค้าลงกล่องและออกหมายเลขพัสดุ"),
      status: currentStep === 2 ? "active" : "done",
    });
  }
  timelineMilestones.push({
    time: order.createdAt || new Date().toISOString(),
    title: t("ชำระเงินเรียบร้อย"),
    status: "done",
  });

  return `<section class="order-tracker-card" aria-labelledby="tracker-title">
    <div class="tracker-header">
      <div class="tracker-title-wrap">
        <span class="tracker-badge"><span class="pulse-dot"></span> ${t("สินค้าจริง (Physical)")}</span>
        <h2 id="tracker-title">${icon("truck", 22)} ${t("ตัวติดตามการจัดส่งพัสดุ")}</h2>
      </div>
      <span class="tracker-status-tag ${order.status}">${orderStatus(order.status)}</span>
    </div>

    <!-- Visual 5-Step Stepper -->
    <div class="tracker-stepper" role="progressbar" aria-valuenow="${currentStep}" aria-valuemin="1" aria-valuemax="5">
      ${steps
        .map((st, idx) => {
          const isDone = st.num < currentStep;
          const isActive = st.num === currentStep;
          const statusClass = isDone
            ? "is-done"
            : isActive
              ? "is-active"
              : "is-pending";
          return `
          <div class="tracker-step ${statusClass}">
            <div class="tracker-step-node">
              <span class="tracker-step-icon">${icon(isDone ? "check" : st.icon, 18)}</span>
            </div>
            <span class="tracker-step-title">${st.title}</span>
            ${idx < steps.length - 1 ? `<div class="tracker-step-connector ${isDone ? "is-done" : ""}"></div>` : ""}
          </div>
        `;
        })
        .join("")}
    </div>

    <!-- Carrier & Tracking Info Box -->
    ${
      order.shipment
        ? `
      <div class="tracker-carrier-box">
        <div class="tracker-carrier-left">
          <span class="carrier-badge ${carrier.toLowerCase().replace(/[^a-z]/g, "")}">
            ${icon("truck", 16)} <strong>${escape(carrier || t("ขนส่ง"))}</strong>
          </span>
          <div class="tracking-code-group">
            <small class="tracking-label">${t("เลขพัสดุ")}</small>
            <strong class="tracking-code">${escape(trackingNumber || "—")}</strong>
          </div>
        </div>
        <div class="tracker-carrier-actions">
          ${
            trackingNumber
              ? `
            <button type="button" class="button outline copy-tracking-btn" data-action="copy-tracking" data-tracking="${escape(trackingNumber)}">
              ${icon("copy", 16)} <span>${t("คัดลอกเลขพัสดุ")}</span>
            </button>
          `
              : ""
          }
          ${
            trackingUrl
              ? `
            <a href="${escape(trackingUrl)}" target="_blank" rel="noopener noreferrer" class="button primary track-external-btn">
              ${t("เปิดเว็บตรวจสอบสถานะขนส่ง")} ${icon("arrow", 16)}
            </a>
          `
              : ""
          }
        </div>
      </div>
    `
        : `
      <div class="tracker-empty-shipment">
        <div class="tracker-empty-icon">${icon("package", 28)}</div>
        <div>
          <strong>${t("ยังไม่มีข้อมูลจัดส่ง")}</strong>
          <p>${t("ผู้ขายจะกรอกหมายเลขพัสดุและบริษัทขนส่งเมื่อจัดส่งสินค้า")}</p>
        </div>
      </div>
    `
    }

    <!-- Recipient Address Card -->
    ${addressDisplay}

    <!-- Timeline of Shipping Checkpoints -->
    <div class="tracker-timeline-section">
      <h3 class="tracker-timeline-heading">${icon("clock", 18)} ${t("ไทม์ไลน์การเดินทางของพัสดุ")}</h3>
      <ol class="tracker-timeline-list">
        ${timelineMilestones
          .map(
            (m) => `
          <li class="tracker-timeline-item ${m.status}">
            <span class="tracker-timeline-dot"></span>
            <div class="tracker-timeline-body">
              <strong>${escape(m.title)}</strong>
              <time datetime="${escape(m.time)}">${escape(dateTime(m.time))}</time>
            </div>
          </li>
        `,
          )
          .join("")}
      </ol>
    </div>

    <!-- Seller Shipping Update Form -->
    ${
      permissions.shipment
        ? `
      <details class="seller-shipping-accordion">
        <summary class="seller-shipping-summary">
          ${icon("edit", 16)} <strong>${t("บันทึกข้อมูลการจัดส่งพัสดุ")} (${t("สำหรับผู้ขาย")})</strong>
        </summary>
        <form id="shipment-form" class="form-panel" data-id="${id}">
          <label>${t("เลือกบริษัทขนส่ง")}
            <select name="carrier" id="shipment-carrier-select">
              <option value="Flash Express" ${carrier === "Flash Express" ? "selected" : ""}>Flash Express ⚡</option>
              <option value="Kerry Express" ${carrier === "Kerry Express" ? "selected" : ""}>Kerry Express 📦</option>
              <option value="ไปรษณีย์ไทย EMS" ${carrier === "ไปรษณีย์ไทย EMS" ? "selected" : ""}>ไปรษณีย์ไทย EMS 📮</option>
              <option value="J&T Express" ${carrier === "J&T Express" ? "selected" : ""}>J&T Express 🚚</option>
              <option value="Shopee Xpress" ${carrier === "Shopee Xpress" ? "selected" : ""}>Shopee Xpress 🛍️</option>
              <option value="อื่น ๆ" ${carrier && !["Flash Express", "Kerry Express", "ไปรษณีย์ไทย EMS", "J&T Express", "Shopee Xpress"].includes(carrier) ? "selected" : ""}>อื่น ๆ (ระบุเอง)</option>
            </select>
          </label>
          <label>${t("เลขพัสดุ")}
            <input name="trackingNumber" id="shipment-tracking-input" placeholder="เช่น TH0402948291A" maxlength="500" value="${escape(trackingNumber)}"/>
          </label>
          <label>${t("ลิงก์เว็บขนส่ง (อัตโนมัติหรือระบุเอง)")}
            <input name="url" id="shipment-url-input" type="url" placeholder="https://..." maxlength="500" value="${escape(order.shipment?.url || "")}"/>
          </label>
          <p class="field-help">${t("กรอกเลขติดตามหรือลิงก์อย่างน้อยหนึ่งช่อง")}</p>
          <button class="button primary" type="submit">${t("บันทึกการจัดส่งเดโม")}</button>
        </form>
      </details>
    `
        : ""
    }
  </section>`;
}
function orderPage(id) {
  const g = group(id);
  if (!g) return notFound();
  if (!requireAuth(`/orders/${id}`))
    return authRequiredView(
      t("สรุปคำสั่งซื้อเดโม"),
      t("เข้าสู่ระบบเพื่อดูสรุปคำสั่งซื้อ"),
    );
  if (supabaseConfigured)
    return `<div class="empty"><h1>${t("ขั้นตอนคำสั่งซื้อยังไม่เชื่อม")}</h1><p>${t("กลุ่มนี้ใช้ Supabase แต่คำสั่งซื้อและการชำระเงินยังเป็นเดโม จึงยังเปิดขั้นตอนนี้ไม่ได้")}</p>${a(`/groups/${id}`, t("กลับไปดูกลุ่ม"), "button outline")}</div>`;
  const order = orderFor(id),
    permissions = order ? orderPermissions(order, state.user) : null;
  if (
    order && order.status !== "waiting_for_members"
      ? !permissions.view
      : !g.members.includes(state.user.id)
  )
    return `<div class="empty"><h1>${t("orderUnauthorized")}</h1>${a("/my-groups", t("กลุ่มของฉัน"), "button secondary")}</div>`;
  const model = order && order.status !== "waiting_for_members" ? order : g,
    alloc = shares(model),
    costs = costBreakdown(model.costs, model.members.length),
    ready = allApproved(g);
  const action = (next, label) =>
    `<button class="button primary" data-action="order-transition" data-id="${id}" data-next="${next}">${t(label)}</button>`;
  const p = listing(g.listingId);
  const isPhysical = p ? p.kind === "สินค้า" : true;
  return `${title(t("สรุปคำสั่งซื้อเดโม"), escape(g.name))}<div class="narrow order-detail">
    <div class="info-box">${t("เดโมเท่านั้น: HarnKhong ไม่รับฝาก ถือ โอน หรือคืนเงินจริง ไม่มีการตรวจสอบธนาคาร")}</div>
    <div class="cost-card"><h2>${t("ค่าใช้จ่าย")}</h2><div><span>${t("สินค้า")}</span><b>${money(costs.product)}</b></div><div><span>${costs.deliveryPerMember === null ? t("ค่าส่ง") : t("ค่าส่ง {amount} × {count} คน", { amount: money(costs.deliveryPerMember), count: model.members.length })}</span><b>${money(costs.delivery)}</b></div>${costs.commissionFromOwner ? "" : `<div><span>${costs.deliveryPerMember === null ? t("ค่าบริการ") : t("ค่าธรรมเนียมแอป 2%")}</span><b>${money(costs.service)}</b></div>`}<div class="total"><span>${t("รวม")}</span><b>${money(costs.total)}</b></div><h3>${t("ส่วนแบ่งสมาชิก")}</h3>${model.members.map((memberId) => `<div><span>${escape(actorName(memberId))}</span><b>${money(alloc[memberId])}</b></div>`).join("")}</div>
    ${
      !order || order.status === "waiting_for_members"
        ? `<section class="form-panel"><h2>${!groupFull(g) ? orderStatus("waiting_for_members") : t("รอยืนยันยอด")}</h2><p>${ready ? t("สมาชิกครบและยืนยันยอดรอบล่าสุดทุกคนแล้ว") : t("ยังสรุปไม่ได้: ต้องมีสมาชิกครบและยืนยันยอดรอบล่าสุดทุกคน")}</p>
    ${g.ownerId === state.user.id ? `<form id="order-form" data-id="${id}"><label>${t("ระยะตรวจรับเดโม (ชั่วโมง)")}<input name="hours" type="number" min="1" max="720" value="24" required/></label><button class="button primary full" type="submit" ${ready ? "" : "disabled"}>${t("บันทึกคำสั่งซื้อเดโม")}</button></form>` : `<p>${t("หัวหน้ากลุ่มเป็นผู้สร้างคำสั่งซื้อ")}</p>`}</section>`
        : `
    <section class="activity"><h2>${t("สถานะคำสั่งซื้อ")}: ${orderStatus(order.status)}</h2><p>${t("ยืนยันยอดเงินแยกจากการแจ้งชำระและการตรวจยอดเดโม")}</p>
    ${order.status === "pending_payment" ? `<p>${t("orderPaymentPending")}</p>` : ""}${order.status === "disputed" ? `<p class="warning">${t("orderDisputeUnresolved")}</p>` : ""}
    <div class="order-actions">${permissions.prepare ? action("preparing_order", "เริ่มเตรียมสินค้าเดโม") : ""}${permissions.deliver ? action("delivered", "ยืนยันว่าได้รับสินค้า (เดโม)") : ""}${permissions.inspect ? action("inspection_period", "เริ่มระยะตรวจรับเดโม") : ""}</div>
    ${order.inspection ? `<p>${t("เริ่มตรวจรับ")}: ${escape(dateTime(order.inspection.startedAt))}</p><p>${t("สิ้นสุดตรวจรับ")}: ${escape(dateTime(order.inspection.deadline))}</p>` : ""}
    ${order.status === "inspection_period" ? `<p>${t("ไม่มีการจบคำสั่งซื้อหรือปล่อยเงินอัตโนมัติ")}</p>${permissions.leader ? `<button class="button primary" data-action="order-transition" data-id="${id}" data-next="completed" ${permissions.complete ? "" : "disabled"}>${t("จบคำสั่งซื้อเดโม")}</button><p>${permissions.complete ? "" : t("orderInspectionActive")}</p>` : ""}` : ""}
    ${order.refund ? `<div class="info-box">${t("บันทึกผลคืนเงินจำลองแล้ว ไม่ได้คืนเงินจริง")}: ${money(order.refund.amountSatang)}<p>${t("คืนเงินจำลองนับเฉพาะยอดที่ตรวจยืนยันเดโมแล้ว")}</p><p class="user-content">${escape(order.refund.note)}</p></div>` : ""}</section>
    <section class="activity"><h2>${t("สถานะการชำระจำลอง")}</h2><p>${t("ไม่มีหลักฐานยืนยันธุรกรรมธนาคาร ทุกการตรวจยอดเป็นการจำลอง")}</p><div class="order-payments">${order.members
      .map((memberId) => {
        const payment = order.payments[memberId];
        return `<article><b>${escape(actorName(memberId))} · ${money(payment.amountSatang)}</b><p>${paymentStatus(payment.status)}</p>
      ${permissions.reportPayment && state.user.id === memberId ? `<button class="button outline" data-action="payment-open" data-id="${id}">${t("เปิด QR จำลองและแจ้งชำระ")}</button>` : ""}
      ${permissions.verifyPayment && payment.status === "payment_reported" ? `<button class="button outline" data-action="payment-update" data-id="${id}" data-member="${escape(memberId)}" data-next="verification_pending">${t("รับเรื่องตรวจยอดเดโม")}</button>` : ""}
      ${permissions.verifyPayment && payment.status === "verification_pending" ? `<div class="order-actions"><button class="button outline" data-action="payment-update" data-id="${id}" data-member="${escape(memberId)}" data-next="verified">${t("ยืนยันตรวจยอด (จำลองเท่านั้น)")}</button><button class="button subtle" data-action="payment-update" data-id="${id}" data-member="${escape(memberId)}" data-next="unpaid">${t("ให้แจ้งชำระใหม่")}</button></div>` : ""}</article>`;
      })
      .join("")}</div></section>
    ${
      isPhysical
        ? renderPhysicalShipmentTracker(order, p, permissions, id)
        : `
    <section class="activity"><h2>${t("การจัดส่ง")}</h2><p>${t("ข้อมูลจัดส่งกรอกเองในเดโม ยังไม่ตรวจสอบกับขนส่ง")}</p>
    ${order.shipment ? `<p>${t("ผู้ขนส่ง")}: ${escape(order.shipment.carrier || "—")}</p><p>${t("เลขติดตาม")}: ${escape(order.shipment.trackingNumber || "—")}</p>${order.shipment.url ? `<p><a href="${escape(order.shipment.url)}" target="_blank" rel="noopener noreferrer">${t("เปิดลิงก์ติดตามที่ผู้ขายกรอก")}</a></p>` : ""}<p>${t("ส่งเมื่อ")}: ${escape(dateTime(order.shipment.shippedAt))}</p>` : `<p>${t("ยังไม่มีข้อมูลจัดส่ง")}</p>`}
    ${order.deliveredAt ? `<p>${t("ยืนยันรับเมื่อ")}: ${escape(dateTime(order.deliveredAt))}</p>` : ""}
    ${permissions.shipment ? `<form id="shipment-form" class="form-panel" data-id="${id}"><label>${t("ผู้ขนส่ง")}<input name="carrier" maxlength="500" value="${escape(order.shipment?.carrier || "")}"/></label><label>${t("เลขติดตาม")}<input name="trackingNumber" maxlength="500" value="${escape(order.shipment?.trackingNumber || "")}"/></label><label>${t("ลิงก์ติดตาม (http หรือ https)")}<input name="url" type="url" maxlength="500" value="${escape(order.shipment?.url || "")}"/></label><p>${t("กรอกเลขติดตามหรือลิงก์อย่างน้อยหนึ่งช่อง")}</p><button class="button primary" type="submit">${t("บันทึกการจัดส่งเดโม")}</button></form>` : ""}</section>`
    }
    ${disputePanel(order, permissions)}${orderHistory(order)}`
    }
    ${order?.legacy ? `<p class="warning">${t("นำเข้าคำสั่งซื้อเก่าโดยไม่ถือว่าเคยชำระเงินแล้ว")}</p>` : ""}
    ${permissions?.reportPayment ? paymentDialog(order, demoReference()) : ""}${a(`/groups/${id}`, t("กลับไปดูกลุ่ม"), "button outline full")}</div>`;
}
function notFound() {
  return `<div class="empty"><h1>${t("ไม่พบหน้านี้")}</h1><p>${t("ลิงก์อาจไม่ถูกต้องหรือรายการถูกลบ")}</p>${a("/", t("กลับหน้าแรก"), "button primary")}</div>`;
}
function route() {
  const path = decodeURIComponent(location.pathname);
  if (
    path === "/marketplace/secondhand" ||
    path.startsWith("/seller/") ||
    path.startsWith("/checkout/secondhand/")
  ) {
    history.replaceState({}, "", "/");
    return home();
  }
  if (path === "/") return home();
  if (path === "/explore") return explore();
  if (path === "/deals") return dealsPage();
  if (path === "/demo-accept")
    return demoApprovalPage(
      new URLSearchParams(location.search).get("accepted") === "1",
    );
  if (path === "/subscription") return subscriptionPage();
  if (/^\/products\/[^/]+$/.test(path))
    return legacyProductRoute(path.split("/")[2]);
  if (/^\/groups\/[^/]+\/join$/.test(path)) return joinPage(path.split("/")[2]);
  if (/^\/groups\/[^/]+\/chat$/.test(path))
    return groupChatPage(path.split("/")[2]);
  if (path === "/groups/create") return createPage();
  if (/^\/groups\/[^/]+$/.test(path)) return groupPage(path.split("/")[2]);
  if (path === "/login") return authPage();
  if (path === "/register") return authPage(true);
  if (path === "/my-groups") return myGroups();
  if (path === "/my-orders") return myOrdersPage();
  if (path === "/chat") return chatList();
  if (/^\/chat\/[^/]+$/.test(path)) return chatPage(path.split("/")[2]);
  if (path === "/notifications") return notifications();
  if (/^\/profile\/member\/[^/]+$/.test(path))
    return memberProfilePage(path.split("/")[3]);
  if (path === "/profile/me") return myProfilePage();
  if (path === "/profile") return profile();
  if (/^\/shops\/[^/]+$/.test(path)) return shopPage(path.split("/")[2]);
  if (/^\/orders\/[^/]+$/.test(path)) return orderPage(path.split("/")[2]);
  const requestPage = requestMarketplace.route(path);
  if (requestPage !== null) return requestPage;
  return notFound();
}
function updateFilterCarousel() {
  const carousel = document.querySelector(".filter-carousel"),
    row = carousel?.querySelector(".filter-row");
  if (!row) return;
  const previous = row.scrollLeft > 2,
    next = row.scrollLeft + row.clientWidth < row.scrollWidth - 2;
  carousel.classList.toggle("can-scroll-prev", previous);
  carousel.classList.toggle("can-scroll-next", next);
  carousel.querySelector(".filter-scroll-prev").hidden = !previous;
  carousel.querySelector(".filter-scroll-next").hidden = !next;
}
function groupsLoadingSkeleton() {
  const isHome = location.pathname === "/",
    isExplore = location.pathname === "/explore",
    count = isHome ? 3 : 6;
  const skeletonCard = () =>
    `<article class="groups-skeleton-card" aria-hidden="true"><span class="skeleton-block skeleton-media"></span><div class="groups-skeleton-content"><div class="groups-skeleton-topline"><span class="skeleton-block skeleton-category"></span><span class="skeleton-block skeleton-pill"></span></div><span class="skeleton-block skeleton-title"></span><span class="skeleton-block skeleton-description"></span><div class="groups-skeleton-price"><div><span class="skeleton-block skeleton-price-label"></span><span class="skeleton-block skeleton-price-main"></span></div><div><span class="skeleton-block skeleton-price-label"></span><span class="skeleton-block skeleton-price-sub"></span></div></div><div class="groups-skeleton-members"><span class="skeleton-block skeleton-member-label"></span><span class="skeleton-block skeleton-progress"></span></div><span class="skeleton-block skeleton-leader"></span><span class="skeleton-block skeleton-terms"></span><span class="skeleton-block skeleton-button"></span><span class="skeleton-block skeleton-share"></span></div></article>`;
  return `<section class="groups-loading" role="status" aria-live="polite" aria-busy="true" aria-label="${t("กำลังโหลดกลุ่มจาก Supabase")}">
    <span class="sr-only">${t("กำลังโหลดกลุ่มจาก Supabase")}</span>
    ${isHome ? `<div class="home-hero-skeleton" aria-hidden="true"><div class="home-hero-skeleton-copy"><span class="skeleton-block hero-skeleton-title"></span><span class="skeleton-block hero-skeleton-copy-line"></span><span class="skeleton-block hero-skeleton-copy-line short"></span><span class="skeleton-block hero-skeleton-search"></span><div class="hero-skeleton-tags"><span class="skeleton-block"></span><span class="skeleton-block"></span><span class="skeleton-block"></span></div><span class="skeleton-block hero-skeleton-points"></span></div><span class="skeleton-block home-hero-skeleton-visual"></span></div>` : ""}
    ${isHome ? `<div class="groups-skeleton-heading"><span class="skeleton-block skeleton-heading-title"></span><span class="skeleton-block skeleton-heading-subtitle"></span></div>` : isExplore ? `<div class="groups-skeleton-page-heading"><span class="skeleton-block skeleton-page-title"></span><span class="skeleton-block skeleton-heading-subtitle"></span></div><span class="skeleton-block skeleton-search"></span><div class="groups-skeleton-filters">${Array.from({ length: 5 }, () => `<span class="skeleton-block skeleton-filter"></span>`).join("")}</div><div class="groups-skeleton-heading"><span class="skeleton-block skeleton-heading-title"></span><span class="skeleton-block skeleton-heading-subtitle"></span></div>` : ""}
    <div class="groups-skeleton-grid ${isHome ? "is-home" : isExplore ? "is-explore" : ""}" aria-hidden="true">${Array.from({ length: count }, skeletonCard).join("")}</div>
  </section>`;
}
function render() {
  if (location.pathname === "/admin" || location.pathname.startsWith("/admin/")) {
    doodleFooterRoot?.unmount();
    doodleFooterRoot = null;
    profileBadgeRoot?.unmount();
    profileBadgeRoot = null;
    pastGroupsFolderRoot?.unmount();
    pastGroupsFolderRoot = null;
    adminPageModulePromise ||= import("./admin.js");
    adminPageModulePromise.then((module) => {
      adminPageModule = module;
      if (location.pathname === "/admin" || location.pathname.startsWith("/admin/"))
        module.mountAdminPage({ supabase, supabaseConfigured });
    });
    return;
  }
  adminPageModule?.unmountAdminPage();
  syncPushDevice();
  scheduleAppPrompt();
  const createGroupRoute = location.pathname === "/groups/create";
  if (
    !/^\/groups\/[^/]+\/chat$/.test(location.pathname) &&
    groupChatPollTimer
  ) {
    clearInterval(groupChatPollTimer);
    groupChatPollTimer = null;
    groupChatPollId = null;
  }
  if (
    !(
      location.pathname.startsWith("/chat/") &&
      new URLSearchParams(location.search).has("conversation")
    ) &&
    secondhandChatPollTimer
  ) {
    clearInterval(secondhandChatPollTimer);
    secondhandChatPollTimer = null;
    secondhandChatPollId = null;
  }
  document.documentElement.dataset.theme = theme;
  document.body.classList.toggle("mobile-menu-open", mobileMenuOpen);
  const headerScrolled = window.scrollY > 10;
  const unread = state.user ? unreadNoteCount() : 0;
  const nav = [
    ["/", "home", t("หน้าแรก")],
    ["/explore", "search", t("หาตี้ว่าง")],
    ["/my-groups", "users", t("ตี้ของฉัน")],
    ["/requests", "tag", t("โพสต์หาตี้")],
    ["/chat", "chat", t("แชต")],
    ["/profile", "user", t("บัญชี")],
    ["/subscription", "sparkles", t("แพ็กเกจ")],
  ];
  const desktopNav = nav.slice(0, 5);
  // Keep the phone tab bar focused on the five primary destinations.
  const bottomNav = nav.slice(0, 5);
  // Request Marketplace pages light up "กำลังหากลุ่ม".
  const requestArea = /^\/(requests(\/|$)|my-requests$|my-offers$)/.test(location.pathname);

  renderGeneration += 1;
  doodleFooterRoot?.unmount();
  doodleFooterRoot = null;
  profileBadgeRoot?.unmount();
  profileBadgeRoot = null;
  pastGroupsFolderRoot?.unmount();
  pastGroupsFolderRoot = null;

  document.querySelector("#app").innerHTML = `
    ${icons}
    <header class="site-header${headerScrolled ? " is-scrolled" : ""}${mobileMenuOpen ? " menu-open" : ""}">
      <div class="header-inner">
        ${a("/", `<img class="logo-mark" src="/images/harnkhong-logo.png" alt=""/><span class="logo-text">HarnKhong<small>${t("หารของด้วยกัน")}</small></span>`, "brand")}
        <nav class="desktop-nav" aria-label="${t("เมนูหลัก")}">
          ${desktopNav.map(([href, , label]) => a(href, label, "nav-link " + (location.pathname === href || (href === "/requests" && requestArea) || (href === "/profile" && location.pathname.startsWith("/profile/")) || (href === "/marketplace/secondhand" && location.pathname.startsWith("/checkout/secondhand/")) ? "active" : ""))).join("")}
        </nav>
        <div class="header-actions">
          ${/^\/groups\/[^/]+$/.test(location.pathname) ? "" : `<div class="header-create-menu-wrap"><button type="button" class="button primary header-create-btn" data-action="listing-menu-toggle" aria-expanded="${listingMenuOpen}" aria-haspopup="menu">${icon("plus", 18)} ${t("สร้างกลุ่มหารของ")}</button>${listingMenuOpen ? `<div class="header-create-dropdown" role="menu">${a("/groups/create", `<span class="header-create-option-icon">${icon("users", 20)}</span><span><strong>${t("สร้างกลุ่มหารของ")}</strong><small>${t("ชวนคนร่วมซื้อ")}</small></span>`, "header-create-option")}${a("/requests/new", `<span class="header-create-option-icon">${icon("search", 20)}</span><span><strong>${t("โพสต์หาของหาร")}</strong><small>${t("ให้เจ้าของกลุ่มเสนอ")}</small></span>`, "header-create-option")}</div>` : ""}</div>`}
          ${a("/notifications", `${icon("bell", 22)}<span class="sr-only">${t("การแจ้งเตือน")}</span>${unread ? `<i>${unread}</i>` : ""}`, "icon-button header-notifications-btn")}
          ${state.user ? `<div class="profile-menu-wrap"><button type="button" class="profile-pill" data-action="profile-menu-toggle" aria-expanded="${profileMenuOpen}" aria-haspopup="menu"><span class="avatar tiny">${profileAvatarMarkup(state.user)}</span><span class="header-user-name">${escape(state.user.name)}</span><span class="profile-menu-chevron" aria-hidden="true">⌄</span></button>${profileMenuOpen ? `<div class="profile-dropdown" role="menu"><div class="profile-dropdown-heading"><div class="profile-dropdown-identity"><strong>${escape(state.user.name)}</strong><small>${escape(state.user.email || "")}</small></div><button type="button" class="profile-dropdown-reload" data-action="reload-page" aria-label="${t("รีเฟรชหน้าเว็บ")}" title="${t("รีเฟรชหน้าเว็บ")}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg></button></div>${a("/profile", `${icon("user", 18)}<span>${t("บัญชี")}</span>`, "profile-dropdown-link")}${a("/chat", `${icon("chat", 18)}<span>${t("แชตกลุ่ม")}</span>`, "profile-dropdown-link")}${a("/notifications", `${icon("bell", 18)}<span>${t("การแจ้งเตือน")}</span>${unread ? `<i>${unread}</i>` : ""}`, "profile-dropdown-link")}<button type="button" role="menuitem" class="profile-dropdown-link" data-action="theme-toggle"><span class="profile-dropdown-theme-icon" aria-hidden="true">${theme === "dark" ? "☀" : "☾"}</span><span>${theme === "dark" ? t("โหมดสว่าง") : t("โหมดมืด")}</span><small class="profile-dropdown-state">${theme === "dark" ? t("เปิด") : t("ปิด")}</small></button></div>` : ""}</div>` : `<div class="profile-menu-wrap"><button type="button" class="profile-pill profile-menu-guest" data-action="profile-menu-toggle" aria-label="${t("เมนูบัญชี")}" aria-expanded="${profileMenuOpen}" aria-haspopup="menu">${icon("user", 18)}<span class="profile-menu-chevron" aria-hidden="true">⌄</span></button>${profileMenuOpen ? `<div class="profile-dropdown" role="menu"><div class="profile-dropdown-heading"><div class="profile-dropdown-identity"><strong>${t("บัญชี")}</strong><small>${t("เข้าสู่ระบบเพื่อใช้งานบัญชี แชต และการแจ้งเตือน")}</small></div><button type="button" class="profile-dropdown-reload" data-action="reload-page" aria-label="${t("รีเฟรชหน้าเว็บ")}" title="${t("รีเฟรชหน้าเว็บ")}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg></button></div>${a("/profile", `${icon("user", 18)}<span>${t("บัญชี")}</span>`, "profile-dropdown-link")}${a("/chat", `${icon("chat", 18)}<span>${t("แชตกลุ่ม")}</span>`, "profile-dropdown-link")}${a("/notifications", `${icon("bell", 18)}<span>${t("การแจ้งเตือน")}</span>`, "profile-dropdown-link")}<button type="button" role="menuitem" class="profile-dropdown-link" data-action="theme-toggle"><span class="profile-dropdown-theme-icon" aria-hidden="true">${theme === "dark" ? "☀" : "☾"}</span><span>${theme === "dark" ? t("โหมดสว่าง") : t("โหมดมืด")}</span><small class="profile-dropdown-state">${theme === "dark" ? t("เปิด") : t("ปิด")}</small></button><button type="button" role="menuitem" class="profile-dropdown-link" data-action="open-auth" data-step="1">${icon("user", 18)}<span>${t("เข้าสู่ระบบ")}</span></button></div>` : ""}</div><button type="button" class="button primary header-login-btn" data-action="open-auth" data-step="1">${icon("user", 18)} ${t("เข้าสู่ระบบ")}</button>`}
          <button type="button" class="icon-button mobile-menu-toggle" data-action="mobile-menu-toggle" aria-label="${mobileMenuOpen ? t("ปิดเมนู") : t("เปิดเมนู")}" aria-expanded="${mobileMenuOpen}" aria-controls="mobile-menu"><span></span><span></span></button>
        </div>
      </div>
      <div class="mobile-menu${mobileMenuOpen ? " is-open" : ""}" id="mobile-menu" aria-hidden="${!mobileMenuOpen}">
        <nav aria-label="${t("เมนูหลัก")}">
          ${nav.map(([href, ic, label]) => a(href, `${icon(ic, 21)}<span>${label}</span>`, location.pathname === href || (href === "/requests" && requestArea) || (href === "/profile" && location.pathname.startsWith("/profile/")) ? "active" : "")).join("")}
        </nav>
        <div class="mobile-menu-actions">
          ${/^\/groups\/[^/]+$/.test(location.pathname) ? "" : a("/groups/create", `${icon("plus", 18)} ${t("เปิดกลุ่ม")}`, "button primary")}${a("/requests/new", `${icon("search", 18)} ${t("โพสต์หาของหาร")}`, "button outline")}
          ${state.user ? a("/profile", `${icon("user", 18)} ${t("บัญชี")}`, "button outline") : `<button type="button" class="button primary" data-action="open-auth" data-step="1">${icon("user", 18)} ${t("เข้าสู่ระบบ")}</button>`}
        </div>
      </div>
    </header>

    <main class="main-wrap${location.pathname === "/" ? " home-main" : ""}" id="main">${groupsLoading && !createGroupRoute ? groupsLoadingSkeleton() : groupsError && !createGroupRoute ? `<div class="empty"><h2>${t("โหลดกลุ่มไม่สำเร็จ")}</h2><p>${escape(authErrorMessage(groupsError))}</p><details class="load-error-details"><summary>${t("รายละเอียดข้อผิดพลาด")}</summary><code>${escape(`${groupsError?.code || groupsError?.name || "Error"}: ${groupsError?.message || "ไม่มีรายละเอียด"}`)}</code></details><button class="button primary" data-action="refresh-groups">${t("ลองอีกครั้ง")}</button></div>` : `${groupsLoading ? `<section class="create-load-warning" role="status"><strong>${t("กำลังโหลดกลุ่มจาก Supabase")}</strong></section>` : ""}${groupsError ? `<section class="create-load-warning" role="alert"><div><strong>${t("โหลดข้อมูลกลุ่มไม่สำเร็จ")}</strong><p>${escape(authErrorMessage(groupsError))}</p><details class="load-error-details"><summary>${t("รายละเอียดข้อผิดพลาด")}</summary><code>${escape(`${groupsError?.code || groupsError?.name || "Error"}: ${groupsError?.message || "ไม่มีรายละเอียด"}`)}</code></details></div><button class="button outline" data-action="refresh-groups">${t("ลองอีกครั้ง")}</button></section>` : ""}${route()}`}</main>

    <nav class="bottom-nav" aria-label="${t("เมนูด้านล่าง")}">
      ${bottomNav.map(([href, ic, label]) => a(href, `${icon(ic, 22)}<span>${label}</span>`, location.pathname === href || (href === "/requests" && requestArea) || (href === "/profile" && location.pathname.startsWith("/profile/")) ? "active" : "")).join("")}
    </nav>


    <div id="interactive-footer"></div>

    ${authModalActive ? `<dialog class="auth-modal-overlay" id="auth-modal-overlay" aria-label="${t("เข้าสู่ระบบ")}">${renderPhoneMockup(mockupCurrentStep, true)}</dialog>` : ""}
  `;

  if (["/profile", "/profile/me"].includes(location.pathname) && state.user) {
    const badgeMount = document.querySelector("#profile-lanyard-badge");
    if (badgeMount) whenReactUi(badgeMount, () => {
      profileBadgeRoot = createRoot(badgeMount);
      profileBadgeRoot.render(
        React.createElement(LanyardBadge, {
          front: profileBadgeFace(state.user),
          back: profileBadgeFace(state.user, true),
          strapText: "HarnKhong",
          strapLabel: t("โปรไฟล์สมาชิก"),
          strapColor: "#0868d8",
          inkColor: "#ffffff",
          cardColor: "#f5f9ff",
          flipButton: false,
          cardWidth: 320,
          height: "760px",
          className: "hk-lanyard",
          ariaLabel: t("แตะหรือกด Enter ที่บัตรเพื่อพลิกดูอีกด้าน"),
        }),
      );
    });
  }

  initializeListingEditor();
  initializeListingMap();
  void initializeMeetMap();
  void initializeSecondhandDetailMap();
  initializeSecondhandCheckout();
  initializeSecondhandPendingCountdown();
  void initializeSecondhandPendingQr();
  animatePricing();
  revealWhySection();
  revealHomeSections();
  remindDuePayments();
  mountPastGroupsFolder();

  const footerMount = document.querySelector("#interactive-footer");
  if (footerMount) {
    const quickLinks = [
      { label: t("สำรวจสินค้า"), href: "/explore" },
      ...(/^\/groups\/[^/]+$/.test(location.pathname)
        ? []
        : [{ label: t("เปิดกลุ่มใหม่"), href: "/groups/create" }]),
      { label: t("กลุ่มของฉัน"), href: "/my-groups" },
      { label: t("แชตติดต่อผู้ขาย"), href: "/chat" },
    ];
    const categoryLinks = [
      {
        label: t("แอปพลิเคชันและเว็บไซต์"),
        href:
          "/explore?category=" + encodeURIComponent("แอปพลิเคชันและเว็บไซต์"),
      },
      {
        label: t("ของใช้ทั่วไป"),
        href: "/explore?category=" + encodeURIComponent("ของใช้ทั่วไป"),
      },
      {
        label: t("สินค้าขายส่ง"),
        href: "/explore?category=" + encodeURIComponent("สินค้าขายส่ง"),
      },
      {
        label: t("บริการทั่วไป"),
        href: "/explore?category=" + encodeURIComponent("บริการทั่วไป"),
      },
      { label: t("หมวดทั้งหมด"), href: "/explore" },
    ];
    const helpLinks = [
      {
        label: t("เข้าสู่ระบบ"),
        href: "#login",
        onClick: () => openAuthModal(1),
      },
      {
        label: t("สมัครสมาชิก"),
        href: "#register",
        onClick: () => openAuthModal(2),
      },
      ...(!supabaseConfigured
        ? [
            {
              label: t("รีเซ็ตข้อมูลเดโม"),
              href: "#reset-demo",
              onClick: () => {
                if (confirm(t("ล้างข้อมูลเดโมในเบราว์เซอร์นี้และเริ่มใหม่?"))) {
                  state = initialState();
                  save();
                  go("/");
                  alertMessage(t("เริ่มข้อมูลเดโมใหม่แล้ว"));
                }
              },
            },
          ]
        : []),
    ];
    whenReactUi(footerMount, () => {
    doodleFooterRoot = createRoot(footerMount);
    doodleFooterRoot.render(
      React.createElement(DoodleCrewFooter, {
        wordmark: "HARNKHONG",
        brand: "HarnKhong",
        blurb: t(
          "สร้างกลุ่มหารค่าสินค้าหรือแพ็กเกจ ดูส่วนแบ่งและค่าส่งของสมาชิกก่อนยืนยันยอด",
        ),
        tagline: t("สร้างกลุ่มหารของและตรวจสอบยอดก่อนยืนยัน"),
        contacts: {
          email: "harnkhong@gmail.com",
          phone: "061-545-0471",
          instagram: "https://www.instagram.com/harnkhong",
          line: "https://lin.ee/NIsLRq9",
        },
        columns: [
          { title: t("เมนูด่วน"), links: quickLinks },
          { title: t("หมวดหมู่"), links: categoryLinks },
          { title: t("ช่วยเหลือ"), links: helpLinks },
        ],
        actions: [
          {
            label: t("เข้าสู่ระบบ"),
            variant: "outline",
            icon: "sparkle",
            onClick: () => openAuthModal(1),
          },
          {
            label: t("สมัครสมาชิก"),
            variant: "solid",
            icon: "heart",
            onClick: () => openAuthModal(2),
          },
        ],
        copyright: t("© 2026 HarnKhong"),
        legal: [],
        socials: [],
        preset: "auto",
        palette: {
          background: "var(--bg-card, #ffffff)",
          ink: "var(--ink, #102a43)",
          accent: "var(--blue, #0868ce)",
        },
        fontFamily: '"Plus Jakarta Sans", "IBM Plex Sans Thai", sans-serif',
        serifFamily: '"IBM Plex Sans Thai", sans-serif',
        tracking: -0.045,
        height: "760px",
        className: "harnkhong-doodle-footer",
      }),
    );
    });
  }

  startHeroHeadlineLoop();
  initHeroPhoneParallax();
  const demoExpiry = document.querySelector("[data-demo-expiry]");
  if (demoExpiry)
    startDemoCountdown(demoExpiry, Number(demoExpiry.dataset.demoExpiry));
  if (document.querySelector("#create-form")) {
    updateCreateFormUI();
    updatePreview();
  }
  const filterRow = document.querySelector(".filter-row");
  if (filterRow) {
    filterRow.addEventListener("scroll", updateFilterCarousel, {
      passive: true,
    });
    updateFilterCarousel();
  }
  const authDialog = document.querySelector("#auth-modal-overlay");
  if (authDialog) {
    authDialog.showModal();
    authDialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeAuthModal();
    });
  }
  document.documentElement.lang = locale;
  const groupId = location.pathname.match(/^\/groups\/([^/]+)$/)?.[1];
  applyMeta(
    pageMeta(location.pathname, {
      locale,
      heading: document.querySelector("#main h1")?.textContent,
      group: !groupId || groupsLoading || groupsError ? undefined : group(decodeURIComponent(groupId)) || null,
    }),
  );
  document
    .querySelectorAll('[data-action="toggle-mockup-pw"]')
    .forEach((button) =>
      button.setAttribute("aria-label", t("แสดงหรือซ่อนรหัสผ่าน")),
    );
  document
    .querySelector('.header-actions a[href="/notifications"]')
    .setAttribute("aria-label", t("การแจ้งเตือน"));
  const accountMenu = document.querySelector(".profile-dropdown");
  if (accountMenu) {
    const planStatus =
      subscriptionFor() === "plus"
        ? t("Plus · 49 บาท/เดือน")
        : t("Free · ใช้งานฟรี");
    accountMenu
      .querySelector('a[href="/profile"]')
      ?.insertAdjacentHTML(
        "afterend",
        `<a href="/subscription" data-link class="profile-dropdown-link subscription-dropdown-link">${icon("sparkles", 18)}<span>${t("แพ็กเกจสมาชิก")}</span><small class="profile-dropdown-state">${planStatus}</small></a>`,
      );
    accountMenu.insertAdjacentHTML(
      "beforeend",
      `<label class="profile-dropdown-locale">${t("ภาษา")}<select id="locale-select" aria-label="${t("ภาษา")}"><option value="th" ${locale === "th" ? "selected" : ""}>ไทย</option><option value="en" ${locale === "en" ? "selected" : ""}>English</option></select></label>`,
    );
  }
}
/** Selling (no split): on in demo/test mode until the database supports it. */
const SALE_ENABLED = !supabaseConfigured;
const formCosts = (d) => ({
  product: parseBaht(d.get("product") || "0"),
  delivery: Math.ceil(
    parseBaht(d.get("shippingTotal") || "0") /
      Math.max(1, Number(d.get("capacity")) || 1),
  ),
  mode: SEAT_MODE,
});
window.addEventListener("resize", updateFilterCarousel, { passive: true });
// Monthly pay day: type a day (1–28) or drag the slider; the two stay in sync.
function payDayGrid(selected, disabled = false) {
  const value = selected >= 1 && selected <= 28 ? selected : "";
  const dis = disabled ? "disabled" : "";
  return `<div class="payday-control"><div class="payday-input-row"><input class="payday-number" name="payDay" type="number" inputmode="numeric" min="1" max="28" step="1" value="${value}" placeholder="—" required ${dis} data-payday-number aria-label="${t("จ่ายทุกวันที่")}"/><span>${t("ของทุกเดือน")}</span></div><input class="payday-range" type="range" min="1" max="28" step="1" value="${value || 1}" ${dis} data-payday-range aria-label="${t("เลื่อนเพื่อเลือกวันที่")}"/><div class="payday-ticks" aria-hidden="true">${[1, 7, 14, 21, 28].map((d) => `<span>${d}</span>`).join("")}</div></div>`;
}
function updateCreateFormUI() {
  const form = document.querySelector("#create-form");
  if (!form) return;
  // Monthly groups pick a pay day; one-time groups pick a closing date.
  const billingMode = form.querySelector('[name="billing"]:checked')?.value === "monthly" ? "monthly" : "one_time";
  form.querySelectorAll("[data-billing-field]").forEach((field) => {
    const active = field.dataset.billingField === billingMode;
    field.hidden = !active;
    field.querySelectorAll("input, select").forEach((control) => {
      control.disabled = !active;
      control.required = active;
    });
  });
  // Split or sale: fields of the other kind are hidden and left out of validation and FormData.
  const kind = form.querySelector('[name="listingKind"]:checked')?.value === "sale" ? "sale" : "split";
  form.dataset.kind = kind;
  form.querySelectorAll("[data-kind-field]").forEach((field) => {
    const active = field.dataset.kindField === kind;
    field.hidden = !active;
    field.querySelectorAll("input, select, textarea").forEach((control) => {
      if (!active) control.disabled = true;
      else if (!control.closest("[data-billing-field]")) control.disabled = false;
    });
  });
  const groupNameLabel = form.querySelector('[name="name"]')?.closest("label");
  if (groupNameLabel?.firstChild) groupNameLabel.firstChild.textContent = kind === "sale" ? t("ชื่อรายการขาย") + " " : t("ชื่อกลุ่ม") + " ";
  if (lockAppCategory(form)) return syncCreateCategoryUI();
  const digital = form.querySelector('[name="productType"]:checked')?.value === "digital";
  const digitalFields = form.querySelector("#digital-product-fields");
  const deliverySection = form.querySelector("#physical-delivery-section");
  const handoffSection = form.querySelector("#digital-handoff-section");
  const pickup = form.querySelector('[name="deliveryMethod"]:checked')?.value === "pickup";
  if (digitalFields) digitalFields.hidden = !digital;
  if (deliverySection) deliverySection.hidden = digital;
  if (handoffSection) handoffSection.hidden = !digital;
  const shippingTotalWrap = form.querySelector("#shipping-total-wrap");
  if (shippingTotalWrap) shippingTotalWrap.hidden = digital;
  const summaryShippingRow = document.querySelector("#summary-shipping-row");
  if (summaryShippingRow) summaryShippingRow.hidden = digital;
  const pickupLocationWrap = form.querySelector("#pickup-location-wrap");
  if (pickupLocationWrap) pickupLocationWrap.hidden = digital || !pickup;
  for (const name of ["digitalPlatform", "digitalService", "usageDuration"]) {
    const field = form.querySelector(`[name="${name}"]`);
    if (field) field.required = digital;
  }
  const pickupLocation = form.querySelector('[name="pickupLocation"]');
  if (pickupLocation) pickupLocation.required = !digital && pickup;
  const productType = form.querySelector('[name="productType"]:checked')?.value || "physical";
  form.dataset.productType = productType;
}
function updateCreateStep(step) {
  const form = document.querySelector("#create-form");
  if (!form) return;
  createGroupStep = step;
  form.querySelectorAll("[data-create-step-panel]").forEach((panel) => {
    panel.hidden = Number(panel.dataset.createStepPanel) !== step;
  });
  form.querySelectorAll(".create-stepper [data-step]").forEach((button) => {
    const active = Number(button.dataset.step) === step;
    button.classList.toggle("active", active);
    button.setAttribute("aria-current", active ? "step" : "false");
  });
  form.querySelector("#create-error").hidden = true;
  if (step === 3) updatePreview();
  form.querySelector(`[data-create-step-panel="${step}"] h2`)?.focus({ preventScroll: true });
  window.scrollTo({ top: document.querySelector(".create-group-layout")?.offsetTop || 0, behavior: "smooth" });
}
function validateCreatePanel(step) {
  const form = document.querySelector("#create-form");
  const panel = form?.querySelector(`[data-create-step-panel="${step}"]`);
  if (!form || !panel) return true;
  if (step === 1 && !groupImages.length) {
    alertWarning(t("เพิ่มรูปสินค้าอย่างน้อย 1 รูป"));
    form.querySelector("#group-images")?.focus();
    return false;
  }
      const invalid = [...panel.querySelectorAll("[required]")].find((field) => !field.checkValidity());
  if (invalid) {
    invalid.reportValidity();
    invalid.focus();
    return false;
  }
  if (step === 1 && !selectedCreateCategories.length) {
    alertWarning(t("เลือกอย่างน้อย 1 หมวดหมู่"));
    return false;
  }
  if (step === 2) {
    const data = new FormData(form);
    if (data.get("listingKind") === "sale") {
      try {
        parseBaht(data.get("salePrice"));
        parseBaht(data.get("saleDelivery") || "0");
      } catch (error) {
        alertError(errorMessage(error));
        return false;
      }
      return true;
    }
    const closesAt = String(data.get("closesAt") || "");
    const today = new Date();
    const todayLocal = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    if (data.get("billing") !== "monthly" && closesAt < todayLocal) {
      const deadline = form.querySelector('[name="closesAt"]');
      deadline.setCustomValidity(t("วันปิดรับสมาชิกต้องไม่ย้อนหลัง"));
      deadline.reportValidity();
      deadline.focus();
      deadline.setCustomValidity("");
      return false;
    }
    if (Number(data.get("minimumMembers")) > Number(data.get("capacity"))) {
      const min = form.querySelector('[name="minimumMembers"]');
      min.setCustomValidity(t("สมาชิกขั้นต่ำต้องไม่มากกว่าสมาชิกสูงสุด"));
      min.reportValidity();
      min.focus();
      min.setCustomValidity("");
      return false;
    }
    try {
      parseBaht(data.get("product"));
      parseBaht(data.get("shippingTotal") || "0");
    } catch (error) {
      alertError(errorMessage(error));
      return false;
    }
  }
  return true;
}
/** Create-form preview for a sale: price per item, what a buyer pays and what the seller keeps. */
function updateSalePreview(f, d, box) {
  const price = parseBaht(d.get("salePrice") || "0"),
    delivery = parseBaht(d.get("saleDelivery") || "0"),
    stock = Number(d.get("stock") || 0);
  if (!price) {
    box.innerHTML = `<small>${t("ราคาขายต่อชิ้น")}</small><strong>—</strong><p>${t("กรอกราคาขายและจำนวนที่มีขายเพื่อดูยอด")}</p>`;
    return;
  }
  const one = price + delivery;
  const all = Number.isInteger(stock) && stock > 0 ? ownerPayout([price * stock]) : null; // sold out to one buyer, delivery aside
  box.innerHTML = `<small>${t("ผู้ซื้อ 1 ชิ้นจ่าย")}</small><strong>${money(one)}</strong><p>${t("ราคา {price} + ค่าส่ง {delivery} (ค่าส่งคิดครั้งเดียวต่อผู้ซื้อ)", { price: money(price), delivery: money(delivery) })}</p>${all ? `<p>${t("ถ้าขายหมด {count} ชิ้น คุณได้ประมาณ {net} หลังหักค่าคอม 2% ({fee})", { count: stock, net: money(all.net), fee: money(all.commission) })}</p>` : ""}`;
  const put = (selector, value) => { const el = document.querySelector(selector); if (el) el.textContent = value; };
  put("#summary-product-title", d.get("productTitle") || t("ชื่อสินค้า"));
  put("#summary-product-category", selectedCreateCategories.map((x) => t(x)).join(" · ") || t("หมวดหมู่สินค้า"));
  put("#summary-product-price", `${money(price)} / ${t("ชิ้น")}`);
  put("#summary-shipping", `${money(delivery)} / ${t("คน")}`);
  put("#summary-fee", all ? money(all.commission) : "—");
  put("#summary-per-person", `${money(price)} / ${t("ชิ้น")}`);
  put("#summary-members", stock ? t("มีขาย {count} ชิ้น", { count: stock }) : "—");
  put("#summary-deadline", t("ขายจนกว่าจะหมด"));
  const review = f.querySelector("#create-review-summary");
  if (review) review.innerHTML = `<strong>${escape(d.get("productTitle") || t("ชื่อสินค้า"))}</strong><p>${escape(d.get("name") || "—")} · ${t("ขายของ (ไม่หาร)")}</p><b>${money(price)} / ${t("ชิ้น")}</b>`;
}
function updatePreview() {
  const f = document.querySelector("#create-form"),
    box = document.querySelector("#create-preview");
  if (!f || !box) return;
  try {
    const d = new FormData(f);
    // Until the owner enters a price and a seat count there is nothing to work out yet.
    if (d.get("listingKind") === "sale") return updateSalePreview(f, d, box);
    // Pickup members pay the host in person, so nothing is deducted.
    const inPerson = supabaseConfigured && f.dataset.productType !== "digital" && d.get("billing") !== "monthly" && d.get("deliveryMethod") === "pickup";
    const feeNote = f.querySelector("[data-split-fee-note]");
    if (feeNote) feeNote.textContent = inPerson ? t("สมาชิกจ่ายคุณเองตอนรับของ ไม่หักค่าคอม") : t("ผู้ร่วมหารจ่ายเฉพาะราคาที่นั่ง แพลตฟอร์มหักค่าคอม 2% จากเงินที่สมาชิกโอน ก่อนโอนต่อให้คุณ");
    if (!String(d.get("product") || "").trim() || !String(d.get("capacity") || "").trim()) {
      box.innerHTML = `<small>${t("ราคาต่อที่นั่ง")}</small><strong>—</strong><p>${t("กรอกราคาสินค้าและจำนวนสมาชิกเพื่อดูราคาต่อคน")}</p>`;
      for (const id of ["#summary-product-price", "#summary-fee", "#summary-per-person"]) {
        const el = document.querySelector(id);
        if (el) el.textContent = "—";
      }
      const title = document.querySelector("#summary-product-title");
      if (title) title.textContent = d.get("productTitle") || t("ชื่อสินค้า");
      return;
    }
    const count = assertCapacity(Number(d.get("capacity"))),
      costs = costBreakdown(formCosts(d), count),
      moneyOrZero = (value) => money(Number.isFinite(value) ? value : 0);
    const seat = seatPrice(formCosts(d), count, count - 1);
    box.innerHTML = `<small>${d.get("billing") === "monthly" ? t("ราคาต่อที่นั่งต่อเดือน") : t("ราคาต่อที่นั่ง")}</small><strong>${moneyOrZero(seat)} ${t("/ คน")}</strong><p>${inPerson ? t("สมาชิกจ่ายคุณเองตอนรับของ ไม่หักค่าคอม") : f.dataset.productType === "digital" ? t("ค่าคอม 2% หักจากเงินที่คุณได้รับ ไม่บวกเพิ่มให้สมาชิก") : t("รวมค่าส่งแล้ว ค่าคอม 2% หักจากเงินที่คุณได้รับ ไม่บวกเพิ่มให้สมาชิก")}</p>`;
    const put = (selector, value) => { const el = document.querySelector(selector); if (el) el.textContent = value; };
    put("#summary-product-title", d.get("productTitle") || t("ชื่อสินค้า"));
    put("#summary-product-category", selectedCreateCategories.map((x) => t(x)).join(" · ") || t("หมวดหมู่สินค้า"));
    put("#summary-product-price", moneyOrZero(costs.product));
    put("#summary-shipping", moneyOrZero(parseBaht(d.get("shippingTotal") || "0")));
    // What the platform keeps when every other seat is filled and paid: 2% of each member payment.
    const commission = ownerPayout(Array.from({ length: count - 1 }, (_, i) => seatPrice(formCosts(d), count, i + 1))).commission;
    put("#summary-fee", moneyOrZero(inPerson ? 0 : commission));
    put("#summary-per-person", `${moneyOrZero(seat)} / ${t("คน")}`);
    put("#summary-members", `${d.get("minimumMembers") || "2"}–${count} ${t("คน")}`);
    put("#summary-deadline", d.get("billing") === "monthly" ? (d.get("payDay") ? t("จ่ายทุกวันที่ {day}", { day: d.get("payDay") }) : "—") : d.get("closesAt") || "—");
    const deliveryLabels = { ship_to_owner: "จัดส่งรวม", ship_separately: "จัดส่งแยก", pickup: "นัดรับ" };
    put("#summary-delivery", f.dataset.productType === "digital" ? t("หัวกลุ่มให้สิทธิ์ใช้งาน") : t(deliveryLabels[d.get("deliveryMethod")] || "จัดส่งรวม"));
    put("#summary-visibility", t(({ public: "สาธารณะ", link: "เฉพาะผู้มีลิงก์", private: "ส่วนตัว" })[d.get("visibilityMode")] || "สาธารณะ"));
    const image = document.querySelector("#create-summary-image");
    if (image) image.innerHTML = groupImages[0] ? `<img src="${groupImages[0]}" alt=""/>` : icon("package", 32);
    const review = f.querySelector("#create-review-summary");
    if (review) review.innerHTML = `<strong>${escape(d.get("productTitle") || t("ชื่อสินค้า"))}</strong><p>${escape(d.get("name") || "—")} · ${escape(f.dataset.productType === "digital" ? t("หัวกลุ่มให้สิทธิ์ใช้งาน") : t(deliveryLabels[d.get("deliveryMethod")] || "จัดส่งรวม"))}</p><b>${moneyOrZero(seat)} / ${t("คน")}</b>`;
  } catch (e) {
    box.innerHTML = `<small>${escape(errorMessage(e))}</small>`;
  }
}

const storageError = (error) =>
  error?.name === "QuotaExceededError"
    ? t("พื้นที่ในเครื่องไม่พอ ข้อมูลเดิมยังอยู่ กรุณาลดจำนวนรูปแล้วลองใหม่")
    : errorMessage(error);
function renderListingImages() {
  const holder = document.querySelector("#listing-image-draft");
  if (!holder) return;
  holder.innerHTML = listingImages
    .map(
      (src, index) =>
        `<div class="listing-image-thumb ${index === 0 ? "is-cover" : ""}"><button type="button" data-action="listing-cover" data-index="${index}" aria-label="${index === 0 ? t("ภาพหน้าปก") : t("เลือกเป็นภาพหน้าปก")}"><img src="${src}" alt=""/><span>${index === 0 ? t("หน้าปก") : t("ตั้งเป็นหน้าปก")}</span></button><button class="listing-image-delete" type="button" data-action="listing-image-remove" data-index="${index}" aria-label="${t("ลบรูปที่ {number}", { number: index + 1 })}">×</button></div>`,
    )
    .join("");
}
function initializeListingEditor() {
  const form = document.querySelector("#product-form");
  if (!form) return;
  const deliveryOptions = form.querySelector(".listing-radio-group");
  if (!form.querySelector('[name="deliveryFee"]'))
    deliveryOptions?.insertAdjacentHTML(
      "afterend",
      `<div class="listing-shipping-fee" id="listing-shipping-fee" hidden><label>${t("ค่าส่งสินค้า (บาท)")}<input name="deliveryFee" type="number" inputmode="decimal" min="0" step="0.01" value="0.00"/><small class="listing-input-hint">${t("คิดค่าส่งหนึ่งครั้งต่อคำสั่งซื้อ")}</small></label></div>`,
    );
  const match = location.pathname.match(/^\/seller\/products\/([^/]+)\/edit$/);
  if (!match) {
    updateListingDeliveryUI(form);
    return;
  }
  if (form.dataset.initialized) return;
  const product = listing(decodeURIComponent(match[1]));
  if (!product || product.sellerId !== state.user?.id) return;
  form.dataset.initialized = "true";
  form.dataset.existingImages = JSON.stringify(product.images || []);
  listingImages = [...(product.images || [])];
  for (const [name, value] of Object.entries({
    title: product.title,
    category: product.category,
    description: product.description,
    price: bahtInput(product.price),
    deliveryFee: bahtInput(product.deliveryFee || 0),
    condition: product.condition,
    quantity: product.quantity || 1,
    area: product.area || "",
    contact: product.contact || "",
    latitude: product.marketCoordinates?.lat ?? "",
    longitude: product.marketCoordinates?.lng ?? "",
    marketAddress: product.marketAddress || "",
  })) {
    const input = form.elements.namedItem(name);
    if (input && input.type !== "radio") input.value = value;
  }
  const delivery = [...form.querySelectorAll('[name="delivery"]')].find(
    (input) => input.value === product.delivery,
  );
  if (delivery) delivery.checked = true;
  renderListingImages();
  updateListingDeliveryUI(form);
  updateListingPreview();
}
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (leafletLoaderPromise) return leafletLoaderPromise;
  leafletLoaderPromise = new Promise((resolve, reject) => {
    if (!document.querySelector("#leaflet-css")) {
      const css = document.createElement("link");
      css.id = "leaflet-css";
      css.rel = "stylesheet";
      css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.append(css);
    }
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.onload = () =>
      window.L ? resolve(window.L) : reject(new Error("leafletLoadFailed"));
    script.onerror = () => reject(new Error("leafletLoadFailed"));
    document.head.append(script);
  });
  return leafletLoaderPromise;
}
async function initializeListingMap() {
  const canvas = document.querySelector("#listing-map-canvas");
  if (!canvas) return;
  const status = document.querySelector("#listing-map-status");
  try {
    const L = await loadLeaflet();
    if (!canvas.isConnected) return;
    if (listingMap && listingMap.getContainer() === canvas) {
      listingMap.invalidateSize();
      return;
    }
    if (listingMap) listingMap.remove();
    listingMap = L.map(canvas, { scrollWheelZoom: false }).setView(
      [15.87, 100.99],
      6,
    );
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
    }).addTo(listingMap);
    const form = document.querySelector("#product-form");
    const lat = Number(form.querySelector('[name="latitude"]').value),
      lng = Number(form.querySelector('[name="longitude"]').value);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      form.querySelector('[name="latitude"]').value
    ) {
      const point = [lat, lng];
      listingMap.setView(point, 16);
      setListingMapPoint({ lat, lng }, false);
    }
    listingMap.on("click", (event) => setListingMapPoint(event.latlng, true));
    status.textContent = t(
      "พิมพ์ชื่อตลาดแล้วกดค้นหา หรือแตะแผนที่เพื่อปักหมุด",
    );
    listingMapReady = true;
  } catch (error) {
    console.warn("Unable to load OpenStreetMap", error);
    if (status?.isConnected)
      status.textContent = t("โหลดแผนที่ไม่สำเร็จ ลองโหลดหน้าอีกครั้ง");
  }
}
async function initializeSecondhandDetailMap() {
  const canvas = document.querySelector("#secondhand-detail-map");
  if (!canvas) {
    secondhandDetailMap?.remove();
    secondhandDetailMap = null;
    return;
  }
  try {
    const L = await loadLeaflet();
    if (!canvas.isConnected) return;
    secondhandDetailMap?.remove();
    const lat = Number(canvas.dataset.lat),
      lng = Number(canvas.dataset.lng);
    secondhandDetailMap = L.map(canvas, {
      zoomControl: true,
      dragging: false,
      touchZoom: false,
      doubleClickZoom: false,
      scrollWheelZoom: false,
      boxZoom: false,
      keyboard: false,
      tap: false,
    }).setView([lat, lng], 18);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      minZoom: 5,
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
    }).addTo(secondhandDetailMap);
    L.marker([lat, lng], {
      interactive: false,
      keyboard: false,
      draggable: false,
    }).addTo(secondhandDetailMap);
  } catch (error) {
    console.warn("Unable to load secondhand listing map", error);
    if (canvas.isConnected)
      canvas.innerHTML = `<p class="secondhand-location-map-missing">${t("โหลดแผนที่ไม่สำเร็จ ลองโหลดหน้าอีกครั้ง")}</p>`;
  }
}
function setListingMapPoint(point, reverseGeocode = false) {
  const form = document.querySelector("#product-form");
  if (!form || !listingMap || !window.L) return;
  const position = { lat: Number(point.lat), lng: Number(point.lng) };
  if (!listingMapMarker) {
    listingMapMarker = window.L.marker([position.lat, position.lng], {
      draggable: true,
      title: t("ตำแหน่งตลาดหรือสถานที่ขาย"),
    }).addTo(listingMap);
    listingMapMarker.on("dragend", (event) =>
      setListingMapPoint(event.target.getLatLng(), true),
    );
  } else listingMapMarker.setLatLng([position.lat, position.lng]);
  listingMap.panTo([position.lat, position.lng]);
  form.querySelector('[name="latitude"]').value = position.lat.toFixed(6);
  form.querySelector('[name="longitude"]').value = position.lng.toFixed(6);
  if (reverseGeocode) form.querySelector('[name="marketAddress"]').value = "";
  const areaInput = form.querySelector('[name="area"]');
  areaInput.dataset.pinnedQuery = areaInput.value.trim();
  form.querySelector("#listing-map-status").textContent =
    `${t("ปักหมุดแล้ว")} ${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`;
  updateListingPreview();
  if (reverseGeocode) {
    const requestId = ++listingMapRequestId;
    requestOsmGeocoder(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${position.lat}&lon=${position.lng}&accept-language=th`,
    )
      .then((data) => {
        if (
          requestId !== listingMapRequestId ||
          !form.isConnected ||
          !data?.display_name
        )
          return;
        form.querySelector('[name="marketAddress"]').value = data.display_name;
        form.querySelector("#listing-map-status").textContent =
          `${t("ปักหมุดแล้ว")}: ${data.display_name}`;
      })
      .catch(() => {});
  }
}
async function requestOsmGeocoder(url) {
  const delay = Math.max(0, 1100 - (Date.now() - lastOsmRequestAt));
  if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
  lastOsmRequestAt = Date.now();
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("osmGeocoderRequestFailed");
  return response.json();
}
async function searchListingMapLocation() {
  const form = document.querySelector("#product-form"),
    status = document.querySelector("#listing-map-status"),
    query = form?.querySelector('[name="area"]')?.value.trim();
  if (!query) {
    status.textContent = t("พิมพ์ชื่อตลาดหรือสถานที่ก่อนค้นหา");
    form?.querySelector('[name="area"]')?.focus();
    return;
  }
  const coordinateMatch = query.match(
    /^\s*\(?\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)?\s*$/,
  );
  if (coordinateMatch) {
    const lat = Number(coordinateMatch[1]),
      lng = Number(coordinateMatch[2]);
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      status.textContent = t("พิกัดไม่ถูกต้อง กรุณาใส่ละติจูดก่อนลองจิจูด");
      return;
    }
    const requestId = ++listingMapRequestId;
    status.textContent = t("กำลังปักหมุดจากพิกัด…");
    await initializeListingMap();
    if (requestId !== listingMapRequestId || !listingMap) return;
    form.querySelector('[name="area"]').dataset.pinnedQuery = query;
    form.querySelector('[name="marketAddress"]').value = "";
    listingMap.setView([lat, lng], 17);
    setListingMapPoint({ lat, lng }, true);
    status.textContent = `${t("ปักหมุดแล้ว")} ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    return;
  }
  const requestId = ++listingMapRequestId;
  status.textContent = t("กำลังค้นหาตำแหน่ง…");
  try {
    await initializeListingMap();
    const alias = SAMUT_PRAKAN_MARKET_ALIASES.find((entry) =>
      entry.match.test(query),
    );
    const queryVariants = [...(alias?.queries || []), query];
    let result = null;
    for (const variant of [...new Set(queryVariants)]) {
      const results = await requestOsmGeocoder(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&countrycodes=th&accept-language=th&q=${encodeURIComponent(variant)}`,
      );
      if (requestId !== listingMapRequestId) return;
      result = (results || [])[0] || null;
      if (result) break;
    }
    if (!result) {
      status.textContent = t("ไม่พบสถานที่นี้ ลองพิมพ์ชื่ออื่นหรือปักหมุดเอง");
      return;
    }
    const position = { lat: Number(result.lat), lng: Number(result.lon) };
    form.querySelector('[name="marketAddress"]').value = result.display_name;
    form.querySelector('[name="area"]').dataset.pinnedQuery = query;
    listingMap.setView([position.lat, position.lng], 16);
    setListingMapPoint(position, false);
    status.textContent = `${t("ปักหมุดแล้ว")}: ${result.display_name}`;
  } catch (error) {
    if (requestId === listingMapRequestId)
      status.textContent = t("ค้นหาสถานที่ไม่สำเร็จ ลองอีกครั้ง");
  }
}
function updateListingDeliveryUI(form) {
  if (!form) return;
  const delivery =
      form.querySelector('[name="delivery"]:checked')?.value || "นัดรับ",
    wrap = form.querySelector("#listing-area-wrap"),
    area = form.querySelector('[name="area"]');
  const pickup = delivery !== "จัดส่ง";
  const shippingFee = delivery !== "นัดรับ";
  wrap.hidden = !pickup;
  area.required = pickup;
  const feeWrap = form.querySelector("#listing-shipping-fee");
  const feeInput = form.querySelector('[name="deliveryFee"]');
  if (feeWrap) feeWrap.hidden = !shippingFee;
  if (feeInput) feeInput.required = shippingFee;
  updateListingPreview();
}
function updateListingPreview() {
  const form = document.querySelector("#product-form"),
    box = document.querySelector("#listing-preview-content");
  if (!form || !box) return;
  const d = new FormData(form),
    title = String(d.get("title") || "").trim(),
    price = String(d.get("price") || "").trim(),
    condition = d.get("condition"),
    category = d.get("category"),
    delivery = d.get("delivery"),
    description = String(d.get("description") || "").trim(),
    area = String(d.get("area") || "").trim();
  const lat = form.querySelector('[name="latitude"]')?.value,
    lng = form.querySelector('[name="longitude"]')?.value;
  box.innerHTML = `${listingImages[0] ? `<div class="listing-preview-image"><img src="${listingImages[0]}" alt=""/></div>` : `<div class="listing-preview-image empty">${icon("package", 32)}<span>${t("รูปสินค้าจะแสดงที่นี่")}</span></div>`}<div class="listing-preview-copy"><span class="listing-preview-category">${escape(category ? t(category) : t("หมวดหมู่สินค้า"))}</span><h3>${escape(title || t("ชื่อสินค้าของคุณ"))}</h3><strong>฿${escape(price || "0.00")}</strong><div class="listing-preview-meta"><span>${escape(condition ? t(condition) : t("เลือกสภาพสินค้า"))}</span><span>${escape(delivery ? t(delivery) : t("นัดรับ"))}</span></div>${delivery !== "จัดส่ง" && area ? `<small class="listing-preview-area">${icon("map-pin", 14)} ${escape(area)}${lat && lng ? ` · ${t("ปักหมุดแล้ว")}` : ""}</small>` : ""}<p>${escape(description || t("รายละเอียดสินค้าจะปรากฏในส่วนนี้"))}</p></div>`;
}
function updateAvatarPreview() {
  const el = document.querySelector("#profile-avatar-preview");
  if (el) {
    const src = profileAvatarSrc(profileAvatar);
    el.innerHTML = src
      ? `<img src="${escape(src)}" alt=""/>`
      : escape(state.user.name.slice(0, 1));
  }
}
/** The file input whose picker was opened last. */
let pickedFileInput = null;
// A render while the picker is open replaces the input, and its change event then never reaches the
// document. Hand the chosen files to the input that took its place.
document.addEventListener("click", (e) => {
  const input = e.target;
  if (!input.matches?.('input[type="file"]')) return;
  const all = () => [...document.querySelectorAll('input[type="file"]')],
    index = all().indexOf(input),
    path = location.pathname;
  pickedFileInput = input;
  input.onchange = () => {
    if (input.isConnected || !input.files.length || location.pathname !== path) return;
    const next = input.id ? document.getElementById(input.id) : all()[index];
    if (!next) return;
    next.files = input.files;
    next.dispatchEvent(new Event("change", { bubbles: true }));
  };
});
/** True while a file is being picked or a field holds something typed but not saved. */
function hasUnsavedInput() {
  if (pickedFileInput?.isConnected) return true;
  return [...document.querySelectorAll("#app input, #app textarea, #app select")].some((el) =>
    el.type === "checkbox" || el.type === "radio"
      ? el.checked !== el.defaultChecked
      : el.type !== "file" && "defaultValue" in el && el.value !== el.defaultValue,
  );
}
document.addEventListener("change", async (e) => {
  const input = e.target,
    isGroup = input.id === "group-images",
    isAvatar = input.id === "profile-avatar",
    isListing = input.id === "listing-images";
  if (input.matches?.("[data-problem-photo]")) {
    const file = input.files?.[0], box = input.closest("label"), preview = box.querySelector("[data-problem-preview]");
    const ok = file && ["image/jpeg", "image/png", "image/webp"].includes(file.type) && file.size <= 8 * 1024 * 1024;
    if (file && !ok) {
      input.value = "";
      alertMessage(t("กรุณาเลือกไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน 8 MB"));
    }
    if (preview.src.startsWith("blob:")) URL.revokeObjectURL(preview.src);
    preview.src = ok ? URL.createObjectURL(file) : "data:,";
    preview.hidden = !ok;
    box.querySelector("[data-problem-label]").textContent = ok ? t("เปลี่ยนรูป") : t("แนบรูป (ถ้ามี)");
    return;
  }
  if (input.matches?.("[data-parcel-photo]")) {
    const file = input.files?.[0], form = input.closest("[data-parcel-form]");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
      alertMessage(t("กรุณาเลือกไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน 8 MB"));
      return;
    }
    keepParcelDraft(form);
    if (parcelDraft.url) URL.revokeObjectURL(parcelDraft.url);
    Object.assign(parcelDraft, { file, url: URL.createObjectURL(file) });
    const preview = form.querySelector("[data-parcel-preview]");
    preview.src = parcelDraft.url;
    preview.hidden = false;
    form.querySelector("[data-parcel-label]").textContent = t("เปลี่ยนรูปกล่องพัสดุ");
    return;
  }
  if (input.matches?.("[data-payment-slip-input][data-slip-key]")) {
    const file = input.files?.[0], step = input.closest(".slip-step"), status = step.querySelector("[data-payment-slip-status]");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
      status.textContent = t("กรุณาเลือกไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน 8 MB");
      return;
    }
    if (slipDraft) URL.revokeObjectURL(slipDraft.url);
    slipDraft = { key: input.dataset.slipKey, file, url: URL.createObjectURL(file) };
    const preview = step.querySelector("[data-slip-preview]");
    preview.src = slipDraft.url;
    preview.hidden = false;
    step.querySelector("[data-slip-label]").textContent = t("เปลี่ยนสลิป");
    status.textContent = "";
    step.querySelector("[data-slip-submit]").disabled = false;
    return;
  }
  if (input.matches?.("[data-payment-slip-input]")) {
    const panel = input.closest(".cycle-pay, .group-payment-panel, .checkout-pay-panel"),
      submit = panel?.querySelector("[data-slip-submit]"),
      status = panel?.querySelector("[data-payment-slip-status]"),
      file = input.files?.[0],
      validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (file && (!validTypes.includes(file.type) || file.size > 8 * 1024 * 1024)) {
      input.value = "";
      if (status) status.textContent = t("กรุณาเลือกไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน 8 MB");
    } else if (status) {
      status.textContent = file ? file.name : t("ยังไม่ได้เลือกสลิป (ไม่เกิน 8 MB)");
    }
    if (submit) submit.disabled = !file;
    return;
  }
  if (input.matches?.("[data-payout-qr-input]")) {
    const file = input.files?.[0];
    if (!file) return;
    const valid = PAYOUT_QR_TYPES.includes(file.type) && file.size <= PAYOUT_QR_MAX_BYTES;
    if (valid) {
      clearPayoutQrDraft();
      payoutQrDraft = { userId: state.user.id, file, url: URL.createObjectURL(file) };
    }
    input.closest("[data-payout-qr-field]").outerHTML = payoutQrField(
      myPayoutAccount() || {},
      valid ? "" : t("กรุณาเลือกไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน 5 MB"),
    );
    document.querySelector("[data-payout-qr-input]")?.focus({ preventScroll: true });
    return;
  }
  if (input.name === "method" && input.closest("#payout-account-form")) {
    input.closest("#payout-account-form").dataset.method = input.value;
    return;
  }
  if (input.closest("#create-form")) {
    updateCreateFormUI();
    updatePreview();
  }
  const checkoutForm = input.closest("#secondhand-checkout-form");
  if (checkoutForm) {
    updateSecondhandCheckoutSummary(checkoutForm);
    void refreshSecondhandCheckoutQr(checkoutForm);
  }
  if (!isGroup && !isAvatar && !isListing) {
    if (input.name === "delivery" && input.closest("#product-form"))
      updateListingDeliveryUI(input.closest("form"));
    return;
  }
  const files = [...input.files];
  if (!files.length) return;
  let status = document.querySelector(
    isGroup
      ? "#image-upload-status"
      : isListing
        ? "#listing-image-status"
        : "#avatar-status",
  );
  const form = input.closest("form"),
    submit = form.querySelector('[type="submit"]');
  try {
    if (isGroup && groupImages.length + files.length > MAX_GROUP_IMAGES)
      throw Error(t("เพิ่มรูปได้สูงสุด 4 รูป"));
    if (isListing && listingImages.length + files.length > 6)
      throw Error(t("เพิ่มรูปได้สูงสุด 6 รูป"));
    if (isGroup || isListing) imagesLoading = true;
    else avatarLoading = true;
    input.disabled = true;
    submit.disabled = true;
    status.textContent = t("กำลังเตรียมรูป กรุณารอสักครู่");
    const images = [],
      draft = isGroup ? groupImages : isListing ? listingImages : null;
    for (const file of files) images.push(await readLocalImage(file));
    // Leaving the page starts a new draft; a plain re-render keeps it, so the images still belong here.
    if (draft ? draft !== (isGroup ? groupImages : listingImages) : !input.isConnected) return;
    if (!input.isConnected) status = document.querySelector(isGroup ? "#image-upload-status" : "#listing-image-status") || status;
    if (isGroup) {
      groupImages.push(...images);
      const holder = document.querySelector("#image-draft");
      if (holder) {
        holder.innerHTML = gallery(groupImages, true);
        updatePreview();
      }
    } else if (isListing) {
      listingImages.push(...images);
      renderListingImages();
      updateListingPreview();
    } else {
      profileAvatar = images[0];
      updateAvatarPreview();
    }
    status.textContent = isListing
      ? t("เพิ่มรูปแล้ว รูปแรกจะแสดงเป็นภาพหน้าปก")
      : isAvatar
        ? t("รูปพร้อมแล้ว จะบันทึกพร้อมโปรไฟล์")
        : t("รูปพร้อมแล้ว จะบันทึกพร้อมกลุ่ม");
  } catch (err) {
    status.textContent = storageError(err);
  } finally {
    if (isGroup || isListing) imagesLoading = false;
    else avatarLoading = false;
    input.value = "";
    input.disabled = false;
    submit.disabled = false;
  }
});
document.addEventListener("dragover", (e) => {
  const target = e.target.closest(".image-upload");
  if (target) {
    e.preventDefault();
    target.classList.add("is-dragging");
  }
});
document.addEventListener("dragleave", (e) => {
  const target = e.target.closest(".image-upload");
  if (target && !target.contains(e.relatedTarget))
    target.classList.remove("is-dragging");
});
document.addEventListener("drop", (e) => {
  const target = e.target.closest(".image-upload");
  if (!target) return;
  e.preventDefault();
  target.classList.remove("is-dragging");
  const input = target.querySelector('input[type="file"]');
  if (!input || !e.dataTransfer?.files?.length) return;
  input.files = e.dataTransfer.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
});
document.addEventListener("change", (e) => {
  if (e.target.id === "shipment-carrier-select") {
    const form = e.target.form;
    const tracking = form
      ?.querySelector('[name="trackingNumber"]')
      ?.value.trim();
    const urlInput = form?.querySelector('[name="url"]');
    if (urlInput && tracking) {
      if (e.target.value === "Flash Express")
        urlInput.value = `https://www.flashexpress.co.th/tracking/?se=${encodeURIComponent(tracking)}`;
      else if (e.target.value === "Kerry Express")
        urlInput.value = `https://th.kerryexpress.com/th/track/?track=${encodeURIComponent(tracking)}`;
      else if (e.target.value === "ไปรษณีย์ไทย EMS")
        urlInput.value = `https://track.thailandpost.co.th/?trackNumber=${encodeURIComponent(tracking)}`;
      else if (e.target.value === "J&T Express")
        urlInput.value = `https://www.jtexpress.co.th/index/query/gzquery.html?bills=${encodeURIComponent(tracking)}`;
    }
    return;
  }
  if (e.target.name === "otherCategory") {
    const form = e.target.form;
    if (
      form?.querySelector('[name="category"]')?.value === "อื่น ๆ (ระบุชื่อเอง)"
    )
      updatePreview();
    return;
  }
  if (e.target.id !== "locale-select") return;
  if (imagesLoading || avatarLoading) {
    e.target.value = locale;
    alertWarning(t("กำลังเตรียมรูป กรุณารอสักครู่"));
    return;
  }
  // Rerender labels without discarding drafts, password visibility, or the current auth step.
  const controls = [...document.querySelectorAll("input,textarea,select")];
  const focus = controls.indexOf(document.activeElement),
    scrollY = window.scrollY;
  const drafts = controls.map((el) => ({
    value: el.value,
    checked: el.checked,
    type: el.type,
    start: el.selectionStart,
    end: el.selectionEnd,
  }));
  const openDialogs = [...document.querySelectorAll("dialog[open]")].map(
    (el) => el.id,
  );
  const authStep = document.querySelector(".mockup-screen.active")
    ? mockupCurrentStep
    : null;
  locale = e.target.value === "en" ? "en" : "th";
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    /* Language still works for this session. */
  }
  render();
  const nextControls = [...document.querySelectorAll("input,textarea,select")];
  nextControls.forEach((el, i) => {
    const draft = drafts[i];
    if (!draft) return;
    if (el instanceof HTMLInputElement) el.type = draft.type;
    if (draft.type !== "file") el.value = draft.value;
    el.checked = draft.checked;
    if (draft.start !== null && draft.start !== undefined)
      el.setSelectionRange(draft.start, draft.end);
  });
  if (authStep) setMockupStep(authStep);
  openDialogs.forEach((id) => {
    const dialog = document.getElementById(id);
    if (dialog && !dialog.open) dialog.showModal();
  });
  if (openDialogs.includes("profile-dialog")) updateAvatarPreview();
  updatePreview();
  nextControls[focus]?.focus({ preventScroll: true });
  window.scrollTo(0, scrollY);
});
document.addEventListener("click", async (e) => {
  if (requestMarketplace.onClick(e)) return;
  const unitStep = e.target.closest("[data-unit-step]");
  if (unitStep) {
    const card = unitStep.closest("[data-unit-join]");
    const g = card && group(card.dataset.id);
    if (!g) return;
    const open = openUnits(g);
    const output = card.querySelector("[data-unit-count]");
    const next = Math.max(1, Math.min(open, (Number(output.textContent) || 1) + Number(unitStep.dataset.unitStep)));
    output.textContent = String(next);
    card.querySelector("[data-unit-price]").textContent = money(unitJoinPrice(g, next));
    card.querySelector('[data-unit-step="-1"]').disabled = next <= 1;
    card.querySelector('[data-unit-step="1"]').disabled = next >= open;
    const join = document.querySelector(`[data-action="join"][data-id="${CSS.escape(card.dataset.id)}"]`);
    if (join) join.dataset.units = String(next);
    return;
  }
  const overlay = e.target.closest("#auth-modal-overlay");
  if (overlay && e.target === overlay) {
    const r = overlay.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    ) {
      closeAuthModal();
      return;
    }
  }
  const link = e.target.closest("a[data-link]");
  if (link) {
    e.preventDefault();
    const href = link.getAttribute("href");
    if (link.classList.contains("demo-login-link"))
      sessionStorage.setItem(
        "harn-return",
        location.pathname + location.search,
      );
    if (link.closest(".mobile-menu")) {
      mobileMenuOpen = false;
      document.body.classList.remove("mobile-menu-open");
    }
    if (!state.user && isAuthRequired(href)) {
      sessionStorage.setItem("harn-return", href);
      openAuthModal(1);
      return;
    }
    go(href);
    return;
  }
  const pageButton = e.target.closest(".pagination-control[data-page]");
  if (pageButton && !pageButton.disabled) {
    const params = new URLSearchParams(location.search);
    params.set("page", pageButton.dataset.page);
    go(`/explore?${params.toString()}`);
    window.scrollTo(0, document.querySelector(".explore-page")?.offsetTop || 0);
    return;
  }
  if (
    (profileMenuOpen && !e.target.closest(".profile-menu-wrap")) ||
    (listingMenuOpen && !e.target.closest(".header-create-menu-wrap"))
  ) {
    profileMenuOpen = false;
    listingMenuOpen = false;
    render();
  }
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const action = btn.dataset.action,
    id = btn.dataset.id,
    actionSession = activeSupabaseSession;
  try {
    if (action === "create-step") {
      const targetStep = Number(btn.dataset.step);
      if (targetStep < createGroupStep || validateCreatePanel(createGroupStep))
        updateCreateStep(targetStep);
    } else if (action === "reload-page") {
      btn.classList.add("is-spinning");
      window.location.reload();
      return;
    } else if (action === "profile-menu-toggle") {
      profileMenuOpen = !profileMenuOpen;
      render();
      return;
    }
    if (action === "listing-menu-toggle") {
      listingMenuOpen = !listingMenuOpen;
      render();
      return;
    }
    if (action === "why-tab") {
      whyTab = btn.dataset.tab || "buyer";
      const section = btn.closest(".why-section");
      section?.querySelectorAll('[role="tab"]').forEach((tab) => tab.setAttribute("aria-selected", String(tab === btn)));
      section?.querySelectorAll(".why-panel").forEach((panel) => { panel.hidden = panel.id !== `why-panel-${whyTab}`; });
      return;
    }
    if (action === "home-group-filter") {
      selectedHomeGroupCategory = btn.dataset.category || "ทั้งหมด";
      render();
      return;
    }
    if (action === "scroll-filter") {
      const row = btn.closest(".filter-carousel")?.querySelector(".filter-row");
      row?.scrollBy({
        left:
          (btn.dataset.direction === "next" ? 1 : -1) *
          Math.max(180, row.clientWidth * 0.7),
        behavior: "smooth",
      });
    } else if (action === "copy-tracking") {
      const code = btn.dataset.tracking;
      if (code) {
        try {
          await navigator.clipboard.writeText(code);
          const span = btn.querySelector("span");
          if (span) {
            const orig = span.textContent;
            span.textContent = t("คัดลอกแล้ว!");
            btn.classList.add("copied");
            setTimeout(() => {
              span.textContent = orig;
              btn.classList.remove("copied");
            }, 2000);
          }
        } catch {
          alertMessage(`${t("เลขพัสดุ")}: ${code}`);
        }
      }
    } else if (action === "quick-search") {
      if (btn.dataset.category) {
        go("/explore?category=" + encodeURIComponent(btn.dataset.category));
      } else {
        go("/explore?q=" + encodeURIComponent(btn.dataset.query || ""));
      }
    } else if (action === "open-auth") {
      const step = Number(btn.dataset.step) || 1;
      if (
        !sessionStorage.getItem("harn-return") &&
        !isAuthRequired(location.pathname)
      ) {
        sessionStorage.setItem(
          "harn-return",
          location.pathname + location.search,
        );
      }
      openAuthModal(step);
    } else if (action === "close-auth") {
      closeAuthModal();
    } else if (action === "mockup-step") {
      setMockupStep(Number(btn.dataset.step), btn);
    } else if (action === "request-password-reset") {
      const emailEl = document.getElementById("mockup-login-email");
      const email = String(emailEl?.value || "").trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError(emailEl, t("กรุณากรอกอีเมลให้ถูกต้องก่อนขอรีเซ็ตรหัสผ่าน"));
        emailEl?.focus();
        return;
      }
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: location.origin,
      });
      if (error) throw error;
      alertMessage(t("หากอีเมลนี้มีบัญชีอยู่ ระบบส่งลิงก์ตั้งรหัสผ่านแล้ว กรุณาตรวจกล่องจดหมาย"));
    } else if (action === "mockup-autofill" && !supabaseConfigured) {
      fillMockupDemo();
    } else if (action === "mockup-social") {
      if (supabaseConfigured)
        throw new Error(t("โปรดเข้าสู่ระบบด้วย Google ผ่านปุ่ม Supabase Auth"));
      const user = demoAccount(
        state.profiles,
        "google.demo@example.com",
        "Google Demo",
      );
      finishAuth(user);
    } else if (action === "supabase-google") {
      if (!supabaseConfigured || !googleAuthAvailable)
        throw Object.assign(new Error(), { code: "googleProviderDisabled" });
      const redirectTo =
        location.origin +
        ((sessionStorage.getItem("harn-return") || "/").startsWith("/")
          ? sessionStorage.getItem("harn-return") || "/"
          : "/");
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, queryParams: { prompt: "select_account" } },
      });
      if (error) throw error;
    } else if (action === "close-dialog") {
      btn.closest("dialog")?.close();
    } else if (action === "edit-profile") {
      if (avatarLoading) return;
      profileAvatar = state.user.avatar || "";
      const dialog = document.querySelector("#profile-dialog");
      dialog.querySelector("form").reset();
      updateAvatarPreview();
      dialog.querySelector("[data-dialog-feedback]")?.remove();
      dialog.querySelector("#bio-counter").textContent =
        `${(state.user.bio || "").length} / 160`;
      dialog.querySelector("#avatar-status").textContent = "";
      dialog.showModal();
    } else if (action === "avatar-remove") {
      if (avatarLoading) return;
      profileAvatar = "";
      updateAvatarPreview();
    } else if (action === "gallery-select") {
      const galleryEl = btn.closest(".group-gallery"),
        index = Number(btn.dataset.index);
      if (btn.dataset.editable) {
        if (imagesLoading) return;
        const [cover] = groupImages.splice(index, 1);
        if (cover) groupImages.unshift(cover);
        document.querySelector("#image-draft").innerHTML = gallery(
          groupImages,
          true,
        );
      } else {
        galleryEl.querySelector(".gallery-main img").src =
          btn.querySelector("img").src;
        galleryEl.querySelector(".gallery-main img").alt = t(
          "ดูรูปที่ {number}",
          { number: index + 1 },
        );
        galleryEl.querySelector(".gallery-counter").textContent =
          `${index + 1} / ${galleryEl.querySelectorAll('[data-action="gallery-select"]').length}`;
        galleryEl
          .querySelectorAll('[data-action="gallery-select"]')
          .forEach((button) =>
            button.setAttribute("aria-pressed", String(button === btn)),
          );
      }
    } else if (
      action === "secondhand-photo" ||
      action === "secondhand-photo-step"
    ) {
      const galleryEl = btn.closest(".secondhand-gallery"),
        images = JSON.parse(galleryEl?.dataset.images || "[]");
      if (!galleryEl || !images.length) return;
      const current = Number(galleryEl.dataset.current || 0);
      const next =
        action === "secondhand-photo-step"
          ? (current + Number(btn.dataset.direction) + images.length) %
            images.length
          : Number(btn.dataset.index);
      galleryEl.dataset.current = String(next);
      const mainImage = galleryEl.querySelector("[data-secondhand-main]");
      mainImage.src = images[next];
      mainImage.alt = t("ดูรูปที่ {number}", { number: next + 1 });
      const countLabel = galleryEl.querySelector("[data-secondhand-count]");
      if (countLabel) countLabel.textContent = `${next + 1} / ${images.length}`;
      galleryEl
        .querySelectorAll(".secondhand-gallery-thumb")
        .forEach((thumb, index) => {
          const selected = index === next;
          thumb.classList.toggle("is-active", selected);
          thumb.setAttribute("aria-pressed", String(selected));
        });
    } else if (action === "secondhand-photo-fullscreen") {
      await btn
        .closest(".secondhand-gallery")
        ?.querySelector(".secondhand-listing-hero")
        ?.requestFullscreen?.();
    } else if (action === "secondhand-edit") {
      const product = listing(id);
      if (!product || product.sellerId !== state.user?.id)
        throw new Error(t("แก้ไขได้เฉพาะประกาศของคุณ"));
      go(`/seller/products/${encodeURIComponent(id)}/edit`);
    } else if (action === "secondhand-delete") {
      const product = listing(id);
      if (!product || product.sellerId !== state.user?.id)
        throw new Error(t("ลบได้เฉพาะประกาศของคุณ"));
      if (!confirm(t("ยืนยันลบประกาศ {title}?", { title: product.title })))
        return;
      if (supabaseConfigured)
        await deleteSupabaseSecondhandListing(id, product, state.user);
      state = {
        ...state,
        remoteListings: state.remoteListings.filter((item) => item.id !== id),
        customListings: state.customListings.filter((item) => item.id !== id),
      };
      save(state);
      go("/marketplace/secondhand");
      alertMessage(t("ลบประกาศแล้ว"));
    } else if (action === "secondhand-boost") {
      const product = listing(id);
      if (!product || product.sellerId !== state.user?.id)
        throw new Error(t("Boost ได้เฉพาะประกาศของคุณ"));
      const boostedUntil = new Date(
        Date.now() + 24 * 60 * 60 * 1000,
      ).toISOString();
      const savedListing = supabaseConfigured
        ? await boostSupabaseSecondhandListing(id, state.user, boostedUntil)
        : { ...product, boostedUntil };
      state = {
        ...state,
        remoteListings: state.remoteListings.map((item) =>
          item.id === id ? savedListing : item,
        ),
        customListings: state.customListings.map((item) =>
          item.id === id ? savedListing : item,
        ),
      };
      save(state);
      render();
      alertMessage(t("Boost ทดลองแล้ว แสดงเด่น 24 ชั่วโมง"));
    } else if (action === "secondhand-reserve") {
      const product = listing(btn.dataset.id);
      if (!product) throw new Error(t("ไม่พบประกาศนี้"));
      if (!requireAuth(`/products/${encodeURIComponent(product.id)}`)) return;
      if (product.sellerId === state.user.id)
        throw new Error(t("ไม่สามารถจองสินค้าของตัวเองได้"));
      const initialMessage = t(
        "สนใจจองสินค้า {title} รบกวนแจ้งรายละเอียดการรับสินค้าด้วย",
        { title: product.title },
      );
      if (supabaseConfigured) {
        const conversation = await startSecondhandConversation(
          product.id,
          state.user,
          product.sellerId,
        );
        const existingMessages = await loadSecondhandMessages(
          conversation.id,
          state.user.id,
        );
        if (!existingMessages.length)
          existingMessages.push(
            await sendSecondhandMessage(
              conversation.id,
              state.user,
              initialMessage,
            ),
          );
        secondhandChatMessages.set(
          secondhandChatCacheKey(conversation.id),
          existingMessages,
        );
        go(
          `/chat/${encodeURIComponent(product.sellerId)}?product=${encodeURIComponent(product.id)}&conversation=${encodeURIComponent(conversation.id)}`,
        );
      } else {
        const threadKey = `secondhand-${product.id}-${product.sellerId}`;
        state.conversations[threadKey] ??= [
          { from: "me", body: initialMessage, at: new Date().toISOString() },
        ];
        save();
        go(
          `/chat/${encodeURIComponent(product.sellerId)}?product=${encodeURIComponent(product.id)}&listingChat=1&thread=${encodeURIComponent(threadKey)}`,
        );
      }
    } else if (action === "secondhand-order") {
      const product = listing(btn.dataset.id);
      if (!product) throw new Error(t("ไม่พบประกาศนี้"));
      if (!requireAuth(`/products/${encodeURIComponent(product.id)}`)) return;
      if (product.sellerId === state.user.id)
        throw new Error(t("ไม่สามารถสั่งซื้อสินค้าของตัวเองได้"));
      go(`/checkout/secondhand/${encodeURIComponent(product.id)}`);
    } else if (action === "share-listing") {
      const shareData = { title: document.title, url: location.href };
      if (navigator.share) await navigator.share(shareData);
      else {
        await navigator.clipboard.writeText(location.href);
        alertMessage(t("คัดลอกลิงก์ประกาศแล้ว"));
      }
    } else if (action === "image-remove") {
      if (imagesLoading) return;
      groupImages.splice(Number(btn.dataset.index), 1);
      document.querySelector("#image-draft").innerHTML = gallery(
        groupImages,
        true,
      );
    } else if (action === "toggle-category" || action === "remove-category") {
      const category = btn.dataset.category;
      // Picking an app category means this is an app: switch the type, which locks the category.
      if (action === "toggle-category" && APP_CATEGORIES.includes(category))
        document.querySelector('#create-form [name="productType"][value="digital"]').checked = true;
      else if (action === "toggle-category")
        selectedCreateCategories = selectedCreateCategories.includes(category)
          ? selectedCreateCategories.filter((item) => item !== category)
          : [...selectedCreateCategories, category];
      else
        selectedCreateCategories = selectedCreateCategories.filter(
          (item) => item !== category,
        );
      syncCreateCategoryUI();
    } else if (action === "listing-cover") {
      const [image] = listingImages.splice(Number(btn.dataset.index), 1);
      if (image) listingImages.unshift(image);
      renderListingImages();
      updateListingPreview();
    } else if (action === "listing-image-remove") {
      listingImages.splice(Number(btn.dataset.index), 1);
      renderListingImages();
      updateListingPreview();
    } else if (action === "listing-map-search")
      await searchListingMapLocation();
    else if (action === "payment-open") {
      if (!orderPermissions(orderFor(id), state.user).reportPayment)
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      const dialog = document.querySelector("#payment-dialog");
      dialog.showModal();
      const qr = dialog.querySelector("#payment-qr"),
        expires = Date.now() + 5 * 60 * 60 * 1000;
      qr.dataset.expires = String(expires);
      const url = demoAcceptUrl(qr.dataset.reference, qr.dataset.amount, {
        expires,
      });
      qr.src = await (await loadQRCode()).toDataURL(url.href, {
        errorCorrectionLevel: "M",
        margin: 2,
        width: 420,
        color: { dark: "#092847", light: "#ffffff" },
      });
      startDemoCountdown(dialog, expires);
    } else if (action === "toggle-mockup-pw") {
      const form = btn.closest("form") || document;
      const targetInput =
        form.querySelector(`#${btn.dataset.target}`) ||
        document.getElementById(btn.dataset.target);
      if (targetInput) {
        targetInput.type =
          targetInput.type === "password" ? "text" : "password";
      }
    } else if (action === "theme-toggle") {
      theme = theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch {
        /* Apply the selected theme for this page view. */
      }
      document.documentElement.dataset.theme = theme;
      render();
    } else if (action === "mobile-menu-toggle") {
      mobileMenuOpen = !mobileMenuOpen;
      render();
    } else if (action === "reset-demo") {
      if (supabaseConfigured)
        throw Object.assign(new Error(), { code: "supabaseDemoResetDisabled" });
      if (!confirm(t("ล้างข้อมูลเดโมในเบราว์เซอร์นี้และเริ่มใหม่?"))) return;
      state = initialState();
      save();
      go("/");
      alertMessage(t("เริ่มข้อมูลเดโมใหม่แล้ว"));
    } else if (action === "refresh-groups") {
      await refreshSupabaseGroups();
    } else if (action === "open-plus-payment" || action === "close-plus-payment") {
      plusPaymentOpen = action === "open-plus-payment";
      render();
      if (plusPaymentOpen)
        document.querySelector("#plus-payment")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    } else if (action === "report-subscription-payment") {
      if (!state.user) throw Object.assign(new Error(), { code: "orderUnauthorized" });
      const panel = btn.closest(".group-payment-panel"),
        file = panel?.querySelector("[data-payment-slip-input]")?.files?.[0],
        transferTime = panel?.querySelector("[data-payment-transfer-time]")?.value,
        transferredAt = new Date(transferTime || "");
      if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024)
        throw new Error(t("กรุณาแนบสลิป JPG, PNG หรือ WebP ขนาดไม่เกิน 8 MB"));
      if (!transferTime || Number.isNaN(transferredAt.valueOf()) || transferredAt > new Date(Date.now() + 10 * 60 * 1000))
        throw new Error(t("กรุณาระบุวันและเวลาที่โอนให้ถูกต้อง"));
      btn.disabled = true;
      btn.textContent = t("กำลังอัปโหลดสลิป…");
      if (supabaseConfigured) {
        await reportSupabaseSubscriptionPayment(state.user.id, file, transferredAt.toISOString());
        state.remoteSubscription = await loadSupabaseSubscription();
      } else {
        const current = state.subscriptions?.[state.user.id] || emptySubscription(state.user.id);
        save({
          ...state,
          subscriptions: {
            ...(state.subscriptions || {}),
            [state.user.id]: reportSubscriptionPayment(current, { id: crypto.randomUUID(), slipPath: file.name, transferredAt: transferredAt.toISOString() }),
          },
        });
      }
      plusPaymentOpen = false;
      render();
      alertMessage(t("ส่งสลิปแล้ว แอดมินตรวจแล้ว Plus จะเริ่มใช้งาน"));
    } else if (action === "demo-verify-subscription") {
      if (supabaseConfigured || !state.user) throw Object.assign(new Error(), { code: "orderUnauthorized" });
      const current = state.subscriptions?.[state.user.id];
      const pendingPayment = current?.payments.find((p) => p.status === "reported");
      if (!pendingPayment) throw new Error(t("ไม่มีสลิปที่รอตรวจ"));
      save({
        ...state,
        subscriptions: { ...state.subscriptions, [state.user.id]: verifySubscriptionPayment(current, pendingPayment.id) },
      });
      render();
      alertMessage(t("ยืนยันสลิปแล้ว Plus ใช้งานได้ 1 เดือน"));
    } else if (action === "retry-group-messages") {
      groupMessageLoadState.delete(id);
      groupMessageErrors.delete(id);
      void refreshGroupChatMessages(id, { rerender: true });
    } else if (["sale-report-paid", "sale-mark-paid", "sale-confirm-receipt"].includes(action)) {
      // Demo/test flow for a purchase: buyer reports the transfer, the platform confirms it, buyer confirms receipt.
      const current = group(id);
      const me = state.user?.id;
      if (!current || !saleMode(current) || !current.members.includes(me) || current.ownerId === me)
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      const next = { "sale-report-paid": "reported", "sale-mark-paid": "paid", "sale-confirm-receipt": "received" }[action];
      updateGroup({ ...current, salePayments: { ...current.salePayments, [me]: next } });
      const notes = {
        reported: [t("ผู้ซื้อแจ้งโอนแล้ว"), t("{name} แจ้งโอนเงินสำหรับ “{title}”", { name: state.user.name, title: current.name })],
        paid: [t("ตัวกลางรับเงินแล้ว"), t("ส่งของให้ {name} ได้เลย", { name: state.user.name })],
        received: [t("ผู้ซื้อได้รับของแล้ว"), t("{name} ยืนยันรับของแล้ว ตัวกลางจะโอนเงินให้คุณ", { name: state.user.name })],
      }[next];
      notice(notes[0], notes[1], `/groups/${id}`, current.ownerId);
      render();
      alertMessage(next === "reported" ? t("แจ้งโอนแล้ว รอตัวกลางตรวจยอด") : next === "paid" ? t("ตัวกลางยืนยันรับเงินแล้ว (ทดสอบ)") : t("ขอบคุณ! เงินจะถูกโอนให้ผู้ขาย"));
    } else if (action === "join") {
      if (supabaseConfigured) {
        const token = new URLSearchParams(location.search).get("invite");
        await joinSupabaseGroup(id, token);
        if (!(await refreshSupabaseGroups(actionSession))) return;
        go(`/groups/${id}`);
        alertMessage(t("เข้าร่วมกลุ่มแล้ว"));
      } else {
        if (requestMarketplace.joinBlockedByReservation(group(id), state.user.id))
          throw Object.assign(new Error(t("กลุ่มนี้เต็มแล้ว")), { code: "fullGroup" });
        const g = joinGroup(group(id), state.user.id, Number(btn.dataset.units) || 1);
        updateGroup(g);
        if (saleMode(g)) {
          notice(t("มีคำสั่งซื้อใหม่"), t("{name} ซื้อ {count} ชิ้นจาก “{title}”", { name: state.user.name, count: unitsOf(g, state.user.id), title: g.name }), `/groups/${id}`, g.ownerId);
          go(`/groups/${id}`);
          alertMessage(t("สั่งซื้อแล้ว กรุณาโอนเงินเข้าตัวกลาง"));
          return;
        }
        g.members.forEach((u) =>
          notice(
            t("ยอดกลุ่มเปลี่ยน"),
            t("มีสมาชิกใหม่ กรุณายืนยันยอดรอบ {revision}", {
              revision: g.revision,
            }),
            `/groups/${id}`,
            u,
          ),
        );
        if (groupFull(g))
          g.members.forEach((u) =>
            notice(
              t("กลุ่มครบสมาชิก"),
              t("รอทุกคนยืนยันยอดก่อนสรุปคำสั่งซื้อ"),
              `/groups/${id}`,
              u,
            ),
          );
        go(`/groups/${id}`);
        alertMessage(t("เข้าร่วมกลุ่มแล้ว"));
      }
    } else if (action === "leave") {
      const current = group(id);
      if (!current) return;
      const currentShare = shares(current)[state.user?.id] || 0;
      document.querySelector("#leave-group-dialog")?.remove();
      document.body.insertAdjacentHTML(
        "beforeend",
        leaveGroupDialog(current, currentShare),
      );
      const dialog = document.querySelector("#leave-group-dialog");
      dialog.addEventListener("close", () => dialog.remove(), { once: true });
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
      });
      dialog.showModal();
    } else if (action === "confirm-leave") {
      const dialog =
        btn.closest("dialog") || document.querySelector("#leave-group-dialog");
      if (dialog) dialog.close();
      const current = group(id);
      if (!current) return;
      if (supabaseConfigured) {
        await leaveSupabaseGroup(id);
        if (!(await refreshSupabaseGroups(actionSession))) return;
      } else {
        const g = leaveGroup(current, state.user.id);
        updateGroup(g);
        g.members.forEach((u) =>
          notice(
            t("สมาชิกออกจากกลุ่ม"),
            t("ยอดเปลี่ยน กรุณายืนยันใหม่"),
            `/groups/${id}`,
            u,
          ),
        );
      }
      go("/my-groups");
      alertMessage(t("ออกจากกลุ่มแล้ว"));
    } else if (action === "kick-member") {
      const current = group(id),
        memberId = btn.dataset.member;
      if (
        !current ||
        current.ownerId !== state.user?.id ||
        !current.members.includes(memberId)
      )
        return;
      if (
        !confirm(
          t("ยืนยันเตะสมาชิก {name} ออกจากห้อง?", { name: name(memberId) }),
        )
      )
        return;
      if (supabaseConfigured) {
        await removeSupabaseGroupMember(id, memberId);
        if (!(await refreshSupabaseGroups(actionSession))) return;
      } else {
        updateGroup(leaveGroup(current, memberId));
        current.members
          .filter((u) => u !== memberId)
          .forEach((u) =>
            notice(
              t("สมาชิกออกจากกลุ่ม"),
              t("ยอดเปลี่ยน กรุณายืนยันใหม่"),
              `/groups/${id}`,
              u,
            ),
          );
      }
      render();
      alertMessage(t("นำสมาชิกออกจากห้องแล้ว ยอดและการยืนยันถูกอัปเดต"));
    } else if (action === "kick-all") {
      const current = group(id);
      if (!current || current.ownerId !== state.user?.id || !inLastRound(current)) return;
      const targets = kickableMembers(current);
      if (!targets.length || !confirm(t("เตะสมาชิก {count} คนออกจากกลุ่มใช่ไหม? ทุกคนจะออกทันที ไม่ต้องรอถึงวันที่ {date} และจะไม่มีการคืนเงินอัตโนมัติ", { count: targets.length, date: shortDate(currentCycle(current).end) }))) return;
      btn.disabled = true;
      let failure = null;
      for (const memberId of targets) {
        try {
          if (supabaseConfigured) await removeSupabaseGroupMember(id, memberId);
          else updateGroup(leaveGroup(group(id), memberId));
        } catch (error) {
          failure = error;
          break;
        }
      }
      // Someone may already be out even when a later one failed, so always show the real state.
      if (supabaseConfigured && !(await refreshSupabaseGroups(actionSession))) return;
      render();
      if (failure) throw failure;
      alertMessage(emptiedInLastRound(group(id)) ? t("เตะครบแล้ว ปิดกลุ่มได้เลย") : t("เตะออกแล้ว {count} คน", { count: targets.length }));
    } else if (action === "start-cycle") {
      const current = group(id);
      if (!current || current.ownerId !== state.user?.id)
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      if (!confirm(t("เริ่มรอบแรกตอนนี้ใช่ไหม? ยอดของสมาชิกที่อยู่ในกลุ่มจะถูกล็อกเป็นเวลา 1 เดือน")))
        return;
      if (supabaseConfigured) {
        await startSupabaseCycle(id);
        if (!(await refreshSupabaseGroups(actionSession))) return;
      } else {
        updateGroup(startFirstCycle(current, state.user.id));
      }
      render();
      alertMessage(t("เริ่มรอบแรกแล้ว รอสมาชิกโอนและแนบสลิป"));
    } else if (action === "confirm-cycle" || action === "open-cycle-pay") {
      const current = group(id),
        number = Number(btn.dataset.cycle),
        cycle = current && currentCycle(current);
      if (!cycle || !cycle.members.includes(state.user?.id))
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      // Members confirm and pay in one step, in the checkout dialog. The owner only confirms.
      if (state.user.id !== cycle.ownerId) {
        document.querySelector("#share-approval-dialog")?.remove();
        document.body.insertAdjacentHTML("beforeend", shareApprovalDialog(cycle.amounts[state.user.id], current, listing(current.listingId), cycle));
        const dialog = document.querySelector("#share-approval-dialog");
        dialog.addEventListener("close", () => dialog.remove(), { once: true });
        dialog.showModal();
        return;
      }
      if (!confirm(t("ยืนยันยอดเดือนนี้ {amount} ใช่ไหม? ยืนยันได้ครั้งเดียวต่อรอบ", { amount: money(cycle.amounts[state.user.id]) })))
        return;
      if (supabaseConfigured) {
        await confirmSupabaseCycle(id, number);
        if (!(await refreshSupabaseGroups(actionSession))) return;
      } else {
        updateGroup(confirmCycle(current, state.user.id, number));
      }
      render();
      alertMessage(t("ยืนยันยอดเดือนนี้แล้ว"));
    } else if (action === "confirm-cycle-amount") {
      const current = group(id),
        number = Number(btn.dataset.cycle),
        cycle = current && currentCycle(current),
        me = state.user?.id;
      if (!cycle || !cycle.members.includes(me) || me === cycle.ownerId)
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      if (cycle.number !== number) throw new Error(t("รอบนี้ปิดไปแล้ว กรุณาตรวจสอบใหม่"));
      // Check the slip first, so a bad file never leaves a confirmed-but-unreported month.
      const draft = draftSlip(id, `c${number}`);
      const slip = draft ? { file: draft.file, transferredAt: new Date() } : slipFromPanel(btn.closest(".checkout-pay-panel"), { required: supabaseConfigured });
      if (supabaseConfigured) {
        const originalLabel = btn.innerHTML;
        btn.disabled = true;
        btn.textContent = t("กำลังส่งสลิป…");
        let slipCheck = null;
        try {
          const compressedSlip = await compressSlipImage(slip.file);
          if (!cycle.confirmations[me])
            await confirmSupabaseCycle(id, number).catch((err) => { if (!/already_confirmed/.test(err?.message || "")) throw err; });
          await reportSupabaseCyclePayment(id, number, me, compressedSlip, slip.transferredAt.toISOString());
          btn.textContent = t("กำลังตรวจสลิปอัตโนมัติ…");
          slipCheck = await autoVerifySlip(id, "cycle", number);
          if (draft) { URL.revokeObjectURL(draft.url); slipDraft = null; }
          if (!(await refreshSupabaseGroups(actionSession))) return;
        } catch (err) {
          btn.disabled = false;
          btn.innerHTML = originalLabel;
          throw err;
        }
        btn.closest("dialog")?.close();
        render();
        showSlipResult(slipCheck);
        return;
      } else {
        let next = cycle.confirmations[me] ? current : confirmCycle(current, me, number);
        // Demo mode has no admin: the transfer counts as verified straight away.
        next = recordCyclePayment(next, me, number, "verified", cycle.amounts[me]);
        updateGroup(next);
      }
      btn.closest("dialog")?.close();
      render();
      alertMessage(t("ยืนยันยอดและบันทึกการชำระแล้ว (โหมดเดโม)"));
    } else if (action === "report-cycle-payment") {
      const current = group(id),
        number = Number(btn.dataset.cycle),
        cycle = current && currentCycle(current),
        panel = btn.closest(".cycle-pay, .group-payment-panel"),
        file = panel?.querySelector("[data-payment-slip-input]")?.files?.[0],
        transferTime = panel?.querySelector("[data-payment-transfer-time]")?.value;
      if (!cycle || !cycle.confirmations[state.user?.id])
        throw new Error(t("กรุณายืนยันยอดเดือนนี้ก่อนแจ้งโอน"));
      const transferredAt = new Date(transferTime || "");
      if (!transferTime || Number.isNaN(transferredAt.valueOf()) || transferredAt > new Date(Date.now() + 10 * 60 * 1000))
        throw new Error(t("กรุณาระบุวันและเวลาที่โอนให้ถูกต้อง"));
      if (supabaseConfigured) {
        if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024)
          throw new Error(t("กรุณาแนบสลิป JPG, PNG หรือ WebP ขนาดไม่เกิน 8 MB"));
        const originalText = btn.textContent;
        btn.disabled = true;
        btn.textContent = t("กำลังตรวจสลิปอัตโนมัติ…");
        let slipCheck = { verified: false, fallback: true };
        try {
          const compressedFile = await compressSlipImage(file);
          slipCheck = await verifySlipViaServer(compressedFile, cycle.amounts[state.user.id]);
          btn.textContent = t("กำลังอัปโหลดสลิป…");
          const verifiedIso = slipCheck.transTimestamp && !Number.isNaN(new Date(slipCheck.transTimestamp).valueOf())
            ? new Date(slipCheck.transTimestamp).toISOString()
            : transferredAt.toISOString();
          await reportSupabaseCyclePayment(id, number, state.user.id, compressedFile, verifiedIso);
          if (!(await refreshSupabaseGroups(actionSession))) return;
        } catch (err) {
          btn.disabled = false;
          btn.textContent = originalText;
          throw err;
        }
        alertMessage(slipCheck.verified ? t("ตรวจสลิปผ่านอัตโนมัติแล้ว! บันทึกการชำระเรียบร้อย") : t("แจ้งโอนแล้ว แอดมินจะตรวจสอบยอดเงินจริง"));
      } else {
        // Demo mode has no admin: the transfer counts as verified straight away.
        updateGroup(recordCyclePayment(current, state.user.id, number, "verified", cycle.amounts[state.user.id]));
        alertMessage(t("บันทึกการชำระแล้ว (โหมดเดโม)"));
      }
      render();
    } else if (action === "open-payout-slip") {
      const path = btn.dataset.path || "";
      if (!supabaseConfigured || !path.startsWith(`${state.user?.id}/`))
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      const win = window.open("about:blank", "_blank");
      const url = await openPayoutSlip(path);
      if (win) win.location.href = url;
      else location.href = url;
    } else if (["close-group", "hide-group", "unhide-group", "end-after-cycle"].includes(action)) {
      const current = group(id);
      if (!current || !state.user) throw Object.assign(new Error(), { code: "orderUnauthorized" });
      const me = state.user.id;
      if (action === "close-group" && !confirm(t("ปิดกลุ่มนี้ใช่ไหม? กลุ่มจะออกจากรายการของสมาชิกทุกคนและเปิดใหม่ไม่ได้ ข้อมูลเงินและสลิปยังเก็บไว้ในประวัติ")))
        return;
      const cycleNumber = btn.dataset.cycle ? Number(btn.dataset.cycle) : null;
      if (action === "end-after-cycle" && cycleNumber && !confirm(t("จบกลุ่มหลังรอบที่ {number} ใช่ไหม? จะไม่มีการเปิดรอบใหม่และไม่เก็บเงินรอบถัดไป สมาชิกจะเห็นว่ารอบนี้เป็นรอบสุดท้าย", { number: cycleNumber })))
        return;
      try {
        if (supabaseConfigured) {
          if (action === "close-group") await closeSupabaseGroup(id);
          else if (action === "end-after-cycle") await endSupabaseGroupAfterCycle(id, cycleNumber);
          else await hideSupabaseGroup(id, action === "hide-group");
          if (!(await refreshSupabaseGroups(actionSession))) return;
        } else if (action === "close-group") updateGroup(closeGroup(current, me));
        else if (action === "end-after-cycle") updateGroup(endAfterCycle(current, me, cycleNumber));
        else {
          const list = new Set(state.hiddenGroups?.[me] || []);
          if (action === "hide-group") list.add(id); else list.delete(id);
          save({ ...state, hiddenGroups: { ...(state.hiddenGroups || {}), [me]: [...list] } });
        }
      } catch (err) {
        const message = String(err?.message || "");
        if (message.includes("group_not_finished")) throw new Error(isAppGroup(current) ? t("ยังปิดไม่ได้: ต้องให้สมาชิกทุกคนจ่ายและยืนยันว่าใช้งานได้ก่อน") : t("ยังปิดไม่ได้: ต้องให้สมาชิกทุกคนจ่ายและยืนยันว่าได้รับของก่อน"));
        if (message.includes("group_still_active")) throw new Error(isAppGroup(current) ? t("ยังซ่อนไม่ได้: รอให้คุณใช้งานได้ก่อน") : t("ยังซ่อนไม่ได้: รอให้คุณได้รับของก่อน"));
        throw err;
      }
      render();
      alertMessage({ "close-group": t("ปิดกลุ่มแล้ว ย้ายไปที่ประวัติ"), "hide-group": t("ซ่อนจากรายการของคุณแล้ว ดูได้ในประวัติ"), "unhide-group": t("แสดงในรายการของคุณแล้ว"), "end-after-cycle": cycleNumber ? t("ตั้งให้รอบที่ {number} เป็นรอบสุดท้ายแล้ว", { number: cycleNumber }) : t("ยกเลิกแล้ว กลุ่มต่ออายุตามปกติ") }[action]);
    } else if (action === "open-delete-group") {
      const current = group(id);
      if (!current || current.ownerId !== state.user?.id)
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      if ((current.members?.length || 0) > 1)
        throw new Error(t("ลบห้องได้เฉพาะเมื่อไม่มีสมาชิกคนอื่นอยู่"));
      document.querySelector("#delete-group-dialog")?.remove();
      document.body.insertAdjacentHTML("beforeend", deleteGroupDialog(current));
      const dialog = document.querySelector("#delete-group-dialog");
      dialog.addEventListener("close", () => dialog.remove(), { once: true });
      dialog.showModal();
    } else if (action === "confirm-delete-group") {
      const current = group(id);
      if (!current || current.ownerId !== state.user?.id)
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      if ((current.members?.length || 0) > 1)
        throw new Error(t("ลบห้องได้เฉพาะเมื่อไม่มีสมาชิกคนอื่นอยู่"));
      const originalText = btn.textContent;
      btn.disabled = true;
      btn.textContent = t("กำลังลบห้อง…");
      try {
        if (supabaseConfigured) {
          await deleteSupabaseGroup(id);
          if (!(await refreshSupabaseGroups(actionSession))) return;
        } else {
          save({ ...state, groups: state.groups.filter((g) => g.id !== id) });
        }
      } catch (err) {
        btn.disabled = false;
        btn.textContent = originalText;
        throw err;
      }
      btn.closest("dialog")?.close();
      go("/my-groups");
      alertMessage(t("ลบห้องเรียบร้อยแล้ว"));
    } else if (action === "report-app-problem") {
      document.querySelector("#app-problem-dialog")?.remove();
      document.body.insertAdjacentHTML("beforeend", appProblemDialog());
      const dialog = document.querySelector("#app-problem-dialog");
      dialog.addEventListener("close", () => dialog.remove(), { once: true });
      dialog.showModal();
      return;
    } else if (action === "report-problem") {
      document.querySelector("#problem-dialog")?.remove();
      const attrs = [["id", btn.dataset.id], ["cycle", btn.dataset.cycle]].filter(([, v]) => v).map(([k, v]) => `data-${k}="${escape(v)}"`).join(" ");
      document.body.insertAdjacentHTML("beforeend", problemDialog(attrs, Boolean(group(btn.dataset.id) && isAppGroup(group(btn.dataset.id)))));
      const dialog = document.querySelector("#problem-dialog");
      dialog.addEventListener("close", () => dialog.remove(), { once: true });
      dialog.showModal();
      return;
    } else if (action === "meet-set") {
      keepMeetDraft();
      const draft = meetDraft, at = new Date(draft.at || ""), place = draft.place.trim();
      if (!place || Number.isNaN(at.valueOf())) return alertMessage(t("กรอกสถานที่และเวลานัดรับให้ครบ"));
      if (at < new Date()) return alertMessage(t("เวลานัดต้องเป็นเวลาที่ยังไม่ถึง"));
      btn.disabled = true;
      try {
        await setSupabaseMeetup(id, { place, at: at.toISOString(), spot: draft.spot.trim(), pin: draft.pin });
      } catch (error) {
        btn.disabled = false;
        if (/meetup_started/.test(error?.message || "")) return alertMessage(t("เริ่มรับของแล้ว เปลี่ยนเวลานัดไม่ได้"));
        throw error;
      }
      meetDraft = {};
      meetEditing = null;
      if (!(await refreshSupabaseGroups(actionSession))) return;
      render();
      alertMessage(t("แจ้งนัดรับแล้ว"));
    } else if (action === "meet-edit") {
      meetEditing = meetEditing === id ? null : id;
      meetDraft = {};
      render();
    } else if (action === "meet-answer") {
      if (btn.dataset.next === "declined" && !confirm(t("ยืนยันว่าไม่รับของและไม่จ่ายใช่ไหม?"))) return;
      btn.disabled = true;
      try {
        await answerSupabaseMeetup(id, btn.dataset.next);
      } catch (error) {
        btn.disabled = false;
        if (!/meetup_step|already_paid|already_received/.test(error?.message || "")) throw error;
      }
      if (!(await refreshSupabaseGroups(actionSession))) return;
      render();
    } else if (action === "send-parcel") {
      const current = group(id), { round, member } = btn.dataset;
      if (!current || current.ownerId !== state.user?.id) throw Object.assign(new Error(), { code: "orderUnauthorized" });
      keepParcelDraft(btn.closest("[data-parcel-form]"));
      const draft = parcelDraft, tracking = draft.tracking.replace(/\s/g, "").toUpperCase();
      if (!draft.file) return alertMessage(t("แนบรูปกล่องพัสดุก่อน"));
      if (!/^[A-Z0-9-]{6,30}$/.test(tracking)) return alertMessage(t("เลขพัสดุต้องเป็นตัวอักษรอังกฤษหรือตัวเลข 6-30 ตัว"));
      const label = btn.innerHTML;
      btn.disabled = true;
      btn.textContent = t("กำลังส่ง…");
      try {
        const file = await compressSlipImage(draft.file);
        await sendSupabaseParcel(id, round === "one" ? null : Number(round), member, { carrier: draft.carrier, tracking, file }, state.user.id);
      } catch (error) {
        btn.disabled = false;
        btn.innerHTML = label;
        throw error;
      }
      if (draft.url) URL.revokeObjectURL(draft.url);
      parcelDraft = {};
      if (!(await refreshSupabaseGroups(actionSession))) return;
      render();
      alertMessage(t("แจ้งส่งของให้ {name} แล้ว", { name: name(member) }));
    } else if (action === "mark-shipped") {
      const current = group(id);
      if (!current || current.ownerId !== state.user?.id) throw Object.assign(new Error(), { code: "orderUnauthorized" });
      const pickup = "pickup" in btn.dataset, app = isAppGroup(current);
      if (!confirm(app ? t("ให้สิทธิ์ใช้งานสมาชิกที่จ่ายแล้วครบทุกคนแล้วใช่ไหม? ถ้าไม่มีใครแจ้งปัญหาภายใน {days} วัน ระบบจะยืนยันให้อัตโนมัติ", { days: AUTO_RECEIPT_DAYS }) : pickup ? t("ให้ของสมาชิกที่จ่ายแล้วครบทุกคนแล้วใช่ไหม? ถ้าไม่มีใครแจ้งปัญหาภายใน {days} วัน ระบบจะยืนยันรับของให้อัตโนมัติ", { days: AUTO_RECEIPT_DAYS }) : t("ยืนยันว่าส่งของหรือส่งมอบสิทธิ์ให้สมาชิกที่จ่ายแล้วทุกคนแล้วใช่ไหม? ถ้าไม่มีใครแจ้งปัญหาภายใน {days} วัน ระบบจะยืนยันรับของให้อัตโนมัติ", { days: AUTO_RECEIPT_DAYS })))
        return;
      if (!supabaseConfigured) throw new Error(t("ใช้ได้เมื่อเชื่อมต่อระบบชำระเงินจริง"));
      const cycleNumber = btn.dataset.cycle ? Number(btn.dataset.cycle) : null;
      await markSupabaseShipped(id, cycleNumber);
      if (!(await refreshSupabaseGroups(actionSession))) return;
      render();
      alertMessage(pickup ? t("บันทึกแล้ว รอสมาชิกยืนยันว่าได้ของ") : t(app ? "แจ้งให้สิทธิ์แล้ว ระบบจะยืนยันให้อัตโนมัติใน {days} วันถ้าไม่มีปัญหา" : "แจ้งส่งของแล้ว ระบบจะยืนยันรับของอัตโนมัติใน {days} วันถ้าไม่มีปัญหา", { days: AUTO_RECEIPT_DAYS }));
    } else if (action === "sale-mark-shipped" || action === "sale-skip-days" || action === "sale-admin-resolve") {
      // Demo/test only: seller ships one order; test helpers jump the clock or play the admin.
      const current = group(id);
      if (!current || !saleMode(current)) throw Object.assign(new Error(), { code: "orderUnauthorized" });
      const buyer = btn.dataset.buyer || state.user?.id;
      const order = { ...(current.saleOrders?.[buyer] || {}) };
      if (action === "sale-mark-shipped") {
        if (current.ownerId !== state.user?.id) throw Object.assign(new Error(), { code: "orderUnauthorized" });
        if (!confirm(t("ยืนยันว่าส่งของให้ {name} แล้วใช่ไหม? ถ้าไม่มีการแจ้งปัญหาภายใน {days} วัน ระบบจะยืนยันรับของให้อัตโนมัติ", { name: name(buyer), days: AUTO_RECEIPT_DAYS }))) return;
        order.shippedAt ||= new Date().toISOString();
        notice(t("ผู้ขายส่งของแล้ว"), t("“{title}” ถูกส่งแล้ว ถ้ามีปัญหากดแจ้งปัญหาได้ภายใน {days} วัน", { title: current.name, days: AUTO_RECEIPT_DAYS }), `/groups/${id}`, buyer);
      } else if (action === "sale-skip-days") {
        if (!testMode || !order.shippedAt) return;
        order.shippedAt = new Date(new Date(order.shippedAt).getTime() - AUTO_RECEIPT_DAYS * 86_400_000).toISOString();
      } else {
        if (!testMode || !order.dispute) return;
        order.dispute = { ...order.dispute, status: btn.dataset.outcome === "refunded" ? "refunded" : "released", resolution_note: btn.dataset.outcome === "refunded" ? t("ทดสอบ: คืนเงินผู้ซื้อ") : t("ทดสอบ: ปล่อยเงินให้ผู้ขาย") };
      }
      updateGroup({ ...current, saleOrders: { ...current.saleOrders, [buyer]: order } });
      render();
      if (action === "sale-mark-shipped") alertMessage(t("แจ้งส่งของแล้ว"));
    } else if (action === "confirm-receipt") {
      const current = group(id);
      if (!current || !current.members.includes(state.user?.id) || current.ownerId === state.user.id)
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      if (!confirm("pickup" in btn.dataset ? t("ได้รับของและจ่ายเงินให้หัวกลุ่มเรียบร้อยแล้วใช่ไหม? ยืนยันแล้วแก้ไม่ได้") : isAppGroup(current) ? t("ใช้งานได้แล้วใช่ไหม? ยืนยันแล้วเงินของคุณจะถูกโอนให้หัวกลุ่มเมื่อทุกคนยืนยันครบ") : t("ยืนยันว่าได้รับสินค้าหรือใช้งานได้แล้วใช่ไหม? ยืนยันแล้วเงินของคุณจะถูกโอนให้เจ้าของกลุ่มเมื่อทุกคนยืนยันครบ")))
        return;
      if (!supabaseConfigured) throw new Error(t("ยืนยันรับสินค้าได้เมื่อเชื่อมต่อระบบชำระเงินจริง"));
      await confirmSupabaseReceipt(id);
      if (!(await refreshSupabaseGroups(actionSession))) return;
      render();
      alertMessage(isAppGroup(current) ? t("ยืนยันแล้ว ขอบคุณครับ") : t("ยืนยันรับสินค้าแล้ว ขอบคุณครับ"));
    } else if (action === "confirm-cycle-receipt") {
      const current = group(id),
        number = Number(btn.dataset.cycle);
      if (!current || !current.members.includes(state.user?.id))
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      if (!confirm(isAppGroup(current) ? t("ใช้งานได้แล้วใช่ไหม? ยืนยันแล้วเงินของคุณจะถูกโอนให้หัวกลุ่มเมื่อทุกคนยืนยันครบ") : t("ยืนยันว่าได้รับสินค้าหรือใช้งานได้แล้วใช่ไหม? ยืนยันแล้วเงินของคุณจะถูกโอนให้เจ้าของกลุ่มเมื่อทุกคนยืนยันครบ")))
        return;
      if (supabaseConfigured) {
        await confirmSupabaseCycleReceipt(id, number);
        if (!(await refreshSupabaseGroups(actionSession))) return;
      } else {
        updateGroup(confirmCycleReceipt(current, state.user.id, number));
      }
      render();
      alertMessage(isAppGroup(current) ? t("ยืนยันแล้ว ขอบคุณครับ") : t("ยืนยันรับสินค้าแล้ว ขอบคุณครับ"));
    } else if (action === "redeem-promo") {
      if (!state.user) throw Object.assign(new Error(), { code: "orderUnauthorized" });
      const code = String(document.querySelector("#promo-code-input")?.value || "").trim();
      if (!code) throw new Error(t("กรุณากรอกโค้ดส่วนลด"));
      if (supabaseConfigured) {
        btn.disabled = true;
        try {
          await redeemSupabasePromo(code);
          state.remoteSubscription = await loadSupabaseSubscription();
        } finally {
          btn.disabled = false; // a wrong code can be fixed and tried again
        }
      } else {
        const promo = redeemPromo(state.promos?.[state.user.id], code);
        save({ ...state, promos: { ...(state.promos || {}), [state.user.id]: promo } });
      }
      render();
      alertMessage(t("ยินดีด้วย! คุณได้รับโค้ดพิเศษ ไม่เสียค่าธรรมเนียมเว็บ 2% เป็นเวลา 2 เดือน"));
    } else if (action === "approve-owner") {
      const current = group(id),
        revision = Number(btn.dataset.revision);
      if (!current || current.ownerId !== state.user?.id)
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      if (!confirm(t("ยืนยันยอดกลุ่มรอบนี้ใช่ไหม? คุณไม่ต้องโอนเงิน สมาชิกจะโอนเข้าบัญชีแพลตฟอร์ม")))
        return;
      if (supabaseConfigured) {
        await approveSupabaseGroup(id, revision);
        if (!(await refreshSupabaseGroups(actionSession))) return;
      } else {
        updateGroup(approve(current, state.user.id, revision));
      }
      render();
      alertMessage(t("ยืนยันยอดกลุ่มแล้ว"));
    } else if (action === "approve") {
      const current = group(id);
      if (!current || !current.members.includes(state.user?.id))
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      const amount = shares(current)[state.user.id];
      const product = listing(current.listingId);
      document.body.insertAdjacentHTML(
        "beforeend",
        shareApprovalDialog(amount, current, product),
      );
      const dialog = document.querySelector("#share-approval-dialog");
      dialog.addEventListener("close", () => dialog.remove(), { once: true });
      dialog.showModal();
    } else if (action === "confirm-share-amount") {
      const current = group(id),
        revision = Number(btn.dataset.revision);
      if (!current || !current.members.includes(state.user?.id))
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      if (Number(current.revision) !== revision)
        throw new Error(t("ยอดส่วนแบ่งเปลี่ยนแล้ว กรุณาตรวจสอบใหม่"));
      // Check the slip before approving, so a bad file never leaves a half-done report.
      const draft = draftSlip(id, revision);
      const slip = draft ? { file: draft.file, transferredAt: new Date() } : slipFromPanel(btn.closest(".checkout-pay-panel"), { required: supabaseConfigured });
      let slipCheck = null;
      if (supabaseConfigured) {
        const originalLabel = btn.innerHTML;
        btn.disabled = true;
        btn.textContent = t("กำลังส่งสลิป…");
        try {
          if (current.approvals[state.user.id] !== revision) await approveSupabaseGroup(id, revision);
          await reportGroupSlip(id, revision, slip.file, slip.transferredAt);
          btn.textContent = t("กำลังตรวจสลิปอัตโนมัติ…");
          slipCheck = await autoVerifySlip(id, "group", revision);
        } catch (error) {
          btn.disabled = false;
          btn.innerHTML = originalLabel;
          throw error;
        }
        if (draft) { URL.revokeObjectURL(draft.url); slipDraft = null; }
        if (!(await refreshSupabaseGroups(actionSession))) return;
      } else {
        const next = approve(current, state.user.id, revision);
        updateGroup(next);
        if (allApproved(next))
          next.members.forEach((member) =>
            notice(
              t("ยืนยันยอดครบแล้ว"),
              t("สมาชิกยืนยันยอดส่วนแบ่งครบแล้ว"),
              `/orders/${id}`,
              member,
            ),
          );
      }
      btn.closest("dialog")?.close();
      render();
      if (slipCheck) showSlipResult(slipCheck);
      else alertMessage(t("ยืนยันยอดส่วนแบ่งแล้ว"));
    } else if (action === "copy-link") {
      const current = group(id);
      if (!current) throw new Error(t("ไม่พบกลุ่ม"));
      const token =
        supabaseConfigured && current.visibility === "link"
          ? await getSupabaseInvite(id)
          : null;
      const inviteUrl = new URL(
        `/groups/${encodeURIComponent(id)}`,
        location.href,
      );
      if (token) inviteUrl.searchParams.set("invite", token);
      const value = inviteUrl.href;
      let copied = false;
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(value);
          copied = true;
        } catch {
          /* Try the legacy clipboard API below. */
        }
      }
      if (!copied) {
        const input = document.createElement("textarea");
        input.value = value;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.left = "0";
        input.style.top = "0";
        input.style.opacity = "0";
        document.body.append(input);
        input.focus();
        input.select();
        input.setSelectionRange(0, input.value.length);
        copied = document.execCommand("copy");
        input.remove();
      }
      if (!copied) throw new Error(t("คัดลอกลิงก์ไม่สำเร็จ"));
      alertMessage(t("คัดลอกลิงก์เชิญแล้ว"));
    } else if (action === "open-note") {
      markNotesRead([btn.dataset.id]);
      const local = btn.dataset.local && state.notifications.find((x) => x.id === btn.dataset.local);
      if (local) {
        local.read = true;
        save();
      }
      go(btn.dataset.href || "/notifications");
    } else if (action === "push-enable" || action === "push-disable" || action === "push-test") {
      if (!push || pushBusy) return;
      pushBusy = true;
      render();
      try {
        if (action === "push-enable") {
          await push.enable();
          alertMessage(t("เปิดแจ้งเตือนบนมือถือแล้ว"));
        } else if (action === "push-disable") {
          await push.disable();
          alertMessage(t("ปิดแจ้งเตือนบนเครื่องนี้แล้ว"));
        } else {
          await push.test();
          alertMessage(t("ส่งแจ้งเตือนทดสอบแล้ว รอสักครู่"), "info");
        }
      } catch (error) {
        console.error(error);
        alertMessage(t(PUSH_ERRORS[error?.message] || "ตั้งค่าแจ้งเตือนไม่สำเร็จ ลองใหม่อีกครั้ง"), "error");
      } finally {
        pushBusy = false;
        render();
      }
    } else if (action === "read-all-notes") {
      const feed = notificationFeed();
      markNotesRead(feed.map((n) => n.id));
      state.notifications.forEach((n) => {
        if (n.recipient === state.user?.id) n.read = true;
      });
      save();
      render();
    } else if (action === "open-notice") {
      const n = state.notifications.find((x) => x.id === id);
      n.read = true;
      save();
      go(n.href);
    } else if (action === "logout") {
      authSessionSync?.invalidate();
      // A signed-out phone should not keep getting this account's notifications.
      if (push?.subscribed) await push.disable({ signingOut: true }).catch((error) => console.error("Could not remove push device", error));
      pushSyncedFor = null;
      if (supabaseConfigured) {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      }
      state.user = null;
      state.groups = supabaseConfigured ? [] : state.groups;
      state.remoteNoteReads = [];
      state.remoteAnnouncements = [];
      state.profiles = supabaseConfigured ? {} : state.profiles;
      save();
      if (supabaseConfigured) await syncSupabaseSession(null);
      go("/");
      alertMessage(t("ออกจากระบบแล้ว"));
    } else if (action === "switch-user") {
      if (supabaseConfigured)
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      const user =
        state.profiles?.[id] ||
        (["demo-seller", "demo-seller-s2"].includes(id)
          ? {
              id,
              name: seller(id === "demo-seller" ? "s1" : "s2").name,
              role: "seller",
              sellerId: id === "demo-seller" ? "s1" : "s2",
            }
          : { id, name: demoNames[id], role: "member" });
      save({ ...state, user });
      render();
      alertMessage(t("สลับบัญชีทดสอบแล้ว"));
    } else if (action === "payment-report") {
      if (!confirm(t("ยืนยันแจ้งชำระจำลอง ไม่ใช่หลักฐานการโอนเงินจริง?")))
        return;
      orderChanged(
        reportPayment(orderFor(id), state.user),
        t("แจ้งชำระแล้ว รอหัวหน้ากลุ่มตรวจยอดเดโม"),
      );
    } else if (action === "accept-demo-amount") {
      const acceptedAt = Date.now(),
        reference = btn.dataset.ref,
        amount = Number(btn.dataset.amount),
        expires = Number(btn.dataset.expires),
        groupId = btn.dataset.group,
        revision = Number(btn.dataset.revision);
      if (expires && acceptedAt >= expires) {
        alertWarning(t("QR หมดอายุแล้ว"));
        render();
        return;
      }
      if (groupId && supabaseConfigured) {
        if (!state.user)
          throw Object.assign(new Error(), { code: "orderUnauthorized" });
        await approveSupabaseGroup(groupId, revision);
        await refreshSupabaseGroups(actionSession);
      } else if (groupId) {
        const current = group(groupId);
        if (current && current.members.includes(state.user?.id)) {
          const next = approve(current, state.user.id, revision);
          updateGroup(next);
          if (allApproved(next))
            next.members.forEach((member) =>
              notice(
                t("ยืนยันยอดครบแล้ว"),
                t("กลุ่มพร้อมดูสรุปคำสั่งซื้อเดโม"),
                `/orders/${groupId}`,
                member,
              ),
            );
        }
      }
      localStorage.setItem(
        `harnkhong-demo-acceptance:${reference}`,
        JSON.stringify({ amount, acceptedAt }),
      );
      const params = new URLSearchParams(location.search);
      params.set("ref", reference);
      params.set("amount", String(amount));
      params.set("accepted", "1");
      history.replaceState({}, "", `/demo-accept?${params.toString()}`);
      render();
      window.scrollTo(0, 0);
    } else if (action === "payment-update") {
      let note = "";
      if (btn.dataset.next === "unpaid") {
        note = prompt(t("เหตุผลที่ต้องแจ้งชำระใหม่"));
        if (note === null) return;
      } else if (
        !confirm(
          t("การตรวจยอดนี้เป็นการจำลอง ไม่ได้ตรวจสอบธนาคาร ยืนยันดำเนินการ?"),
        )
      )
        return;
      orderChanged(
        updatePayment(
          orderFor(id),
          state.user,
          btn.dataset.member,
          btn.dataset.next,
          { note },
        ),
        t("บันทึกสถานะการชำระจำลองแล้ว"),
      );
    } else if (action === "order-transition") {
      if (
        !confirm(
          t("ยืนยันเปลี่ยนสถานะคำสั่งซื้อเดโม? ไม่มีการโอนหรือปล่อยเงินจริง"),
        )
      )
        return;
      orderChanged(
        transitionOrder(orderFor(id), state.user, btn.dataset.next),
        btn.dataset.next === "completed"
          ? t("จบคำสั่งซื้อเดโมแล้ว ไม่มีการปล่อยเงินจริง")
          : t("บันทึกสถานะคำสั่งซื้อเดโมแล้ว"),
      );
    } else if (action === "resolution-response") {
      if (
        !confirm(
          t("ยืนยันตอบข้อเสนอแก้ไขข้อพิพาทนี้? ผลคืนเงินเป็นเพียงบันทึกจำลอง"),
        )
      )
        return;
      const next = respondToResolution(
        orderFor(id),
        state.user,
        btn.dataset.dispute,
        btn.dataset.accept === "true",
      );
      orderChanged(
        next,
        next.status === "refunded"
          ? t("บันทึกผลคืนเงินจำลองแล้ว ไม่ได้คืนเงินจริง")
          : t("บันทึกคำตอบข้อเสนอแล้ว"),
      );
    } else if (action === "edit-group") {
      const g = group(id), details = g.details || {};
      if (!g || g.ownerId !== state.user?.id) throw Error(t("เฉพาะหัวหน้ากลุ่มแก้ไขได้"));
      const dialog = document.createElement("dialog");
      dialog.className = "form-dialog edit-group-dialog";
      dialog.innerHTML = `<form id="edit-group-form" data-id="${escape(id)}"><div class="dialog-heading"><div><h2>${t("แก้ไขกลุ่ม")}</h2><p>${t("แก้ไขข้อมูลที่สมาชิกเห็นในกลุ่ม")}</p></div><button type="button" class="dialog-close" data-action="close-dialog" aria-label="${t("ปิด")}">✕</button></div><label>${t("ชื่อกลุ่ม")}<input name="name" required maxlength="70" value="${escape(g.name)}"/></label><label>${t("สมาชิกขั้นต่ำ")}<input name="minimumMembers" type="number" min="2" max="${g.capacity}" required value="${Number(details.minimumMembers || 2)}"/></label>${g.billing === "monthly" ? (g.cycles?.length ? `<p class="field-help">${t("จ่ายทุกวันที่ {day} ของเดือน", { day: g.payDay || "—" })} · ${t("เปลี่ยนวันจ่ายได้ก่อนเริ่มรอบแรกเท่านั้น")}</p>` : `<fieldset class="payday-picker"><legend>${t("จ่ายทุกวันที่")}</legend>${payDayGrid(Number(g.payDay) || null)}</fieldset>`) : `<label>${t("วันปิดรับสมาชิก")}<input name="closesAt" type="date" required value="${escape(details.closesAt || "")}"/></label>`}<label>${t("ค่าส่งต่อคน (บาท)")}<input name="delivery" inputmode="decimal" required value="${bahtInput(g.costs.delivery)}"/></label><label>${t("การมองเห็นกลุ่ม")}<select name="visibilityMode"><option value="public" ${details.visibilityMode === "public" || (!details.visibilityMode && g.visibility === "public") ? "selected" : ""}>${t("สาธารณะ")}</option><option value="link" ${details.visibilityMode === "link" || (!details.visibilityMode && g.visibility === "link") ? "selected" : ""}>${t("เฉพาะผู้มีลิงก์")}</option><option value="private" ${details.visibilityMode === "private" ? "selected" : ""}>${t("ส่วนตัว")}</option></select></label><label>${t("หมายเหตุถึงสมาชิก")}<textarea name="memberNote" maxlength="500">${escape(details.memberNote || "")}</textarea></label><div data-dialog-feedback class="dialog-feedback" role="alert" hidden></div><div class="dialog-actions"><button type="button" class="button outline" data-action="close-dialog">${t("ยกเลิก")}</button><button type="submit" class="button primary">${t("บันทึกการแก้ไข")}</button></div></form>`;
      document.body.append(dialog);
      dialog.addEventListener("close", () => dialog.remove(), { once: true });
      dialog.showModal();
      dialog.querySelector('[name="name"]')?.focus();
    } else if (action === "transfer") {
      const g = group(id),
        members = g.members.filter((u) => u !== state.user.id);
      if (!members.length) throw Error(t("ยังไม่มีสมาชิกให้โอนสิทธิ์"));
      document.querySelector("#transfer-group-dialog")?.remove();
      document.body.insertAdjacentHTML("beforeend", transferGroupDialog(g));
      const dialog = document.querySelector("#transfer-group-dialog");
      dialog.addEventListener("close", () => dialog.remove(), { once: true });
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
      });
      dialog.showModal();
    }
  } catch (err) {
    if (supabaseConfigured) {
      if (actionSession !== activeSupabaseSession) return;
      try {
        await refreshSupabaseGroups(actionSession);
      } catch {
        /* Keep the explicit mutation error visible. */
      }
    }
    alertError(
      supabaseConfigured ? authErrorMessage(err) : errorMessage(err),
    );
  }
});
document.addEventListener("submit", (e) => {
  requestMarketplace.onSubmit(e);
});
document.addEventListener("submit", async (e) => {
  const f = e.target;
  if (f.id !== "edit-group-form") return;
  e.preventDefault();
  const groupId = f.dataset.id;
  const g = group(groupId);
  const data = new FormData(f);
  const name = String(data.get("name") || "").trim();
  const minimumMembers = Number(data.get("minimumMembers"));
  const closesAt = String(data.get("closesAt") || "");
  const visibilityMode = String(data.get("visibilityMode") || "public");
  const today = new Date();
  const todayLocal = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const button = f.querySelector('[type="submit"]');
  try {
    if (!g || g.ownerId !== state.user?.id) throw Error(t("เฉพาะหัวหน้ากลุ่มแก้ไขได้"));
    if (!f.reportValidity()) return;
    if (!name || name.length > 70 || minimumMembers < 2 || minimumMembers > g.capacity || (g.billing !== "monthly" && closesAt < todayLocal))
      throw Error(t("กรุณาตรวจสอบชื่อกลุ่ม จำนวนสมาชิก และวันปิดรับ"));
    if (! ["public", "link", "private"].includes(visibilityMode)) throw Error(t("การมองเห็นกลุ่มไม่ถูกต้อง"));
    const delivery = parseBaht(data.get("delivery"));
    if (button) button.disabled = true;
    const details = {
      ...(g.details || {}),
      minimumMembers,
      ...(g.billing === "monthly" ? {} : { closesAt }),
      visibilityMode,
      memberNote: String(data.get("memberNote") || "").trim(),
    };
    // A monthly group's pay day can change until its first cycle starts.
    const payDay = data.get("payDay") ? Number(data.get("payDay")) : null;
    const payDayChanged = g.billing === "monthly" && !g.cycles?.length && payDay && payDay !== Number(g.payDay);
    if (payDayChanged && !(Number.isInteger(payDay) && payDay >= 1 && payDay <= 28)) throw Error(t("กรุณาเลือกวันที่ต้องจ่ายทุกเดือน (1–28)"));
    if (supabaseConfigured) {
      if (payDayChanged) await setSupabaseGroupPayDay(groupId, payDay);
      await updateSupabaseGroupDetails(groupId, { name, details, visibility: visibilityMode === "public" ? "public" : "link", delivery });
      if (!(await refreshSupabaseGroups(activeSupabaseSession))) return;
    } else {
      const next = changeCosts(g, state.user.id, { delivery });
      Object.assign(next, { name, details, visibility: visibilityMode === "public" ? "public" : "link" }, payDayChanged ? { payDay } : {});
      updateGroup(next);
      render();
    }
    document.querySelector(".edit-group-dialog")?.close();
    alertMessage(t("บันทึกการแก้ไขกลุ่มแล้ว สมาชิกต้องยืนยันยอดรอบใหม่"));
  } catch (error) {
    const feedback = f.querySelector("[data-dialog-feedback]");
    if (feedback) {
      feedback.hidden = false;
      feedback.textContent = error?.code && messages[locale][error.code] ? errorMessage(error) : authErrorMessage(error);
    }
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
});

document.addEventListener("submit", async (e) => {
  const f = e.target,
    actionSession = activeSupabaseSession;
  if (f.id === "secondhand-checkout-form") {
    e.preventDefault();
    try {
      if (f.dataset.submitted === "true" || f.dataset.submitting === "true")
        return;
      f.dataset.submitting = "true";
      const submitButton = f.querySelector('[type="submit"]');
      if (submitButton) submitButton.disabled = true;
      const product = listing(f.dataset.id),
        data = new FormData(f);
      const quantity = Number(data.get("quantity"));
      const delivery = String(data.get("delivery") || "");
      if (
        !product ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > (Number(product.quantity) || 1)
      )
        throw new Error(t("จำนวนสินค้าไม่ถูกต้อง"));
      if (!["นัดรับ", "จัดส่ง"].includes(delivery))
        throw new Error(t("กรุณาเลือกวิธีรับสินค้า"));
      const shippingFee =
        delivery === "จัดส่ง" ? Number(product.deliveryFee) || 0 : 0;
      const amountSatang = Number(product.price) * quantity + shippingFee;
      if (!Number.isSafeInteger(amountSatang) || amountSatang < 0)
        throw new Error(t("ยอดสั่งซื้อไม่ถูกต้อง"));
      const createdAt = Date.now(),
        expiresAt = createdAt + 8 * 60 * 60 * 1000;
      const orderNumber = f.dataset.orderNumber;
      let orderId = "";
      if (supabaseConfigured) {
        const savedOrder = await createSupabaseSecondhandOrder(
          product,
          state.user,
          quantity,
          delivery,
        );
        orderId = savedOrder.id;
      } else {
        state.secondhandOrders ??= [];
        orderId = crypto.randomUUID();
        state.secondhandOrders.unshift({
          id: orderId,
          orderNumber,
          listingId: product.id,
          buyerId: state.user.id,
          sellerId: product.sellerId,
          title: product.title,
          unitPrice: product.price,
          quantity,
          shippingFee,
          total: amountSatang,
          delivery,
          status: "pending_payment",
          createdAt: new Date(createdAt).toISOString(),
          expiresAt: new Date(expiresAt).toISOString(),
        });
        save();
      }
      sessionStorage.setItem(
        "harnkhong-secondhand-pending",
        JSON.stringify({
          orderId,
          orderNumber,
          reference: f.dataset.reference,
          listingId: product.id,
          title: product.title,
          image: product.images?.[0] || product.image || "",
          condition: product.condition || "",
          description: product.description || "",
          unitPrice: Number(product.price),
          quantity,
          shippingFee,
          total: amountSatang,
          delivery,
          expiresAt,
        }),
      );
      f.dataset.submitted = "true";
      go(`/checkout/secondhand/${encodeURIComponent(product.id)}/pending`);
    } catch (error) {
      f.dataset.submitting = "false";
      const submitButton = f.querySelector('[type="submit"]');
      if (submitButton) submitButton.disabled = false;
      alertError(errorMessage(error));
    }
    return;
  }
  if (f.id === "transfer-group-form") {
    e.preventDefault();
    try {
      const id = f.dataset.id,
        memberId = new FormData(f).get("memberId"),
        g = group(id),
        dialog = f.closest("dialog");
      if (
        !g ||
        g.ownerId !== state.user?.id ||
        !g.members.includes(memberId) ||
        memberId === state.user.id
      )
        throw new Error(t("โอนหัวหน้ากลุ่มไม่ได้"));
      if (supabaseConfigured) {
        await transferSupabaseGroup(id, memberId);
        if (!(await refreshSupabaseGroups(actionSession))) return;
      } else updateGroup(transferOwner(g, state.user.id, memberId));
      dialog?.close();
      render();
      alertMessage(t("โอนหัวหน้ากลุ่มแล้ว"));
    } catch (err) {
      if (supabaseConfigured) {
        if (actionSession !== activeSupabaseSession) return;
        try {
          await refreshSupabaseGroups(actionSession);
        } catch {
          /* Keep the explicit mutation error visible. */
        }
      }
      alertError(
        supabaseConfigured ? authErrorMessage(err) : errorMessage(err),
      );
    }
    return;
  }
});
document.addEventListener("input", (e) => {
  const range = e.target.closest?.("[data-payday-range]");
  if (range) {
    const number = range.closest(".payday-control")?.querySelector("[data-payday-number]");
    if (number && number.value !== range.value) {
      number.value = range.value;
      number.dispatchEvent(new Event("input", { bubbles: true }));
      number.dispatchEvent(new Event("change", { bubbles: true }));
    }
    return;
  }
  const number = e.target.closest?.("[data-payday-number]");
  if (number) {
    const day = Number(number.value);
    const slider = number.closest(".payday-control")?.querySelector("[data-payday-range]");
    if (slider && Number.isInteger(day) && day >= 1 && day <= 28) slider.value = String(day);
  }
});
document.addEventListener("change", (e) => {
  const number = e.target.closest?.("[data-payday-number]");
  if (!number || number.value === "") return;
  const day = Math.min(28, Math.max(1, Math.round(Number(number.value) || 1)));
  if (String(day) !== number.value) {
    number.value = String(day);
    const slider = number.closest(".payday-control")?.querySelector("[data-payday-range]");
    if (slider) slider.value = String(day);
  }
});
document.addEventListener("input", (e) => requestMarketplace.onInput(e));
document.addEventListener("input", (e) => {
  if (e.target?.matches?.("[data-chat-search]")) {
    const query = e.target.value.trim().toLocaleLowerCase();
    const list = e.target.closest(".chat-sidebar")?.querySelector(".chat-list-scroll");
    const entries = [...(list?.querySelectorAll(".chat-entry") || [])];
    let visibleCount = 0;
    entries.forEach((entry) => {
      const matches = !query || entry.textContent.toLocaleLowerCase().includes(query);
      entry.hidden = !matches;
      if (matches) visibleCount += 1;
    });
    const empty = list?.querySelector(".chat-search-empty");
    if (empty) empty.hidden = !query || visibleCount > 0;
  }
  if (
    e.target &&
    e.target.classList &&
    e.target.classList.contains("input-error")
  ) {
    clearFieldError(e.target);
  }
});
document.addEventListener("submit", async (e) => {
  const f = e.target,
    actionSession = activeSupabaseSession;
  if (f.id === "app-problem-form") {
    e.preventDefault();
    const d = new FormData(f);
    const topic = String(d.get("topic") || "อื่น ๆ");
    const message = String(d.get("message") || "").trim();
    if (message.length < 5) {
      alertError(t("กรุณาเล่ารายละเอียดอย่างน้อย 5 ตัวอักษร"));
      return;
    }
    const submit = f.querySelector('[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      if (supabaseConfigured) await submitSupabaseAppProblem(topic, message);
      f.closest("dialog")?.close();
      alertMessage(supabaseConfigured ? t("ส่งรายงานแล้ว ทีมงานจะตรวจสอบและติดต่อกลับ") : t("ส่งรายงานแล้ว (เดโม)"));
    } catch (err) {
      const msg = String(err?.message || "");
      alertError(msg.includes("too_many_reports") ? t("วันนี้คุณส่งรายงานครบ 10 ครั้งแล้ว ลองใหม่พรุ่งนี้")
        : msg.includes("submit_app_problem_report") || err?.code === "PGRST202" ? t("ระบบรายงานปัญหายังไม่พร้อม กรุณาลองใหม่ภายหลัง")
        : authErrorMessage(err));
      if (submit) submit.disabled = false;
    }
    return;
  }
  if (f.id === "problem-form") {
    e.preventDefault();
    const d = new FormData(f);
    const reason = [d.get("reasonType"), String(d.get("reasonDetail") || "").trim()].filter(Boolean).join(" · ");
    const id = f.dataset.id, cycleNumber = f.dataset.cycle ? Number(f.dataset.cycle) : null, submit = f.querySelector('[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      const current = group(id);
      if (!current || !current.members.includes(state.user?.id) || current.ownerId === state.user.id)
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      if (saleMode(current)) {
        const order = current.saleOrders?.[state.user.id] || {};
        updateGroup({ ...current, saleOrders: { ...current.saleOrders, [state.user.id]: { ...order, dispute: { status: "open", reason, created_at: new Date().toISOString() } } } });
        notice(t("ผู้ซื้อแจ้งปัญหา"), t("{name} แจ้งปัญหาคำสั่งซื้อ “{title}”: {reason}", { name: state.user.name, title: current.name, reason }), `/groups/${id}`, current.ownerId);
      } else {
        if (!supabaseConfigured) throw new Error(t("ใช้ได้เมื่อเชื่อมต่อระบบชำระเงินจริง"));
        const photo = f.querySelector("[data-problem-photo]")?.files?.[0];
        await reportSupabaseProblem(id, cycleNumber, reason, photo ? await compressSlipImage(photo) : null, state.user.id);
        if (!(await refreshSupabaseGroups(actionSession))) return;
      }
      f.closest("dialog")?.close();
      render();
      alertMessage(t("ส่งเรื่องแล้ว ตัวกลางพักเงินไว้และทีมงานจะติดต่อกลับ"));
    } catch (err) {
      submit.disabled = false;
      const message = String(err?.message || "");
      alertError(message.includes("already_received") ? t("ยืนยันรับของไปแล้ว แจ้งปัญหาไม่ได้ ติดต่อทีมงานผ่านแชทแทน")
        : message.includes("problem_already_reported") ? t("คุณแจ้งปัญหานี้ไปแล้ว ทีมงานกำลังตรวจสอบ")
        : supabaseConfigured ? authErrorMessage(err) : errorMessage(err));
    }
    return;
  }
  if (
    ["mockup-login-form", "mockup-signup-form", "mockup-address-form", "mockup-reset-password-form"].includes(
      f.id,
    )
  ) {
    e.preventDefault();
    clearFormErrors(f);
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    try {
      if (f.id === "mockup-login-form") {
        const emailEl = document.getElementById("mockup-login-email");
        const pwEl = document.getElementById("mockup-login-pw");
        const email = emailEl ? emailEl.value.trim() : "";
        const password = pwEl ? pwEl.value : "";
        let firstError = null;
        if (!email) {
          setFieldError(emailEl, t("กรุณากรอกอีเมล"));
          firstError = firstError || emailEl;
        } else if (!emailPattern.test(email) || email.length > 254) {
          setFieldError(
            emailEl,
            t("รูปแบบอีเมลไม่ถูกต้อง เช่น name@example.com"),
          );
          firstError = firstError || emailEl;
        }
        if (!password) {
          setFieldError(pwEl, t("กรุณากรอกรหัสผ่าน"));
          firstError = firstError || pwEl;
        }
        if (firstError) {
          firstError.focus();
          return;
        }
        if (supabaseConfigured) {
          const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (error) throw error;
          await syncSupabaseSession(data.session);
        } else {
          const user = demoAccount(state.profiles, email);
          finishAuth(user);
        }
      } else if (f.id === "mockup-reset-password-form") {
        const passwordEl = document.getElementById("mockup-reset-password");
        const confirmEl = document.getElementById("mockup-reset-password-confirm");
        const password = String(passwordEl?.value || "");
        const confirm = String(confirmEl?.value || "");
        let firstError = null;
        if (password.length < 8) {
          setFieldError(passwordEl, t("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร"));
          firstError = passwordEl;
        }
        if (!confirm) {
          setFieldError(confirmEl, t("กรุณายืนยันรหัสผ่านใหม่"));
          firstError = firstError || confirmEl;
        } else if (password !== confirm) {
          setFieldError(confirmEl, t("รหัสผ่านไม่ตรงกัน"));
          firstError = firstError || confirmEl;
        }
        if (firstError) {
          firstError.focus();
          return;
        }
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        passwordRecoveryPending = false;
        authModalActive = false;
        mockupCurrentStep = 1;
        await syncSupabaseSession(activeSupabaseSession);
        alertMessage(t("ตั้งรหัสผ่านใหม่แล้ว ตอนนี้เข้าได้ทั้งอีเมลและ Google"));
      } else if (f.id === "mockup-signup-form") {
        const nameEl = document.getElementById("mockup-signup-name");
        const emailEl = document.getElementById("mockup-signup-email");
        const pwEl = document.getElementById("mockup-signup-pw");
        const confirmEl = document.getElementById("mockup-signup-confirm-pw");
        const name = nameEl ? nameEl.value.trim() : "";
        const email = emailEl ? emailEl.value.trim() : "";
        const password = pwEl ? pwEl.value : "";
        const confirm = confirmEl ? confirmEl.value : "";
        let firstError = null;
        if (!name) {
          setFieldError(nameEl, t("กรุณากรอกชื่อ"));
          firstError = firstError || nameEl;
        }
        if (!email) {
          setFieldError(emailEl, t("กรุณากรอกอีเมล"));
          firstError = firstError || emailEl;
        } else if (!emailPattern.test(email) || email.length > 254) {
          setFieldError(
            emailEl,
            t("รูปแบบอีเมลไม่ถูกต้อง เช่น name@example.com"),
          );
          firstError = firstError || emailEl;
        }
        if (!password) {
          setFieldError(pwEl, t("กรุณากรอกรหัสผ่าน"));
          firstError = firstError || pwEl;
        } else if (password.length < 4) {
          setFieldError(pwEl, t("รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร"));
          firstError = firstError || pwEl;
        }
        if (!confirm) {
          setFieldError(confirmEl, t("กรุณายืนยันรหัสผ่าน"));
          firstError = firstError || confirmEl;
        } else if (password !== confirm) {
          setFieldError(confirmEl, t("รหัสผ่านไม่ตรงกัน"));
          firstError = firstError || confirmEl;
        }
        if (firstError) {
          firstError.focus();
          return;
        }
        if (supabaseConfigured) {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { display_name: name },
              emailRedirectTo: location.href,
            },
          });
          if (error) throw error;
          if (!data.session) {
            authModalActive = false;
            mockupCurrentStep = 1;
            render();
            alertMessage(t("ตรวจอีเมลเพื่อยืนยันบัญชีก่อนเข้าสู่ระบบ"));
            return;
          }
          await syncSupabaseSession(data.session);
        } else {
          finishAuth(demoAccount(state.profiles, email, name));
        }
      } else if (f.id === "mockup-address-form") {
        const requiredFields = [
          ["house-no", t("กรุณากรอกข้อมูลนี้")],
          ["province", t("กรุณากรอกข้อมูลนี้")],
          ["district", t("กรุณากรอกข้อมูลนี้")],
          ["subdistrict", t("กรุณากรอกข้อมูลนี้")],
          ["postal-code", t("กรุณากรอกข้อมูลนี้")],
          ["phone", t("กรุณากรอกข้อมูลนี้")],
        ];
        let firstError = null;
        for (const [fieldId, msg] of requiredFields) {
          const el = document.getElementById("mockup-" + fieldId);
          if (el) {
            const val = el.value.trim();
            if (!val) {
              setFieldError(el, msg);
              firstError = firstError || el;
            } else if (fieldId === "postal-code" && !/^[0-9]{5}$/.test(val)) {
              setFieldError(el, t("รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก"));
              firstError = firstError || el;
            } else if (fieldId === "phone" && !/^[0-9 -]{9,12}$/.test(val)) {
              setFieldError(el, t("กรุณากรอกเบอร์มือถือที่ถูกต้อง"));
              firstError = firstError || el;
            }
          }
        }
        if (firstError) {
          firstError.focus();
          return;
        }
        if (supabaseConfigured) {
          if (!state.user?.id)
            throw Object.assign(new Error(), { code: "orderUnauthorized" });
          const address = Object.fromEntries(
            [
              "house-no",
              "village-no",
              "province",
              "district",
              "subdistrict",
              "alley",
              "road",
              "postal-code",
              "phone",
            ].map((key) => [
              key.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()),
              document.getElementById("mockup-" + key).value.trim(),
            ]),
          );
          await saveAuthenticatedAddress(state.user.id, address);
          finishAuth({ ...state.user, address });
        } else {
          if (!tempSignupData.email) {
            setMockupStep(2, f);
            return;
          }
          const address = Object.fromEntries(
            [
              "id-card",
              "house-no",
              "village-no",
              "province",
              "district",
              "subdistrict",
              "alley",
              "road",
              "postal-code",
              "phone",
            ].map((key) => [
              key.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()),
              document.getElementById("mockup-" + key).value.trim(),
            ]),
          );
          finishAuth({ ...tempSignupData, address });
        }
      }
    } catch (err) {
      if (
        err?.code === "prototypeInvalidEmail" ||
        err?.message?.includes("InvalidEmail")
      ) {
        const emailEl = f.querySelector('input[type="email"]');
        if (emailEl) {
          setFieldError(
            emailEl,
            t("รูปแบบอีเมลไม่ถูกต้อง เช่น name@example.com"),
          );
          emailEl.focus();
          return;
        }
      } else if (
        err?.code === "authPasswordMismatch" ||
        err?.message?.includes("รหัสผ่านไม่ตรงกัน")
      ) {
        const confirmEl = f.querySelector("#mockup-signup-confirm-pw");
        if (confirmEl) {
          setFieldError(confirmEl, t("รหัสผ่านไม่ตรงกัน"));
          confirmEl.focus();
          return;
        }
      }
      alertError(
        supabaseConfigured ? authErrorMessage(err) : storageError(err),
      );
    }
  } else if (f.id === "payout-account-form") {
    e.preventDefault();
    if (!state.user) throw Object.assign(new Error(), { code: "orderUnauthorized" });
    const d = new FormData(f),
      method = d.get("method") === "bank" ? "bank" : "promptpay",
      digits = (value) => String(value || "").replace(/[^0-9]/g, ""),
      account = {
        method,
        accountName: String(d.get("accountName") || "").trim(),
        promptpayId: method === "promptpay" ? digits(d.get("promptpayId")) : "",
        bankName: method === "bank" ? String(d.get("bankName") || "") : "",
        accountNumber: method === "bank" ? digits(d.get("accountNumber")) : "",
      };
    try {
      if (account.accountName.length < 2) throw new Error(t("กรุณากรอกชื่อบัญชี"));
      if (method === "promptpay" && !/^(0\d{9}|\d{13})$/.test(account.promptpayId))
        throw new Error(t("PromptPay ต้องเป็นเบอร์มือถือ 10 หลัก หรือเลขบัตรประชาชน 13 หลัก"));
      if (method === "bank" && !/^\d{10,15}$/.test(account.accountNumber))
        throw new Error(t("เลขบัญชีต้องเป็นตัวเลข 10–15 หลัก"));
      const qrFile = myPayoutQrDraft()?.file || null,
        removeQr = !qrFile && d.get("removeQr") === "on";
      if (qrFile && (!PAYOUT_QR_TYPES.includes(qrFile.type) || qrFile.size > PAYOUT_QR_MAX_BYTES))
        throw new Error(t("กรุณาเลือกไฟล์ JPG, PNG หรือ WebP ขนาดไม่เกิน 5 MB"));
      if (supabaseConfigured) {
        await saveSupabasePayoutAccount(account);
        if (qrFile || removeQr) {
          try {
            await saveSupabasePayoutQr(state.user.id, qrFile);
          } catch (err) {
            state.remotePayoutAccount = await loadSupabasePayoutAccount(state.user.id);
            render();
            const missing = err?.code === "PGRST202" || String(err?.message || "").includes("set_my_payout_qr") || /bucket not found/i.test(String(err?.message || ""));
            alertError(missing ? t("บันทึกบัญชีแล้ว แต่ฐานข้อมูลยังไม่รองรับ QR กรุณารัน migration 20261120200000_payout_account_qr.sql") : t("บันทึกบัญชีแล้ว แต่แนบ QR ไม่สำเร็จ กรุณาลองใหม่"));
            return;
          }
        }
        state.remotePayoutAccount = await loadSupabasePayoutAccount(state.user.id);
      } else {
        const previous = state.payoutAccounts?.[state.user.id] || {};
        const qrData = qrFile ? await readFileAsDataUrl(qrFile) : removeQr ? null : previous.qr_data || null;
        save({
          ...state,
          payoutAccounts: {
            ...(state.payoutAccounts || {}),
            [state.user.id]: { method, promptpay_id: account.promptpayId || null, bank_name: account.bankName || null, account_number: account.accountNumber || null, account_name: account.accountName, qr_data: qrData, updated_at: new Date().toISOString() },
          },
        });
      }
      clearPayoutQrDraft();
      render();
      alertMessage(t("บันทึกบัญชีรับเงินแล้ว"));
    } catch (err) {
      alertError(supabaseConfigured ? authErrorMessage(err) : errorMessage(err));
    }
  } else if (f.id === "profile-form") {
    e.preventDefault();
    try {
      if (avatarLoading) throw Error(t("กำลังเตรียมรูป กรุณารอสักครู่"));
      const d = new FormData(f);
      if (supabaseConfigured) {
        const name = String(d.get("name") || "").trim(),
          bio = String(d.get("bio") || "").trim();
        if (!name || name.length > 70 || bio.length > 160)
          throw Object.assign(new Error(), { code: "prototypeInvalidProfile" });
        const userId = state.user.id;
        let avatarPath = state.user.avatar || null;
        let uploadedAvatarPath = null;
        if (isLocalImage(profileAvatar)) {
          const blob = await (await fetch(profileAvatar)).blob();
          uploadedAvatarPath = `${userId}/${crypto.randomUUID()}.jpg`;
          const { error: uploadError } = await supabase.storage
            .from("avatars")
            .upload(uploadedAvatarPath, blob, {
              cacheControl: "3600",
              contentType: "image/jpeg",
              upsert: false,
            });
          if (uploadError) throw uploadError;
          avatarPath = uploadedAvatarPath;
        } else if (!profileAvatar) {
          avatarPath = null;
        }
        const { data: profile, error } = await supabase
          .from("profiles")
          .update({ display_name: name, bio, avatar_url: avatarPath })
          .eq("id", userId)
          .select("display_name,bio,avatar_url")
          .single();
        if (error) {
          if (uploadedAvatarPath)
            await supabase.storage.from("avatars").remove([uploadedAvatarPath]);
          throw error;
        }
        if (state.user?.id !== userId) return;
        const oldAvatarPath = state.user.avatar;
        state = {
          ...state,
          user: {
            ...state.user,
            name: profile.display_name,
            bio: profile.bio,
            avatar: profile.avatar_url || "",
          },
        };
        if (
          oldAvatarPath &&
          oldAvatarPath !== profile.avatar_url &&
          oldAvatarPath.startsWith(`${userId}/`)
        )
          await supabase.storage.from("avatars").remove([oldAvatarPath]);
        render();
        alertMessage(t("บันทึกโปรไฟล์แล้ว"));
        return;
      }
      const user = editProfile(state.user, {
        name: d.get("name"),
        email: d.get("email"),
        bio: d.get("bio"),
        avatar: profileAvatar,
      });
      if (
        user.email &&
        Object.values(state.profiles || {}).some(
          (profile) =>
            profile.id !== user.id &&
            profile.email?.toLowerCase() === user.email,
        )
      )
        throw Error(t("อีเมลนี้ใช้กับบัญชีเดโมอื่นแล้ว"));
      save({
        ...state,
        user,
        profiles: { ...state.profiles, [user.id]: user },
      });
      render();
      alertMessage(t("บันทึกโปรไฟล์แล้ว"));
    } catch (err) {
      alertError(storageError(err));
    }
  } else if (f.id === "secondhand-search-form") {
    e.preventDefault();
    const data = new FormData(f),
      params = new URLSearchParams();
    const query = String(data.get("q") || "").trim(),
      category = String(data.get("category") || "ทั้งหมด");
    if (query) params.set("q", query);
    if (category !== "ทั้งหมด") params.set("category", category);
    const search = params.toString();
    go(`/marketplace/secondhand${search ? `?${search}` : ""}`);
  } else if (f.id === "deal-search-form") {
    e.preventDefault();
    const typed = new FormData(f).get("q");
    const query = cleanQuery(typed);
    if (openPastedGroupLink(typed)) askDraft = "";
    else if (parseStoreLink(query)) createFromStoreLink(parseStoreLink(query).url);
    else if (query) {
      askDraft = "";
      go(`${askAi ? "/deals" : "/explore"}?q=${encodeURIComponent(query)}`);
    } else f.querySelector('[name="q"]').focus();
  } else if (f.id === "deal-chat-form") {
    e.preventDefault();
    const text = String(new FormData(f).get("q") || "").trim();
    if (text) {
      f.reset();
      f.elements.q.value = dealDraft = "";
      sendDealMessage(text);
    }
    f.isConnected && f.elements.q.focus();
  } else if (f.id === "search-form") {
    e.preventDefault();
    if (!openPastedGroupLink(new FormData(f).get("q"))) {
      const data = new FormData(f),
        category = data.get("category");
      go(
        "/explore?q=" +
          encodeURIComponent(String(data.get("q") || "").trim()) +
          (category ? "&category=" + encodeURIComponent(category) : ""),
      );
    }
  } else if (f.id === "create-form") {
    e.preventDefault();
    try {
      const d = new FormData(f);
      if (createGroupStep !== 3) {
        if (!validateCreatePanel(1)) return updateCreateStep(1);
        if (!validateCreatePanel(2)) return updateCreateStep(2);
        updateCreateStep(3);
        return;
      }
      if (!validateCreatePanel(1)) return updateCreateStep(1);
      if (!validateCreatePanel(2)) return updateCreateStep(2);
      if (imagesLoading) throw Error(t("กำลังเตรียมรูป กรุณารอสักครู่"));
      if (!groupImages.length) {
        updateCreateStep(1);
        alertWarning(t("เพิ่มรูปสินค้าอย่างน้อย 1 รูป"));
        f.querySelector("#group-images")?.focus();
        return;
      }
      if (!state.user)
        throw Object.assign(new Error(), { code: "orderUnauthorized" });
      const categories = [...new Set(getCreateCategoryValues(f))];
      if (!categories.length) throw new Error(t("เลือกอย่างน้อย 1 หมวดหมู่"));
      if (categories.some((category) => category.length > 60))
        throw new Error(t("ชื่อหมวดหมู่ต้องไม่เกิน 60 ตัวอักษร"));
      const productType = d.get("productType") === "digital" ? "digital" : "physical";
      const requestId = String(d.get("requestId") || crypto.randomUUID());
      const productId = `custom-${requestId}`;
      const category = categories[0] === "อื่น ๆ (ระบุชื่อเอง)"
        ? String(d.get("otherCategory") || "").trim()
        : categories[0];
      const productDetails = {
        type: productType,
        url: String(d.get("productUrl") || "").trim(),
        platform: String(d.get("digitalPlatform") || ""),
        serviceType: String(d.get("digitalService") || ""),
        duration: String(d.get("usageDuration") || "").trim(),
        sharedSeats: Number(d.get("sharedSeats") || 0),
        sharingConditions: String(d.get("sharingConditions") || "").trim(),
      };
      const product = {
        id: productId,
        sellerId: state.user.id,
        sellerName: state.user.name,
        title: String(d.get("productTitle") || "").trim(),
        category,
        kind: productType === "digital" ? "บริการ" : "สินค้า",
        price: parseBaht(d.get(d.get("listingKind") === "sale" ? "salePrice" : "product")),
        art: "custom",
        mark: productType === "digital" ? "" : "หาร",
        description: String(d.get("productDescription") || "").trim(),
        terms: productType === "digital"
          ? `${productDetails.platform} · ${productDetails.serviceType} · ${productDetails.duration}${productDetails.sharingConditions ? ` · ${productDetails.sharingConditions}` : ""}`
          : "",
        images: [...groupImages],
        productDetails,
      };
      const visibilityMode = String(d.get("visibilityMode") || "public");
      const visibility = visibilityMode === "public" ? "public" : "link";
      const groupDetails = {
        minimumMembers: Number(d.get("minimumMembers")),
        closesAt: String(d.get("closesAt") || ""),
        memberNote: String(d.get("memberNote") || "").trim(),
        visibilityMode,
        product: productDetails,
        shippingTotal: productType === "physical" ? parseBaht(d.get("shippingTotal") || "0") : 0,
        deliveryMethod: productType === "digital" ? "digital" : String(d.get("deliveryMethod") || "ship_to_owner"),
        pickupLocation: String(d.get("pickupLocation") || "").trim(),
        digitalHandoff: String(d.get("digitalHandoff") || "").trim(),
      };
      const billing = d.get("billing") === "monthly" ? "monthly" : "one_time";
      const payDay = billing === "monthly" ? Number(d.get("payDay")) : null;
      if (billing === "monthly") {
        if (!(Number.isInteger(payDay) && payDay >= 1 && payDay <= 28)) throw new Error(t("กรุณาเลือกวันที่ต้องจ่ายทุกเดือน (1–28)"));
        delete groupDetails.closesAt;
      }
      if (!supabaseConfigured) {
        const plan = effectivePlan(state.subscriptions?.[state.user.id]);
        // Seeded demo groups do not count; only groups this person opened with the form.
        const open = state.groups.filter((g) => g.openedWithForm && g.ownerId === state.user.id && g.status !== "cancelled" && !g.closedAt).length;
        if (open >= groupLimit(state.subscriptions?.[state.user.id]))
          throw new Error(plan === "plus" ? t("เปิดกลุ่มได้สูงสุด 5 กลุ่มในแพ็กเกจ Plus") : t("แพ็กเกจ Free เปิดกลุ่มได้ 2 กลุ่ม อัปเกรดเป็น Plus เพื่อเปิดได้ 5 กลุ่ม"));
      }
      if (supabaseConfigured) {
        const groupId = await createSupabaseGroup({
          product,
          details: { ...groupDetails, billing, ...(payDay ? { payDay } : {}) },
          name: d.get("name"),
          categories,
          images: groupImages,
          visibility,
          capacity: Number(d.get("capacity")),
          price: product.price,
          delivery: formCosts(d).delivery,
          requestId,
        });
        if (!(await refreshSupabaseGroups(actionSession))) return;
        groupImages = [];
        selectedCreateCategories = [];
        createGroupStep = 1;
        go(`/groups/${groupId}`);
        alertMessage(t("สร้างกลุ่มแล้ว"));
        return;
      }
      const g = createGroup({
        id: "g" + Date.now(),
        listingId: productId,
        name: d.get("name"),
        ownerId: state.user.id,
        visibility,
        capacity: Number(d.get("capacity")),
        costs: formCosts(d),
        billing,
        payDay,
        ...(d.get("listingKind") === "sale"
          ? { sale: { price: parseBaht(d.get("salePrice")), stock: Number(d.get("stock")), delivery: parseBaht(d.get("saleDelivery") || "0") } }
          : {}),
      });
      const groupCategories = categories.includes("อื่น ๆ (ระบุชื่อเอง)")
        ? [...categories.filter((item) => item !== "อื่น ๆ (ระบุชื่อเอง)"), category]
        : categories;
      g.category = groupCategories[0];
      g.categories = groupCategories;
      g.images = [...groupImages];
      g.openedWithForm = true;
      Object.assign(g, groupDetails);
      const notification = {
        id: crypto.randomUUID(),
        recipient: state.user.id,
        title: t("สร้างกลุ่มแล้ว"),
        body: t("ชวนสมาชิกเข้าร่วมเพื่อเริ่มหารค่าใช้จ่าย"),
        href: `/groups/${g.id}`,
        read: false,
        at: new Date().toISOString(),
      };
      save({
        ...state,
        customListings: [product, ...(state.customListings || [])],
        groups: [g, ...state.groups],
        notifications: [notification, ...state.notifications],
      });
      groupImages = [];
      selectedCreateCategories = [];
      createGroupStep = 1;

      go(`/groups/${g.id}`);
      alertMessage(t("สร้างกลุ่มแล้ว"));
    } catch (err) {
      const errorBox = f.querySelector("#create-error");
      const message = supabaseConfigured ? authErrorMessage(err) : storageError(err);
      if (errorBox && createGroupStep === 3) {
        errorBox.textContent = message;
        errorBox.hidden = false;
      }
      alertError(message);
    }
  } else if (f.id === "group-chat-form") {
    e.preventDefault();
    const id = f.dataset.id,
      body = (new FormData(f).get("body") || "").trim();
    if (!body) return;
    try {
      const myMsg = await sendGroupMessage(id, state.user, body);
      const current = supabaseConfigured
        ? groupMessageCache.get(id) || []
        : getGroupMessages(id);
      const next = [...current, myMsg];
      if (supabaseConfigured) groupMessageCache.set(id, next);
      else rememberGroupMessages(id, next);
      render();
    } catch (error) {
      alertError(
        supabaseConfigured ? authErrorMessage(error) : errorMessage(error),
      );
    }
  } else if (f.id === "chat-form") {
    e.preventDefault();
    const id = f.dataset.id,
      body = new FormData(f).get("body").trim();
    if (!body) return;
    if (f.dataset.marketplace === "true") {
      try {
        if (f.dataset.conversation && supabaseConfigured) {
          const message = await sendSecondhandMessage(
            f.dataset.conversation,
            state.user,
            body,
          );
          const cacheKey = secondhandChatCacheKey(f.dataset.conversation);
          secondhandChatMessages.set(cacheKey, [
            ...(secondhandChatMessages.get(cacheKey) || []),
            message,
          ]);
        } else {
          state.conversations[id] ??= [];
          state.conversations[id].push({
            from: "me",
            body,
            at: new Date().toISOString(),
          });
          state.conversations[id].push({
            from: "seller",
            body: t(
              "ขอบคุณที่ติดต่อค่ะ นี่คือคำตอบจำลอง กรุณาตรวจสอบรายละเอียดสินค้าก่อนตกลงจริง",
            ),
            at: new Date().toISOString(),
          });
          save();
        }
        render();
      } catch (error) {
        alertError(
          supabaseConfigured ? authErrorMessage(error) : errorMessage(error),
        );
      }
      return;
    }
    state.conversations[id] ??= [];
    state.conversations[id].push({
      from: "me",
      body,
      at: new Date().toISOString(),
    });
    state.conversations[id].push({
      from: "seller",
      body: t(
        "ขอบคุณที่ติดต่อค่ะ นี่คือคำตอบจำลอง กรุณาตรวจสอบรายละเอียดสินค้าก่อนตกลงจริง",
      ),
      at: new Date().toISOString(),
    });
    save();
    notice(
      t("ผู้ขายตอบข้อความ"),
      t("มีข้อความตอบกลับจำลองจาก {name}", { name: seller(id).name }),
      `/chat/${id}`,
    );
    render();
  } else if (
    ["order-form", "shipment-form", "dispute-form", "resolution-form"].includes(
      f.id,
    )
  ) {
    e.preventDefault();
    try {
      const id = f.dataset.id,
        d = new FormData(f),
        current = orderFor(id);
      let next,
        feedback = t("บันทึกสถานะคำสั่งซื้อเดโมแล้ว");
      if (f.id === "order-form") {
        const g = group(id),
          options = { hours: Number(d.get("hours")) };
        if (!confirm(t("สร้างคำสั่งซื้อเดโมและล็อกสมาชิกกับยอดที่ยืนยันแล้ว?")))
          return;
        next = current
          ? activateOrder(current, g, listing(g.listingId), state.user, options)
          : createOrder(g, listing(g.listingId), state.user, options);
      } else if (f.id === "shipment-form") {
        next = updateShipment(current, state.user, {
          carrier: d.get("carrier"),
          trackingNumber: d.get("trackingNumber"),
          url: d.get("url"),
        });
      } else if (f.id === "dispute-form") {
        if (
          !confirm(
            t(
              "ยืนยันส่งรายงาน? คำสั่งซื้อจะหยุดรอแก้ไขข้อพิพาท และไม่มีการคืนเงินอัตโนมัติ",
            ),
          )
        )
          return;
        next = openDispute(current, state.user, {
          reason: d.get("reason"),
          description: d.get("description"),
          evidence: d.get("evidence"),
        });
        feedback = t("เปิดข้อพิพาทแล้ว คำสั่งซื้อหยุดรอการแก้ไข");
      } else {
        if (
          !confirm(t("ยืนยันเสนอผลลัพธ์? ต้องรอผู้รายงานยอมรับก่อนปิดเรื่อง"))
        )
          return;
        next = proposeResolution(current, state.user, f.dataset.dispute, {
          decision: d.get("decision"),
          note: d.get("note"),
        });
        feedback = t("เสนอผลลัพธ์แล้ว รอผู้รายงานยอมรับ");
      }
      orderChanged(next, feedback);
    } catch (err) {
      alertError(errorMessage(err));
    }
  } else if (f.id === "product-form") {
    e.preventDefault();
    try {
      const d = new FormData(f),
        delivery = d.get("delivery"),
        area = String(d.get("area") || "").trim(),
        contact = String(d.get("contact") || "").trim(),
        latitude = d.get("latitude"),
        longitude = d.get("longitude"),
        marketAddress = String(d.get("marketAddress") || "").trim();
      if (imagesLoading) throw Error(t("กำลังเตรียมรูป กรุณารอสักครู่"));
      if (!listingImages.length)
        throw Error(t("เพิ่มรูปสินค้าอย่างน้อย 1 รูป"));
      const coordinates =
        latitude && longitude
          ? { lat: Number(latitude), lng: Number(longitude) }
          : null;
      if (delivery !== "จัดส่ง" && !coordinates)
        throw Error(t("เลือกตำแหน่งตลาดบนแผนที่ก่อนลงประกาศ"));
      if (delivery !== "จัดส่ง" && !marketAddress)
        throw Error(t("กำลังตรวจสอบพิกัด รอสักครู่แล้วลองลงประกาศอีกครั้ง"));
      const quantity = Number(d.get("quantity") || 1);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 9999)
        throw Error(t("กรุณาระบุจำนวนสินค้า 1 ถึง 9999 ชิ้น"));
      const editingId = f.dataset.editingId || "";
      const p = {
        id: editingId || "p" + Date.now(),
        title: String(d.get("title") || "").trim(),
        category: d.get("category"),
        kind: "สินค้า",
        listingType: "secondhand",
        condition: d.get("condition"),
        quantity,
        delivery,
        deliveryFee:
          delivery !== "นัดรับ" ? parseBaht(d.get("deliveryFee") || "0") : 0,
        area,
        marketAddress,
        marketCoordinates: coordinates,
        contact,
        images: [...listingImages],
        price: parseBaht(d.get("price")),
        sellerId: sellerIdFor(state.user),
        art: "custom",
        mark: "มือ2",
        description: String(d.get("description") || "").trim(),
        terms: `${delivery}${area ? ` · ${area}` : ""}`,
      };
      p.existingImages = editingId
        ? JSON.parse(f.dataset.existingImages || "[]")
        : [];
      p.sellerId ||= state.user.id;
      if (
        !p.title ||
        !p.description ||
        !p.condition ||
        !p.contact ||
        (delivery !== "จัดส่ง" && !area)
      )
        throw Error(t("กรุณากรอกข้อมูลที่จำเป็นให้ครบ"));
      if (supabaseConfigured) {
        const savedListing = editingId
          ? await updateSupabaseSecondhandListing(editingId, p, state.user)
          : await createSupabaseSecondhandListing(p, state.user);
        state = {
          ...state,
          remoteListings: [
            savedListing,
            ...state.remoteListings.filter(
              (item) => item.id !== savedListing.id,
            ),
          ],
        };
      } else if (editingId) {
        save({
          ...state,
          customListings: state.customListings.map((item) =>
            item.id === editingId ? { ...item, ...p } : item,
          ),
        });
      } else save({ ...state, customListings: [p, ...state.customListings] });
      listingImages = [];
      listingMap?.remove();
      listingMap = null;
      listingMapMarker = null;
      listingMapReady = false;
      go(`/products/${p.id}`);
      alertMessage(t(editingId ? "บันทึกการแก้ไขแล้ว" : "ลงประกาศขายแล้ว"));
    } catch (err) {
      alertError(
        supabaseConfigured
          ? secondhandSaveErrorMessage(err)
          : storageError(err),
      );
    }
  }
});
document.addEventListener("input", (e) => {
  if (e.target.closest("#secondhand-checkout-form")) {
    const form = e.target.closest("#secondhand-checkout-form");
    updateSecondhandCheckoutSummary(form);
    void refreshSecondhandCheckoutQr(form);
  }
  if (
    e.target.name === "trackingNumber" &&
    e.target.closest("#shipment-form")
  ) {
    const form = e.target.closest("#shipment-form");
    const carrier = form?.querySelector('[name="carrier"]')?.value;
    const urlInput = form?.querySelector('[name="url"]');
    const tracking = e.target.value.trim();
    if (
      urlInput &&
      tracking &&
      (!urlInput.value || urlInput.dataset.autoFilled)
    ) {
      if (carrier === "Flash Express") {
        urlInput.value = `https://www.flashexpress.co.th/tracking/?se=${encodeURIComponent(tracking)}`;
        urlInput.dataset.autoFilled = "1";
      } else if (carrier === "Kerry Express") {
        urlInput.value = `https://th.kerryexpress.com/th/track/?track=${encodeURIComponent(tracking)}`;
        urlInput.dataset.autoFilled = "1";
      } else if (carrier === "ไปรษณีย์ไทย EMS") {
        urlInput.value = `https://track.thailandpost.co.th/?trackNumber=${encodeURIComponent(tracking)}`;
        urlInput.dataset.autoFilled = "1";
      } else if (carrier === "J&T Express") {
        urlInput.value = `https://www.jtexpress.co.th/index/query/gzquery.html?bills=${encodeURIComponent(tracking)}`;
        urlInput.dataset.autoFilled = "1";
      }
    }
  }
  if (e.target.closest("#create-form")) updatePreview();
  if (e.target.closest("#product-form")) updateListingPreview();
  if (
    e.target.name === "area" &&
    e.target.closest("#product-form") &&
    e.target.dataset.pinnedQuery !== e.target.value.trim()
  ) {
    const form = e.target.closest("form");
    form.querySelector('[name="latitude"]').value = "";
    form.querySelector('[name="longitude"]').value = "";
    form.querySelector('[name="marketAddress"]').value = "";
    listingMapMarker?.remove();
    listingMapMarker = null;
    const mapStatus = form.querySelector("#listing-map-status");
    if (mapStatus)
      mapStatus.textContent = t("กดค้นหาบนแผนที่เพื่อปักตำแหน่งของชื่อตลาดนี้");
    updateListingPreview();
  }
  if (e.target.name === "bio" && e.target.closest("#profile-form"))
    document.querySelector("#bio-counter").textContent =
      `${e.target.value.length} / 160`;
  if (e.target.id === "mockup-id-card") {
    let val = e.target.value.replace(/\D/g, "");
    if (val.length > 13) val = val.substring(0, 13);
    let f = "";
    if (val.length > 0) f += val.substring(0, 1);
    if (val.length > 1) f += "-" + val.substring(1, 5);
    if (val.length > 5) f += "-" + val.substring(5, 10);
    if (val.length > 10) f += "-" + val.substring(10, 12);
    if (val.length > 12) f += "-" + val.substring(12, 13);
    e.target.value = f;
  }
  if (e.target.id === "mockup-phone") {
    let val = e.target.value.replace(/\D/g, "");
    if (val.length > 10) val = val.substring(0, 10);
    let f = "";
    if (val.length > 0) f += val.substring(0, 3);
    if (val.length > 3) f += "-" + val.substring(3, 6);
    if (val.length > 6) f += "-" + val.substring(6, 10);
    e.target.value = f;
  }
});

function authErrorMessage(error) {
  const code = error?.code || "";
  const message = String(error?.message || "").toLowerCase();
  if (message.includes("cycle_started")) return t("เปลี่ยนวันจ่ายได้ก่อนเริ่มรอบแรกเท่านั้น");
  if (message.includes("invalid_pay_day")) return t("กรุณาเลือกวันที่ต้องจ่ายทุกเดือน (1–28)");
  if (code === "PGRST204" || code === "42703" || message.includes("column groups.details") || message.includes("column products.details"))
    return t("ฐานข้อมูลยังไม่รองรับข้อมูลกลุ่มใหม่ กรุณาติดตั้ง migration ล่าสุดแล้วโหลดหน้านี้ใหม่");
  if (error?.code === "secondhandListingDeleteNotAllowed")
    return t("ลบประกาศไม่สำเร็จ ตรวจสอบสิทธิ์ผู้ขายแล้วลองอีกครั้ง");
  if (message.includes("boosted_until"))
    return t(
      "ฟีเจอร์ Boost ยังไม่พร้อม กรุณารัน migration ตลาดมือสองล่าสุดของ Supabase",
    );
  if (
    message.includes("secondhand_conversations") ||
    message.includes("secondhand_messages") ||
    message.includes("secondhand_orders")
  )
    return t(
      "ฐานข้อมูลแชทหรือคำสั่งซื้อมือสองยังไม่พร้อม กรุณารัน migration ล่าสุดของ Supabase",
    );
  if (error?.code === "groupTotalMismatch")
    return t("ข้อมูลยอดจากฐานข้อมูลไม่ตรงกับสูตรแอป กรุณาติดต่อผู้ดูแล");
  if (
    code === "PGRST202" &&
    (message.includes("remove_group_member") ||
      message.includes("delete_group"))
  )
    return t(
      "ฐานข้อมูลยังไม่มีระบบจัดการห้อง กรุณารัน migration ล่าสุดของ Supabase",
    );
  if (message.includes("group_locked"))
    return t(
      "ฐานข้อมูลยังใช้กติกาเตะสมาชิกเวอร์ชันเก่า กรุณารัน migration ล่าสุดของ Supabase",
    );
  if (message.includes("member_has_paid"))
    return t("สมาชิกคนนี้จ่ายเงินเข้ากองกลางแล้ว เตะออกไม่ได้ ถ้าเป็นกลุ่มรายเดือน ให้กดจบกลุ่มหลังรอบนี้ก่อน หรือติดต่อแอดมินเพื่อคืนเงิน");
  if (message.includes("member_slip_pending"))
    return t("ยังเตะไม่ได้: สลิปของสมาชิกคนนี้กำลังรอแอดมินตรวจ");
  if (message.includes("member_not_received"))
    return t("ยังเตะไม่ได้: สมาชิกคนนี้จ่ายแล้วแต่ยังไม่ได้ยืนยันว่าได้รับหรือใช้งานได้");
  if (message.includes("group_closed"))
    return t("กลุ่มนี้ปิดแล้ว");
  if (
    error?.code === "groupHasMembers" ||
    message.includes("group_has_members")
  )
    return t("ลบห้องได้เฉพาะเมื่อไม่มีสมาชิกคนอื่นอยู่");
  if (
    error?.code === "groupTotalOutOfRange" ||
    message.includes("group_total_out_of_range")
  )
    return t("ยอดรวมเกินขอบเขตที่รองรับ");
  if (message.includes("invite_invalid"))
    return t("คำเชิญไม่ถูกต้องหรือหมดอายุ");
  if (message.includes("full_group")) return t("กลุ่มเต็มแล้ว");
  if (message.includes("invalid_promptpay")) return t("PromptPay ต้องเป็นเบอร์มือถือ 10 หลัก หรือเลขบัตรประชาชน 13 หลัก");
  if (message.includes("invalid_account_number")) return t("เลขบัญชีต้องเป็นตัวเลข 10–15 หลัก");
  if (message.includes("invalid_account_name")) return t("กรุณากรอกชื่อบัญชี");
  if (message.includes("set_my_payout_account") || message.includes("payout_accounts"))
    return t("ฐานข้อมูลยังไม่รองรับบัญชีรับเงิน กรุณารัน migration 20261120140000_owner_payout_accounts.sql");
  if (message.includes("promo_invalid")) return t("โค้ดไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง");
  if (message.includes("promo_already_used")) return t("คุณใช้โค้ดนี้ไปแล้ว");
  if (message.includes("promo_sold_out")) return t("โค้ดนี้ครบ 50 สิทธิ์แล้ว");
  if (message.includes("payment_not_verified")) return t("ยืนยันรับสินค้าได้หลังแอดมินตรวจการชำระของคุณแล้ว");
  if (message.includes("owner_receives_payout")) return t("เจ้าของกลุ่มไม่ต้องโอน ระบบจะโอนเงินจากสมาชิกให้หลังหักค่าคอม 2%");
  if (message.includes("group_limit_reached"))
    return t("คุณดูแลกลุ่มครบตามแพ็กเกจแล้ว (Free 2 กลุ่ม, Plus 5 กลุ่มพร้อมกัน) ปิดหรือลบกลุ่มที่จบแล้วเพื่อเปิดกลุ่มใหม่ได้");
  if (message.includes("already_confirmed")) return t("คุณยืนยันรอบนี้แล้ว");
  if (message.includes("not_in_cycle")) return t("คุณเริ่มจ่ายในรอบถัดไป");
  if (message.includes("stale_cycle")) return t("รอบเปลี่ยนแล้ว กรุณาโหลดข้อมูลล่าสุด");
  if (message.includes("cycle_started")) return t("กลุ่มเริ่มรอบไปแล้ว");
  if (message.includes("confirm_first")) return t("กรุณายืนยันยอดเดือนนี้ก่อนแจ้งโอน");
  if (message.includes("payment_pending")) return t("มีสลิปที่รอตรวจอยู่แล้ว");
  if (message.includes("already_member")) return t("คุณเป็นสมาชิกกลุ่มนี้แล้ว");
  if (message.includes("owner_must_transfer"))
    return t("หัวหน้ากลุ่มต้องโอนสิทธิ์ก่อนออก");
  if (message.includes("owner_only"))
    return t("เฉพาะหัวหน้ากลุ่มแก้ไขค่าใช้จ่ายได้");
  if (message.includes("stale_revision"))
    return t("ยอดมีการเปลี่ยน กรุณาโหลดข้อมูลล่าสุด");
  if (message.includes("failed to fetch") || message.includes("networkerror"))
    return t(
      "เชื่อมต่อ Supabase ไม่สำเร็จ กรุณาตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง",
    );
  if (code === "authPasswordMismatch")
    return t("รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน");
  if (code === "googleProviderDisabled")
    return t("ยังไม่ได้เปิดใช้ Google OAuth");
  if (
    code === "invalid_credentials" ||
    message.includes("invalid login credentials")
  )
    return t("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
  if (
    code === "user_already_exists" ||
    message.includes("user already registered")
  )
    return t("อีเมลนี้มีบัญชีแล้ว กรุณาเข้าสู่ระบบ");
  if (code === "email_not_confirmed" || message.includes("email not confirmed"))
    return t("กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ");
  if (code === "weak_password" || message.includes("password should be"))
    return t("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");
  if (error?.code === "orderUnauthorized") return t("orderUnauthorized");
  // Payment slips (group checkout, monthly cycles, Plus).
  if (code === "PGRST202" || message.includes("could not find the function"))
    return t("ฐานข้อมูลยังไม่มีฟังก์ชันที่ใช้ กรุณารัน migration ล่าสุดของ Supabase");
  if (message.includes("bucket not found"))
    return t("ยังไม่มีที่เก็บสลิปใน Supabase กรุณารัน migration ล่าสุด");
  if (message.includes("row-level security") || message.includes("row level security"))
    return t("ไม่มีสิทธิ์อัปโหลดสลิปของยอดรอบนี้ กรุณายืนยันยอดล่าสุดก่อนแล้วลองใหม่");
  if (message.includes("not_approved_group_member"))
    return t("กรุณายืนยันยอดรอบปัจจุบันก่อนแจ้งโอน");
  if (message.includes("invalid_transfer_time")) return t("กรุณาระบุวันและเวลาที่โอนให้ถูกต้อง");
  if (message.includes("payment_slip_missing") || message.includes("invalid_payment_slip_path"))
    return t("อัปโหลดสลิปไม่สำเร็จ กรุณาเลือกไฟล์ใหม่แล้วลองอีกครั้ง");
  if (message.includes("group_unavailable")) return t("ไม่พบกลุ่มนี้ หรือกลุ่มถูกยกเลิกแล้ว");
  if (message.includes("payload too large") || message.includes("maximum allowed size"))
    return t("ไฟล์ใหญ่เกินไป กรุณาใช้รูปไม่เกิน 8 MB");
  // Unknown: keep the real reason visible so it can be reported.
  const detail = [error?.code, error?.message].filter(Boolean).join(": ").slice(0, 160);
  return detail ? `${t("เกิดข้อผิดพลาด กรุณาลองใหม่")} (${detail})` : t("เกิดข้อผิดพลาด กรุณาลองใหม่");
}

function secondhandSaveErrorMessage(error) {
  const code = error?.code || "";
  const message = String(error?.message || "").toLowerCase();
  if (
    code === "PGRST205" ||
    message.includes("secondhand_listings") ||
    message.includes("bucket not found") ||
    message.includes("secondhand-listings")
  ) {
    return t(
      "ระบบฐานข้อมูลยังไม่ได้เปิดใช้การบันทึกตลาดมือสอง กรุณารัน migration ล่าสุดของ Supabase",
    );
  }
  if (message.includes("row-level security") || code === "42501")
    return t("ไม่มีสิทธิ์บันทึกประกาศ กรุณาเข้าสู่ระบบใหม่แล้วลองอีกครั้ง");
  return authErrorMessage(error);
}

async function fetchSupabaseState(authUser) {
  const inviteToken = new URLSearchParams(location.search).get("invite");
  const routeGroup = location.pathname.match(
    /^\/groups\/([^/]+)(?:\/join)?$/,
  )?.[1];
  const user = authUser ? await loadAuthenticatedUser(authUser) : null;
  let snapshot;
  try {
    snapshot = await loadSupabaseGroups();
    // Months roll over lazily: close ended cycles of my monthly groups, then reload once.
    const nowIso = new Date().toISOString();
    const due = authUser
      ? snapshot.groups.filter((g) => g.billing === "monthly" && g.members.includes(authUser.id) && currentCycle(g)?.end <= nowIso)
      : [];
    if (due.length) {
      await Promise.all(due.map((g) => syncSupabaseCycles(g.id)));
      snapshot = await loadSupabaseGroups();
    }
    // Older databases lack group_showcase; the folder then falls back to the groups loaded above.
    snapshot.showcase = await loadSupabaseGroupShowcase().catch(() => null);
    snapshot.subscription = authUser ? await loadSupabaseSubscription().catch(() => null) : null;
    snapshot.payoutAccount = authUser ? await loadSupabasePayoutAccount(authUser.id).catch(() => null) : null;
    [snapshot.announcements, snapshot.noteReads] = authUser
      ? await Promise.all([loadSupabaseAnnouncements().catch(() => []), loadSupabaseNoteReads().catch(() => [])])
      : [[], []];
    snapshot.adminPayments = authUser?.app_metadata?.role === "admin" ? await loadAdminPayments().catch(() => []) : [];
  } catch (error) {
    const loadError = new Error(error?.message || t("โหลดข้อมูลกลุ่มไม่สำเร็จ"), {
      cause: error,
    });
    loadError.name = error?.name || "GroupLoadError";
    loadError.code = error?.code;
    loadError.details = error?.details;
    loadError.hint = error?.hint;
    loadError.authenticatedUser = user;
    throw loadError;
  }
  // An invite only fills in a group this account cannot load yet. Its short copy has no rounds,
  // payments or shipping, so it must never replace the full group of someone who is already in.
  if (authUser && inviteToken && routeGroup && !snapshot.groups.some((g) => g.id === routeGroup)) {
    try {
      const invite = await resolveSupabaseInvite(
        routeGroup,
        inviteToken,
        authUser.id,
      );
      if (invite) {
        snapshot.groups = [
          invite.group,
          ...snapshot.groups,
        ];
        Object.assign(snapshot.names, invite.names);
      }
    } catch (error) {
      if (
        !String(error?.message || "")
          .toLowerCase()
          .includes("invite_invalid")
      )
        throw error;
    }
  }
  return { user, snapshot };
}

async function refreshSupabaseGroups(session = activeSupabaseSession) {
  if (!supabaseConfigured) return;
  if (session !== activeSupabaseSession) return;
  const snapshot = await syncSupabaseSession(session);
  if (groupsError) throw groupsError;
  return snapshot;
}

function beginSupabaseSession(session) {
  requestMarketplace.onSessionChange(session);
  authSessionSync.invalidate();
  activeSupabaseSession = session;
  if ((state.user?.id || null) !== (session?.user?.id || null)) {
    state = { ...state, user: null, groups: [], profiles: {} };
    secondhandConversationRows = [];
    secondhandConversationListLoadingFor = null;
    secondhandConversationListLoadedFor = null;
    tempSignupData = {};
    authModalActive = false;
    mockupCurrentStep = 1;
  }
  groupsLoading = true;
  groupsError = null;
  render();
}

if (supabaseConfigured) {
  authSessionSync = createAuthSessionSync({
    loadUser: fetchSupabaseState,
    applyUser: (result) => {
      state = {
        ...state,
        user: result.user,
        groups: result.snapshot.groups,
        profiles: result.snapshot.names,
        remoteListings: result.snapshot.listings,
        remoteSellers: result.snapshot.sellers,
        remoteSubscription: result.snapshot.subscription || null,
        remotePayoutAccount: result.snapshot.payoutAccount || null,
        remoteAnnouncements: result.snapshot.announcements || [],
        adminPayments: result.snapshot.adminPayments || [],
        remoteNoteReads: result.snapshot.noteReads || [],
        remoteGroupShowcase: result.snapshot.showcase || null,
      };
      groupsLoading = false;
      groupsError = null;
      if (passwordRecoveryPending) {
        passwordRecoveryPending = false;
        authModalActive = true;
        mockupCurrentStep = 4;
        render();
        return result.snapshot;
      }
      // Do not block digital/app-sharing users with a forced home address form on login.
      // Address can still be added anytime in /profile or when checking out shipped goods.
      if (
        result.user &&
        (["/login", "/register"].includes(location.pathname) ||
          (!location.pathname.startsWith("/admin") &&
            Boolean(sessionStorage.getItem("harn-return"))))
      )
        finishAuth(result.user);
      else {
        if (!result.user) {
          authModalActive = false;
          tempSignupData = {};
        }
        render();
      }
      return result.snapshot;
    },
    onError: (error) => {
      console.error("Unable to load Supabase groups", error);
      const authenticatedUser = error?.authenticatedUser || null;
      state = {
        ...state,
        user: authenticatedUser,
        groups: [],
        profiles: authenticatedUser
          ? {
              ...state.profiles,
              [authenticatedUser.id]: {
                id: authenticatedUser.id,
                name: authenticatedUser.name,
              },
            }
          : {},
      };
      groupsLoading = false;
      groupsError = error;
      render();
      alertError(authErrorMessage(error));
    },
  });
  syncSupabaseSession = (session) => {
    beginSupabaseSession(session);
    return authSessionSync.sync(session);
  };
}

if (typeof document !== "undefined") {
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mobileMenuOpen) {
      mobileMenuOpen = false;
      document.body.classList.remove("mobile-menu-open");
      render();
    }
  });
  window.addEventListener(
    "scroll",
    () => {
      const header = document.querySelector(".site-header");
      if (!header) return;
      header.classList.toggle("is-scrolled", window.scrollY > 10);
    },
    { passive: true },
  );
  window.addEventListener("popstate", render);
  // A Home Screen app can stay open for days without a reload.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") syncPushDevice();
  });
}
if (testMode) {
  requestMarketplace.seedTestData(TEST_USERS);
  document.body.insertAdjacentHTML("beforeend", testBanner());
  document.body.classList.add("has-test-banner");
  document.addEventListener("change", (e) => {
    if (!e.target.matches?.("[data-test-user]")) return;
    switchTestUser(e.target.value);
    render();
    alertMessage(t("ตอนนี้ใช้งานเป็น {name}", { name: state.user.name }));
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest?.("[data-test-reset]")) return;
    if (!confirm(t("ล้างข้อมูลทดสอบทั้งหมดในเบราว์เซอร์นี้ใช่ไหม?"))) return;
    localStorage.removeItem(KEY);
    location.href = "/";
  });
}
// "/explore/" is the same page as "/explore".
if (/.\/$/.test(location.pathname))
  history.replaceState(history.state, "", (location.pathname.replace(/\/+$/, "") || "/") + location.search + location.hash);
render();
if (supabaseConfigured) {
  refreshAuthProviders().then(() => {
    if (
      authModalActive ||
      location.pathname === "/login" ||
      location.pathname === "/register"
    )
      render();
  });
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") passwordRecoveryPending = true;
    // Supabase repeats SIGNED_IN whenever the page comes back into view (after the photo picker,
    // the camera or another app). Reloading then would wipe a half-filled form.
    if (
      ["SIGNED_IN", "TOKEN_REFRESHED"].includes(event) &&
      !groupsLoading && !groupsError &&
      state.user?.id && state.user.id === session?.user?.id &&
      hasUnsavedInput()
    ) {
      activeSupabaseSession = session;
      return;
    }
    beginSupabaseSession(session);
    const sync = () => {
      if (activeSupabaseSession === session) void authSessionSync.sync(session);
    };
    if (event !== "INITIAL_SESSION") setTimeout(sync, 0);
    else sync();
  });
}
