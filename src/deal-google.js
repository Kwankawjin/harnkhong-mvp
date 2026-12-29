// Server-only: products from Google Shopping Thailand through SerpApi, for any keyword.
// SERPAPI_KEY is read from the environment only. The free plan has 250 searches a month, so:
// - one shopping search per keyword, kept for a day (see the CDN headers below);
// - one web search more when a store has no price, for the first product found there;
// - the store's own link costs a second search, so it is looked up only when someone clicks.
// Tokens for that second search are signed: only products we listed can spend a search.
import { createHmac, timingSafeEqual } from "node:crypto";
import { createLimiter, redactContacts } from "./deal-ai.js";
import { findProducts } from "./deal-products.js";
import { cleanProducts, cleanQuery, firstProducts, isSubscriptionSearch, normalizeDeal, parseProductLink, parseStoreLink, saysBogo, storeLinks, storeOfSource, storeSearchText } from "./deal-search.js";

const ENDPOINT = "https://serpapi.com/search.json";
const TIMEOUT_MS = 9000;
const DAY_MS = 24 * 60 * 60_000;
const MAX_CACHE = 500;
const MAX_TOKEN = 6000;
const defaultCache = new Map();
const defaultSearchLimit = createLimiter({ perMinute: 6, perDay: 60 });
const defaultFirstLimit = createLimiter({ perMinute: 6, perDay: 60 });
const defaultOpenLimit = createLimiter({ perMinute: 6, perDay: 60 });

const sign = (apiKey, store, token) =>
  createHmac("sha256", apiKey).update(`deal-open\n${store}\n${token}`).digest("base64url").slice(0, 32);

function signed(apiKey, store, token, signature) {
  const expected = Buffer.from(sign(apiKey, store, token));
  const given = Buffer.from(String(signature || ""));
  return given.length === expected.length && timingSafeEqual(given, expected);
}

function remember(cache, key, value, now) {
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
  cache.set(key, { at: now, value });
  return value;
}

// The key travels in the URL (SerpApi has no other way), so the URL is never logged.
async function ask(params, apiKey, fetchImpl) {
  try {
    const response = await fetchImpl(`${ENDPOINT}?${new URLSearchParams({ ...params, api_key: apiKey })}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.warn(`deal-google: SerpApi answered ${response.status}`);
      return null;
    }
    return await response.json();
  } catch (error) {
    console.warn(`deal-google: ${error?.name || "error"}`);
    return null;
  }
}

// null: not set up or no answer. []: Google had nothing that fits.
export async function findGoogleProducts({ deal, apiKey = process.env.SERPAPI_KEY, fetchImpl = globalThis.fetch, allow = () => true, cache = defaultCache, now = Date.now() }) {
  const q = redactContacts(storeSearchText(deal));
  if (!apiKey || !deal.keywords || !q) return null;
  const key = `q:${q.toLocaleLowerCase()}`;
  const saved = cache.get(key);
  if (saved && now - saved.at < DAY_MS) return saved.value;
  if (!allow()) return null;
  const data = await ask({ engine: "google_shopping", q, gl: "th", hl: "th" }, apiKey, fetchImpl);
  if (!data) return null;
  const list = Array.isArray(data.shopping_results) ? data.shopping_results : [];
  // "No results" also arrives as an error text with status 200; anything else is a real failure.
  if (!list.length && data.error && !/any results/iu.test(data.error)) return null;
  const products = list.flatMap((item) => {
    const store = storeOfSource(item?.source);
    const token = item?.immersive_product_page_token;
    if (!store || typeof token !== "string" || !token || token.length > MAX_TOKEN) return [];
    if (deal.promo === "bogo" && !saysBogo(item.title)) return [];
    return [{
      name: item.title,
      price: Number(item.extracted_price),
      image: item.thumbnail || item.serpapi_thumbnail,
      shop: "",
      store,
      open: `/api/deal-open?${new URLSearchParams({ s: store, t: token, k: sign(apiKey, store, token), q: cleanQuery(item.title) })}`,
    }];
  });
  return remember(cache, key, cleanProducts(products, { ...deal, maxPrice: null }), now);
}

const SITES = { TikTok: "tiktok.com", Shopee: "shopee.co.th", Lazada: "lazada.co.th" };
// The first product Google finds in each of these stores. null: no answer.
export async function findFirstProducts({ deal, stores, apiKey = process.env.SERPAPI_KEY, fetchImpl = globalThis.fetch, allow = () => true, cache = defaultCache, now = Date.now() }) {
  const text = redactContacts(storeSearchText(deal));
  if (!apiKey || !deal.keywords || !text || !stores.length) return null;
  const q = `${text} (${stores.map((store) => `site:${SITES[store]}`).join(" OR ")})`;
  const key = `f:${q.toLocaleLowerCase()}`;
  const saved = cache.get(key);
  if (saved && now - saved.at < DAY_MS) return saved.value;
  if (!allow()) return null;
  const data = await ask({ engine: "google", q, gl: "th", hl: "th" }, apiKey, fetchImpl);
  if (!data) return null;
  const list = Array.isArray(data.organic_results) ? data.organic_results : [];
  if (!list.length && data.error && !/any results/iu.test(data.error)) return null;
  const found = firstProducts(list.map((item) => ({ name: item?.title, link: item?.link, image: item?.thumbnail })), deal);
  return remember(cache, key, found.filter((item) => stores.includes(item.store)), now);
}

export async function findStoreLink({ store, token, apiKey = process.env.SERPAPI_KEY, fetchImpl = globalThis.fetch, allow = () => true, cache = defaultCache, now = Date.now() }) {
  const key = `t:${store}:${token}`;
  const saved = cache.get(key);
  if (saved && now - saved.at < DAY_MS) return saved.value;
  if (!allow()) return null;
  const data = await ask({ engine: "google_immersive_product", page_token: token }, apiKey, fetchImpl);
  const offers = (Array.isArray(data?.product_results?.stores) ? data.product_results.stores : [])
    .map((offer) => ({ link: parseProductLink(offer?.link) || parseStoreLink(offer?.link), price: Number(offer?.extracted_price) || Infinity }))
    .filter((offer) => offer.link?.store === store)
    .sort((x, y) => (x.price === y.price ? 0 : x.price - y.price));
  return offers.length ? remember(cache, key, offers[0].link.url, now) : null;
}

const NO_STORE = { "Cache-Control": "no-store" };
// Vercel's CDN keeps the answer for a day, so the same keyword does not spend another search.
const ONE_DAY = { "Cache-Control": "public, max-age=0, s-maxage=86400" };

// GET /api/deal-products?q=<keywords>&p=<promo>
export async function answerProducts({ params, client, options = {} }) {
  const q = cleanQuery(params.get("q"));
  if (!q) return { status: 400, headers: NO_STORE, body: { message: "Missing query" } };
  const deal = { ...normalizeDeal({ keywords: q, promo: params.get("p"), maxPrice: 0 }, q), maxPrice: null };
  if (isSubscriptionSearch(deal)) return { status: 200, headers: ONE_DAY, body: { products: null } };
  const allow = () => defaultSearchLimit(client);
  const [shopee, google] = await Promise.all([findProducts({ deal, allow, ...options }), findGoogleProducts({ deal, allow, ...options })]);
  const products = shopee || google ? cleanProducts([...(shopee || []), ...(google || [])], deal) : null;
  // Without an answer from Google there is no quota or no key, so a second search is pointless.
  const missing = google ? Object.keys(SITES).filter((store) => !products.some((item) => item.store === store && item.price !== null)) : [];
  const first = await findFirstProducts({ deal, stores: missing, allow: () => defaultFirstLimit(client), ...options });
  const complete = google && (first || !missing.length);
  return { status: 200, headers: complete ? ONE_DAY : NO_STORE, body: { products, first } };
}

// GET /api/deal-open?s=<store>&t=<token>&k=<signature>&q=<title>[&json=1]
// Sends the person to the product, or to the store's search for it when the link is not found.
export async function answerOpen({ params, client, options = {} }) {
  const apiKey = options.apiKey ?? process.env.SERPAPI_KEY;
  const store = params.get("s") || "", token = params.get("t") || "", title = cleanQuery(params.get("q"));
  const valid = Boolean(apiKey) && token.length <= MAX_TOKEN && signed(apiKey, store, token, params.get("k"));
  const link = valid ? await findStoreLink({ store, token, allow: () => defaultOpenLimit(client), ...options, apiKey }) : null;
  const headers = link ? ONE_DAY : NO_STORE;
  if (params.get("json") === "1") return { status: 200, headers, body: { url: link } };
  const search = storeLinks({ keywords: title, promo: "none", maxPrice: null }).find((item) => item.name === store);
  return { status: 302, headers: { ...headers, Location: link || (title && search?.href) || "/deals" }, body: null };
}
