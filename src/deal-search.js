// Deal search rules shared by the browser and the server. No network calls and no
// secrets here: the page works from this file alone when the AI is not set up.

import { commonKeywords, matchLevel, namesBrand } from "./search-words.js";

export const MAX_QUERY_LENGTH = 120;

const BOGO = /(?<!\d)(?:1|๑|หนึ่ง)\s*แถม\s*(?:1|๑|หนึ่ง)(?!\d)|(?<!\d)1\s*(?:ฟรี|free)\s*1(?!\d)|buy\s*(?:1|one)\s*get\s*(?:1|one)|\bbogo\b|\b1\s*\+\s*1\b/giu;
const DISCOUNT = /ลด\s*ราคา|ส่วนลด|โปรโมชั่น|โปรโมชัน|\bsale\b|\bdiscount\b/giu;
const PRICE = /(?:(?:งบประมาณ|งบ)?\s*(?:ไม่เกิน|ต่ำกว่า)|งบประมาณ|งบ|under|below)\s*(?:฿\s*)?(\d[\d,]*)\s*(?:บาท|฿|baht|thb)?/iu;
// Words people type around the thing they want. Only stripped from the start or the end,
// so product names that contain them stay whole.
const LEADING = /^(?:สวัสดี|ช่วย|หน่อย|อยากได้|อยากซื้อ|อยากหาร|อยาก|ต้องการ|กำลังหา|มองหา|ค้นหา|หาซื้อ|หา|ขอ|สนใจ|ซื้อ|i\s+want|looking\s+for|find)\s*/iu;
const TRAILING = /\s*(?:ให้หน่อย|หน่อย|ครับ|ค่ะ|คะ|จ้า|ที่มี|ที่|แบบ|มีไหม|ไหม|please)$/iu;

const SUBSCRIPTIONS = /netflix|spotify|youtube|canva|disney|\bhbo\b|\bviu\b|iqiyi|chatgpt|เน็ตฟลิกซ์|สปอติฟาย|ยูทูป/iu;

export const PROMOS = Object.freeze(["bogo", "discount", "none"]);

// Finding buy-1-get-1 is the point of this search, so it applies unless the person asked
// for another promotion or searched for an app subscription, which stores do not sell this way.
const autoPromo = (promo, keywords) =>
  SUBSCRIPTIONS.test(keywords) ? "none" : promo === "discount" ? "discount" : "bogo";
export const saysBogo = (name) => String(name || "").search(BOGO) >= 0;

// A store answers with whatever is popular, so the name must be the thing that was asked for:
// the kind of product and every other word, such as the brand.
export const isAskedFor = (name, deal) => matchLevel(name, "", deal.keywords) === 2;

// What each store has for this search. Buy-1-get-1 wins; a store without one keeps the right
// product, marked by cleanProducts, rather than the wrong product with the promotion.
export function fittingProducts(list, deal) {
  const fits = list.filter((item) => isAskedFor(item.name, deal));
  if (deal.promo !== "bogo") return fits;
  const withPromo = new Set(fits.filter((item) => saysBogo(item.name)).map((item) => item.store));
  return fits.filter((item) => saysBogo(item.name) || !withPromo.has(item.store));
}

const tidy = (text) => String(text ?? "").replace(/\s+/gu, " ").trim();

export function cleanQuery(text) {
  return tidy(text).slice(0, MAX_QUERY_LENGTH).trim();
}

export function parseDealQuery(text) {
  const query = cleanQuery(text);
  const promo = query.search(BOGO) >= 0 ? "bogo" : query.search(DISCOUNT) >= 0 ? "discount" : "none";
  const price = query.match(PRICE);
  const maxPrice = price ? Number(price[1].replaceAll(",", "")) || null : null;
  let keywords = tidy(query.replace(BOGO, " ").replace(DISCOUNT, " ").replace(PRICE, " "));
  for (let previous = null; previous !== keywords; ) {
    previous = keywords;
    keywords = tidy(keywords.replace(LEADING, "").replace(TRAILING, ""));
  }
  keywords = commonKeywords(keywords);
  return { keywords, promo: autoPromo(promo, keywords), maxPrice };
}

// The AI answer is untrusted input: anything of the wrong shape falls back to the rules.
export function normalizeDeal(value, query) {
  const fallback = parseDealQuery(query);
  if (!value || typeof value !== "object") return fallback;
  const keywords = typeof value.keywords === "string" ? tidy(value.keywords).slice(0, 80).trim() : "";
  const maxPrice = Number(value.maxPrice);
  const product = commonKeywords(keywords) || fallback.keywords;
  return {
    keywords: product,
    promo: autoPromo(PROMOS.includes(value.promo) ? value.promo : fallback.promo, product),
    maxPrice: Number.isFinite(maxPrice) && maxPrice > 0 && maxPrice < 10_000_000 ? Math.round(maxPrice) : fallback.maxPrice,
  };
}

export const isSubscriptionSearch = (deal) => SUBSCRIPTIONS.test(deal.keywords);

export function storeSearchText(deal) {
  const promo = deal.promo === "bogo" ? "1 แถม 1" : deal.promo === "discount" ? "ลดราคา" : "";
  return tidy(`${deal.keywords} ${promo}`);
}

export function storeLinks(deal) {
  const text = storeSearchText(deal);
  if (!text) return [];
  const q = encodeURIComponent(text);
  return [
    { id: "shopee", name: "Shopee", href: `https://shopee.co.th/search?keyword=${q}` },
    { id: "lazada", name: "Lazada", href: `https://www.lazada.co.th/catalog/?q=${q}` },
    { id: "tiktok", name: "TikTok", href: `https://www.tiktok.com/search?q=${q}` },
  ];
}

// The same search opened cheapest-first. TikTok has no price order in its links.
const CHEAPEST = { tiktok: "", shopee: "&sortBy=price&order=asc", lazada: "&sort=priceasc" };
export function cheapestLinks(deal) {
  const links = storeLinks(deal);
  return Object.entries(CHEAPEST).flatMap(([id, order]) =>
    links.filter((link) => link.id === id).map((link) => ({ ...link, href: link.href + order, sorted: Boolean(order) })),
  );
}

const STORE_HOSTS = [
  ["Shopee", ["shopee.co.th", "shope.ee", "shp.ee"]],
  ["Lazada", ["lazada.co.th"]],
  ["TikTok", ["tiktok.com"]],
];

// Accepts a bare link or the text a store app shares ("ดูสินค้านี้ ... https://...").
// Returns null for anything that is not an https link to one of the three stores.
export function parseStoreLink(text) {
  const found = String(text || "").match(/https?:\/\/[^\s<>"']+/iu)?.[0];
  if (!found || found.length > 2000) return null;
  let url;
  try {
    url = new URL(found);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  const store = STORE_HOSTS.find(([, hosts]) =>
    hosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`)),
  );
  return store ? { url: url.href, store: store[0] } : null;
}

// Links that open one product. TikTok clips count too, after TikTok's own product pages.
const PRODUCT_PATHS = {
  Shopee: /-i\.\d+\.\d+\/?$|^\/product\/\d+\/\d+\/?$/u,
  Lazada: /^\/products\/.+\.html$/u,
  TikTok: /^\/view\/product\/\d+|\/pdp\/(?:.*\/)?\d+\/?$/u,
};
const TIKTOK_CLIP = /^\/@[^/]+\/video\/\d+\/?$/u;
export function parseProductLink(text) {
  const link = parseStoreLink(text);
  if (!link) return null;
  const { origin, pathname } = new URL(link.url);
  const clip = link.store === "TikTok" && TIKTOK_CLIP.test(pathname);
  return clip || PRODUCT_PATHS[link.store].test(pathname) ? { url: origin + pathname, store: link.store, clip } : null;
}

// The first product found in each store, for stores without a price. One that says
// "1 แถม 1" goes before one that does not, and a product page before a clip.
export function firstProducts(list, deal) {
  const first = {};
  for (const item of Array.isArray(list) ? list : []) {
    const link = parseProductLink(item?.link), name = tidy(item?.name).slice(0, 160);
    if (!link || !name || !isAskedFor(name, deal)) continue;
    const promo = deal?.promo !== "bogo" || saysBogo(name);
    const rank = (promo ? 0 : 2) + (link.clip ? 1 : 0);
    if (first[link.store] && first[link.store].rank <= rank) continue;
    first[link.store] = { name, store: link.store, link: link.url, offerLink: link.url, image: httpsUrl(item?.image), price: null, clip: link.clip, promo, rank };
  }
  return Object.values(first);
}

// Store names as Google Shopping writes them: "Shopee", "shopee.co.th", "Lazada Thailand".
export const storeOfSource = (source) =>
  /^shopee\b/iu.test(source || "") ? "Shopee" : /^(?:www\.)?lazada\b/iu.test(source || "") ? "Lazada" : /^tiktok\b/iu.test(source || "") ? "TikTok" : "";
const OPEN_PATH = /^\/api\/deal-open\?[\w%.=&+*-]+$/u;
const PER_STORE = 6;

const httpsUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
};

// For a brand, a price under half of the middle price is worth a warning. It needs three prices
// to compare, and says nothing about whether the product is real.
function tooCheapBelow(items, deal) {
  const prices = items.map((item) => item.price).filter((price) => price !== null).sort((x, y) => x - y);
  if (prices.length < 3 || !deal?.keywords || !namesBrand(deal.keywords)) return 0;
  const middle = prices.length >> 1;
  return (prices.length % 2 ? prices[middle] : (prices[middle - 1] + prices[middle]) / 2) / 2;
}

// Store data is untrusted too. Used on the server and again in the browser before display.
export function cleanProducts(list, deal) {
  if (!Array.isArray(list)) return [];
  const count = {};
  const items = list
    .map((item) => {
      const link = parseStoreLink(item?.link);
      const price = Number(item?.price);
      // Products found through Google get their store link when opened, from our own route.
      const open = !link && OPEN_PATH.test(item?.open || "") ? item.open : "";
      return {
        name: tidy(item?.name).slice(0, 160),
        price: Number.isFinite(price) && price > 0 ? price : null,
        promo: deal?.promo !== "bogo" || saysBogo(item?.name),
        image: httpsUrl(item?.image),
        shop: tidy(item?.shop).slice(0, 80),
        link: link?.url || "",
        store: link?.store || (open && storeOfSource(item?.store)),
        open,
        offerLink: parseStoreLink(item?.offerLink)?.url || link?.url || open,
      };
    })
    .filter((item) => item.name && item.store);
  const limit = tooCheapBelow(items, deal);
  return items
    .map((item) => ({ ...item, tooCheap: item.price !== null && item.price < limit }))
    .filter((item) => !deal?.maxPrice || (item.price !== null && item.price <= deal.maxPrice))
    .sort((x, y) => (x.price ?? Infinity) - (y.price ?? Infinity) || 0)
    .filter((item) => (count[item.store] = (count[item.store] || 0) + 1) <= PER_STORE);
}

// One entry per store, TikTok, Shopee, Lazada: its cheapest priced product when the store gave
// us data, and always the store's own search as the way in when it did not.
export function cheapestByStore(products, deal) {
  return cheapestLinks(deal).map((link) => {
    const priced = (products || []).filter((item) => item.store === link.name && item.price !== null);
    return { ...link, product: priced.length ? priced.reduce((low, item) => (item.price < low.price ? item : low)) : null };
  });
}

// What a chat message means: a store link to split, a link we cannot use, a search, or neither.
// "ไม่เกิน 200" on its own narrows the previous search instead of starting a new one.
export function readChatMessage(text, previous = null) {
  const link = parseStoreLink(text);
  if (link) return { kind: "link", url: link.url };
  if (/https?:\/\//iu.test(text || "")) return { kind: "badLink" };
  const query = cleanQuery(text);
  const deal = parseDealQuery(query);
  if (deal.keywords) return { kind: "search", query, deal };
  if (previous?.keywords && query && (deal.maxPrice || query.search(BOGO) >= 0 || query.search(DISCOUNT) >= 0)) {
    const joined = cleanQuery(`${previous.keywords} ${query}`);
    return { kind: "search", query: joined, deal: parseDealQuery(joined) };
  }
  return { kind: "unclear" };
}
