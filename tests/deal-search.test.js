import test from "node:test";
import assert from "node:assert/strict";
import {
  cheapestByStore,
  cheapestLinks,
  cleanProducts,
  isSubscriptionSearch,
  normalizeDeal,
  parseDealQuery,
  parseStoreLink,
  readChatMessage,
  storeLinks,
} from "../src/deal-search.js";
import { commonKeywords, matchLevel } from "../src/search-words.js";
import { createHash } from "node:crypto";
import { findProducts } from "../src/deal-products.js";
import { firstProducts, fittingProducts, isAskedFor, parseProductLink } from "../src/deal-search.js";
import { answerOpen, answerProducts, findGoogleProducts } from "../src/deal-google.js";
import { createLimiter, helpFrom, redactContacts, searchDeal } from "../src/deal-ai.js";

const answer = (value, seen = {}) => async (url, init) => {
  seen.url = url;
  seen.init = init;
  seen.calls = (seen.calls || 0) + 1;
  return {
    ok: true,
    status: 200,
    json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] }),
  };
};

test("แยกสินค้า โปร และงบจากประโยคที่คนพิมพ์", () => {
  assert.deepEqual(parseDealQuery("อยากได้หูฟัง1แถม1"), { keywords: "หูฟัง", promo: "bogo", maxPrice: null });
  assert.deepEqual(parseDealQuery("ช่วยหาครีมกันแดด 1 แถม 1 ไม่เกิน 1,500 บาท หน่อยครับ"), {
    keywords: "ครีมกันแดด",
    promo: "bogo",
    maxPrice: 1500,
  });
  assert.equal(parseDealQuery("รองเท้าวิ่ง ลดราคา").promo, "discount");
  assert.deepEqual(parseDealQuery("Netflix"), { keywords: "Netflix", promo: "none", maxPrice: null });
  assert.equal(parseDealQuery("11 แถม 11 กล่อง").keywords, "11 แถม 11 กล่อง");
});

test("ลิงก์ร้านเข้ารหัสคำค้นและไม่มีลิงก์เมื่อคำค้นว่าง", () => {
  const links = storeLinks({ keywords: "หูฟัง & เคส", promo: "bogo" });
  assert.deepEqual(links.map((link) => link.id), ["shopee", "lazada", "tiktok"]);
  assert.equal(new URL(links[0].href).searchParams.get("keyword"), "หูฟัง & เคส 1 แถม 1");
  assert.equal(new URL(links[1].href).searchParams.get("q"), "หูฟัง & เคส 1 แถม 1");
  assert.deepEqual(storeLinks({ keywords: "", promo: "none" }), []);
});

test("Netflix เป็นแอป ไม่ใช่สินค้าในร้าน", () => {
  assert.equal(isSubscriptionSearch({ keywords: "Netflix 4K" }), true);
  assert.equal(isSubscriptionSearch(parseDealQuery("เน็ตฟลิกซ์")), true);
  assert.equal(isSubscriptionSearch({ keywords: "หูฟัง" }), false);
});

test("รับเฉพาะลิงก์ https ของร้านที่รองรับ", () => {
  assert.equal(parseStoreLink("ดูเลย! https://s.shopee.co.th/abc123 ถูกมาก").store, "Shopee");
  assert.equal(parseStoreLink("https://www.lazada.co.th/products/x-i1.html").store, "Lazada");
  assert.equal(parseStoreLink("https://vt.tiktok.com/ZS1/").store, "TikTok");
  for (const bad of [
    "",
    "หูฟัง",
    "http://shopee.co.th/a",
    "javascript:alert(1)",
    "https://shopee.co.th.evil.example/a",
    "https://evilshopee.co.th/a",
    "https://shopee.co.th@evil.example/a",
  ])
    assert.equal(parseStoreLink(bad), null, bad);
});

test("คำตอบ AI ที่ผิดรูปแบบกลับไปใช้กฎในแอป", () => {
  const rules = parseDealQuery("หูฟัง 1 แถม 1");
  assert.deepEqual(normalizeDeal(null, "หูฟัง 1 แถม 1"), rules);
  assert.deepEqual(normalizeDeal({ keywords: 5, promo: "free", maxPrice: "x" }, "หูฟัง 1 แถม 1"), rules);
});

test("ไม่มีคีย์ก็ยังค้นได้และไม่เรียกเครือข่าย", async () => {
  const seen = {};
  const result = await searchDeal({ query: "อยากได้หูฟัง 1 แถม 1", apiKey: "", fetchImpl: answer({}, seen), cache: new Map() });
  assert.deepEqual(result, { ai: false, deal: { keywords: "หูฟัง", promo: "bogo", maxPrice: null } });
  assert.equal(seen.calls, undefined);
});

test("ส่งคีย์ใน header ไม่ส่งข้อมูลติดต่อ และจำคำตอบไว้", async () => {
  const seen = {};
  const options = {
    query: "หูฟังบลูทูด 081-234-5678 me@example.com",
    apiKey: "TEST_KEY",
    fetchImpl: answer({ keywords: "หูฟังบลูทูธ", promo: "none", maxPrice: 0 }, seen),
    allow: () => true,
    cache: new Map(),
  };
  const result = await searchDeal(options);
  assert.deepEqual(result, { ai: true, deal: { keywords: "หูฟังบลูทูธ", promo: "bogo", maxPrice: null } });
  assert.equal(seen.init.headers["x-goog-api-key"], "TEST_KEY");
  assert.equal(seen.url.includes("TEST_KEY"), false);
  assert.equal(/5678|example/.test(seen.init.body), false);
  await searchDeal(options);
  assert.equal(seen.calls, 1);
  assert.equal(redactContacts("iPhone 15 256"), "iPhone 15 256");
});

test("โควตาหมด ระบบล่ม หรือเกินจำนวนครั้ง กลับไปใช้กฎในแอป", async () => {
  const base = { query: "หูฟัง", apiKey: "TEST_KEY", allow: () => true };
  const quota = await searchDeal({ ...base, cache: new Map(), fetchImpl: async () => ({ ok: false, status: 429 }) });
  const down = await searchDeal({ ...base, cache: new Map(), fetchImpl: async () => { throw new Error("down"); } });
  const limited = await searchDeal({ ...base, cache: new Map(), allow: () => false, fetchImpl: answer({}) });
  for (const result of [quota, down, limited]) assert.equal(result.ai, false);

  const allow = createLimiter({ perMinute: 2, perDay: 3 });
  assert.deepEqual([allow("a", 1), allow("a", 2), allow("a", 3), allow("b", 4), allow("c", 5)], [true, true, false, true, false]);
  assert.equal(allow("a", 25 * 60 * 60 * 1000), true);
});

test("พิมพ์แค่ชื่อสินค้าก็หา 1 แถม 1 ให้เอง", () => {
  assert.equal(parseDealQuery("หูฟัง").promo, "bogo");
  assert.equal(normalizeDeal({ keywords: "หูฟัง", promo: "none", maxPrice: 0 }, "หูฟัง").promo, "bogo");
  assert.equal(new URL(storeLinks(parseDealQuery("หูฟัง"))[0].href).searchParams.get("keyword"), "หูฟัง 1 แถม 1");
  assert.equal(parseDealQuery("หูฟัง ลดราคา").promo, "discount");
  assert.equal(parseDealQuery("Netflix").promo, "none");
});

const node = (productName, extra = {}) => ({
  productName,
  priceMin: "299",
  imageUrl: "https://cf.shopee.co.th/file/x",
  shopName: "ร้านทดสอบ",
  productLink: "https://shopee.co.th/product/1/2",
  offerLink: "https://s.shopee.co.th/abc",
  ...extra,
});
const shopee = (nodes, seen = {}) => async (url, init) => {
  Object.assign(seen, { url, init, calls: (seen.calls || 0) + 1 });
  return { ok: true, status: 200, json: async () => ({ data: { productOfferV2: { nodes } } }) };
};
const deal = { keywords: "หูฟัง", promo: "bogo", maxPrice: null };

test("Shopee: เก็บเฉพาะสินค้าที่ชื่อบอก 1 แถม 1 และเซ็นคำขอถูกต้อง", async () => {
  const seen = {}, cache = new Map(), now = 1_798_000_000_000;
  const options = { deal, appId: "123", secret: "S3CRET", cache, now, fetchImpl: shopee([node("[1แถม1] หูฟัง"), node("หูฟังธรรมดา"), node("ซื้อ 1 ฟรี 1 หูฟัง")], seen) };
  const products = await findProducts(options);
  assert.deepEqual(products.map((item) => item.name), ["[1แถม1] หูฟัง", "ซื้อ 1 ฟรี 1 หูฟัง"]);
  assert.equal(JSON.parse(seen.init.body).variables.keyword, "หูฟัง 1 แถม 1");
  const signature = createHash("sha256").update(`1231798000000${seen.init.body}S3CRET`).digest("hex");
  assert.equal(seen.init.headers.Authorization, `SHA256 Credential=123, Timestamp=1798000000, Signature=${signature}`);
  await findProducts(options);
  assert.equal(seen.calls, 1);
});

test("Shopee: ไม่มีคีย์หรือเกิดข้อผิดพลาดคืน null ไม่เจอคืนรายการว่าง", async () => {
  const base = { deal, appId: "123", secret: "S" };
  const seen = {};
  assert.equal(await findProducts({ deal, appId: "", secret: "", cache: new Map(), fetchImpl: shopee([], seen) }), null);
  assert.equal(seen.calls, undefined);
  assert.deepEqual(await findProducts({ ...base, cache: new Map(), fetchImpl: shopee([]) }), []);
  assert.equal(await findProducts({ ...base, cache: new Map(), fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ errors: [{ extensions: { code: 10020 } }] }) }) }), null);
  assert.equal(await findProducts({ ...base, cache: new Map(), fetchImpl: async () => { throw new Error("down"); } }), null);
});

test("สินค้าที่ลิงก์ไม่ใช่ของร้านหรือเกินงบถูกตัดออก", () => {
  const item = { name: "หูฟัง", price: 299, image: "javascript:x", link: "https://shopee.co.th/a", offerLink: "https://evil.example/" };
  const [clean] = cleanProducts([item], deal);
  assert.equal(clean.image, "");
  assert.equal(clean.offerLink, "https://shopee.co.th/a");
  assert.deepEqual(cleanProducts([{ ...item, link: "https://evil.example/" }], deal), []);
  assert.deepEqual(cleanProducts([item], { ...deal, maxPrice: 200 }), []);
});

test("รายการถูกที่สุดเรียง TikTok, Shopee, Lazada และสินค้าเรียงราคาจากถูกไปแพง", () => {
  const links = cheapestLinks(deal);
  assert.deepEqual(links.map((link) => [link.id, link.sorted]), [["tiktok", false], ["shopee", true], ["lazada", true]]);
  assert.equal(new URL(links[1].href).searchParams.get("sortBy"), "price");
  assert.equal(new URL(links[2].href).searchParams.get("sort"), "priceasc");
  assert.equal(new URL(links[1].href).searchParams.get("keyword"), "หูฟัง 1 แถม 1");
  const item = (price) => ({ name: "หูฟัง", price, link: "https://shopee.co.th/a" });
  assert.deepEqual(cleanProducts([item(500), item(null), item(99), item(300)], deal).map((x) => x.price), [99, 300, 500, null]);
});

test("การ์ดร้าน: ได้สินค้าที่ถูกสุดของแต่ละร้าน ร้านที่ไม่มีข้อมูลไม่มีราคา", () => {
  const item = (price, link) => ({ name: "หูฟัง 1 แถม 1", price, link });
  const products = cleanProducts([item(300, "https://shopee.co.th/a"), item(99, "https://shopee.co.th/b"), item(null, "https://www.lazada.co.th/c")], deal);
  const stores = cheapestByStore(products, deal);
  assert.deepEqual(stores.map((store) => [store.id, store.product?.price ?? null]), [["tiktok", null], ["shopee", 99], ["lazada", null]]);
  assert.equal(stores[1].product.offerLink, "https://shopee.co.th/b");
  assert.ok(cheapestByStore(null, deal).every((store) => store.product === null && store.href));
});

const shopping = (title, extracted_price, source, token) => ({ title, extracted_price, source, thumbnail: "https://encrypted-tbn0.gstatic.com/x", immersive_product_page_token: token });
const serp = (body, seen = {}, status = 200) => async (url) => {
  Object.assign(seen, { url: new URL(url), calls: (seen.calls || 0) + 1 });
  return { ok: status === 200, status, json: async () => body };
};
const results = { shopping_results: [
  shopping("โปร 1แถม1 หูฟังไร้สาย", 149, "Shopee", "tokA=="),
  shopping("หูฟัง 1 แถม 1 ราคา 59 บาท", 59, "shopee.co.th", "tok/B+"),
  shopping("ซื้อ1ฟรี1 หูฟังไร้สายบลูทูธ", 55, "Lazada Thailand", "tokC"),
  shopping("หูฟังธรรมดา", 10, "Shopee", "tokD"),
  shopping("หูฟัง 1 แถม 1", 5, "speedcom.co.th", "tokE"),
] };

test("Google Shopping: ได้ราคาถูกสุดของแต่ละร้าน และค้นคำเดิมไม่เสียโควตาซ้ำ", async () => {
  const seen = {}, options = { deal, apiKey: "K", cache: new Map(), fetchImpl: serp(results, seen) };
  const stores = cheapestByStore(await findGoogleProducts(options), deal);
  assert.deepEqual(stores.map((store) => [store.id, store.product?.price ?? null]), [["tiktok", null], ["shopee", 59], ["lazada", 55]]);
  assert.equal(seen.url.searchParams.get("gl"), "th");
  assert.equal(seen.url.searchParams.get("q"), "หูฟัง 1 แถม 1");
  await findGoogleProducts(options);
  assert.equal(seen.calls, 1);
  // The browser checks the list again; our own open links must survive it, others must not.
  assert.equal(cleanProducts(await findGoogleProducts(options), deal).length, 3);
  assert.deepEqual(cleanProducts([{ name: "x", price: 1, store: "Shopee", open: "https://evil.example/" }], deal), []);
});

test("Google Shopping: โควตาหมดหรือไม่มีคีย์คืน null ไม่เจอคืนรายการว่าง", async () => {
  const base = { deal, apiKey: "K" };
  assert.equal(await findGoogleProducts({ ...base, cache: new Map(), fetchImpl: serp({ error: "Your account has run out of searches." }, {}, 429) }), null);
  assert.equal(await findGoogleProducts({ ...base, apiKey: "", cache: new Map(), fetchImpl: serp(results) }), null);
  assert.deepEqual(await findGoogleProducts({ ...base, cache: new Map(), fetchImpl: serp({ error: "Google hasn't returned any results for this query." }) }), []);
});

test("ลิงก์เปิดร้าน: ไปที่สินค้าจริง ลายเซ็นปลอมไม่เสียโควตา และไม่พาออกนอกร้าน", async () => {
  const [product] = (await findGoogleProducts({ deal, apiKey: "K", cache: new Map(), fetchImpl: serp(results) })).filter((item) => item.store === "Shopee");
  const params = new URL(product.offerLink, "http://localhost").searchParams;
  assert.equal(params.get("t"), "tok/B+");
  const seen = {};
  const open = (stores, p = params) => answerOpen({ params: p, client: "a", options: { apiKey: "K", cache: new Map(), fetchImpl: serp({ product_results: { stores } }, seen) } });
  const good = await open([{ link: "https://evil.example/", extracted_price: 1 }, { link: `https://shopee.co.th/p-i.1.2?gads_t_sig=${"x".repeat(900)}`, extracted_price: 59 }]);
  assert.equal(good.status, 302);
  assert.equal(good.headers.Location, "https://shopee.co.th/p-i.1.2");
  const none = await open([{ link: "https://evil.example/" }]);
  assert.ok(none.headers.Location.startsWith("https://shopee.co.th/search?keyword="));
  const calls = seen.calls, forged = new URLSearchParams(params);
  forged.set("t", "other");
  assert.ok((await open([], forged)).headers.Location.startsWith("https://shopee.co.th/search"));
  assert.equal(seen.calls, calls);
});

test("คำตอบสินค้าถูกจำบน CDN เฉพาะเมื่อได้ข้อมูลจริง", async () => {
  const ask = (fetchImpl) => answerProducts({ params: new URLSearchParams({ q: "หูฟัง", p: "bogo" }), client: "b", options: { apiKey: "K", appId: "", secret: "", cache: new Map(), fetchImpl } });
  assert.match((await ask(serp(results))).headers["Cache-Control"], /s-maxage=86400/);
  const failed = await ask(serp({}, {}, 429));
  assert.equal(failed.headers["Cache-Control"], "no-store");
  assert.equal(failed.body.products, null);
});

test("แชต: แยกคำค้น ลิงก์ร้าน งบเพิ่มเติม และข้อความที่ไม่ใช่สินค้า", () => {
  assert.equal(readChatMessage("เสื้อ 1 แถม 1").deal.keywords, "เสื้อ");
  assert.deepEqual(readChatMessage("ดูนี่ https://th.shp.ee/abc"), { kind: "link", url: "https://th.shp.ee/abc" });
  assert.equal(readChatMessage("https://evil.example/shopee.co.th").kind, "badLink");
  const next = readChatMessage("ไม่เกิน 200", { keywords: "เสื้อ" });
  assert.deepEqual([next.deal.keywords, next.deal.maxPrice, next.deal.promo], ["เสื้อ", 200, "bogo"]);
  assert.equal(readChatMessage("ไม่เกิน 200").kind, "unclear");
  assert.equal(readChatMessage("สวัสดีครับ", { keywords: "เสื้อ" }).kind, "unclear");
});

test("ตัวอย่างในกล่อง Ask AI แยกชื่อสินค้า โปร และงบได้ถูก", () => {
  const read = (text) => Object.values(parseDealQuery(text));
  assert.deepEqual(read("อยากได้หูฟัง 1 แถม 1 งบไม่เกิน 300 บาท"), ["หูฟัง", "bogo", 300]);
  assert.deepEqual(read("หาเสื้อยืด 1 แถม 1"), ["เสื้อยืด", "bogo", null]);
  assert.deepEqual(read("ครีมกันแดด 1 แถม 1 ไม่เกิน 500 บาท"), ["ครีมกันแดด", "bogo", 500]);
  assert.deepEqual(read("กางเกงขายาวลดราคา"), ["กางเกงขายาว", "discount", null]);
});

test("คำความหมายเดียวกันใช้คำค้นเดียวกัน", () => {
  const same = (name, list) => list.forEach((word) => assert.equal(parseDealQuery(word).keywords, name, word));
  same("หูฟังบลูทูธ", ["หูฟังบลูทูธ", "หูฟังไร้สาย", "หูฟัง ไร้สาย", "หูฟังแบบไร้สาย", "wireless headphones", "Bluetooth Earphone", "earbuds", "TWS", "หูฟังบลูทูท"]);
  same("กางเกงยีนส์", ["jeans", "Jeans", "ยีนส์", "กางเกงยีน", "denim"]);
  same("กางเกงขาสั้น", ["short", "shorts", "ขาสั้น", "กางเกงสั้น"]);
  same("เสื้อยืด", ["t-shirt", "T-Shirts", "tshirt", "t shirt", "เสื้อยืด"]);
  same("พาวเวอร์แบงค์", ["power bank", "powerbank", "แบตสำรอง"]);
  assert.equal(commonKeywords("jeans levis"), "กางเกงยีนส์ levis");
});
test("คำที่ความหมายต่างกันไม่ถูกเหมารวม", () => {
  for (const word of ["เคสหูฟัง", "phone case", "กางเกงช้าง", "airpods pro", "ตุ๊กตา", "คลิปหนีบ"]) assert.equal(commonKeywords(word), word);
  assert.equal(commonKeywords("ที่ชาร์จไร้สาย"), "ที่ชาร์จไร้สาย");
  assert.equal(commonKeywords("เมาส์บลูทูธ"), "เมาส์บลูทูธ");
});
test("จับคู่กลุ่ม: ตรง ใกล้เคียง และไม่เกี่ยว", () => {
  const FASHION = "เสื้อผ้าและแฟชั่น";
  const cases = [
    ["หูฟังไร้สาย", "หารหูฟังบลูทูธ Sony", "", 2], ["หูฟังบลูทูธ", "หารหูฟัง", "", 1], ["หูฟังไร้สาย", "หูฟังมีสาย", "", 0],
    ["หูฟัง", "earbuds 1 แถม 1", "", 2], ["หูฟัง sony", "หูฟัง Sony ใหม่", "", 2], ["หูฟัง sony", "หูฟัง JBL", "", 1],
    ["หูฟัง", "เคสหูฟัง", "", 1], ["หูฟังบลูทูธ", "ลำโพงบลูทูธ", "", 0], ["airpods", "AirPods Pro", "", 2],
    ["กางเกง", "Jeans ทรงกระบอก", FASHION, 2], ["กางเกง", "หาร shorts 3 ตัว", FASHION, 2],
    ["jeans", "กางเกงยีนส์ 1 แถม 1", FASHION, 2], ["short", "กางเกงขาสั้น", FASHION, 2], ["jeans", "หารกางเกง", FASHION, 1],
    ["jeans", "กางเกงขาสั้น", FASHION, 0], ["เสื้อ", "กางเกงขายาว", FASHION, 0], ["เสื้อผ้า", "กางเกงขายาว", FASHION, 2],
    ["เสื้อผ้า", "ชุดนอน", FASHION, 2], ["ชุดนอน", "ชุดนอนลายแมว", FASHION, 2], ["หูฟั", "หูฟัง", "", 2], ["", "หูฟัง", "", 0],
    ["เน็ตฟลิกซ์", "หาร Netflix 4K", "", 2], ["ร่ม", "หูฟัง", "", 0],
  ];
  for (const [query, title, category, level] of cases) assert.equal(matchLevel(title, category, query), level, `${query} -> ${title}`);
});

test("ลิงก์สินค้าตรง: รับหน้าสินค้า ไม่รับหน้าค้นหาหรือเว็บอื่น", () => {
  for (const [link, store] of [["https://shopee.co.th/หูฟัง-i.12.345?sp=1", "Shopee"], ["https://shopee.co.th/product/12/345", "Shopee"], ["https://www.lazada.co.th/products/x-i123-s456.html", "Lazada"], ["https://www.tiktok.com/view/product/17294", "TikTok"], ["https://shop.tiktok.com/th/pdp/x/17294", "TikTok"], ["https://www.tiktok.com/@a.b/video/73", "TikTok"]])
    assert.equal(parseProductLink(link)?.store, store, link);
  assert.ok(!parseProductLink("https://shopee.co.th/x-i.12.345?sp=1").url.includes("?"));
  for (const link of ["https://shopee.co.th/search?keyword=x", "https://www.lazada.co.th/tag/x/", "https://www.tiktok.com/discover/x", "https://www.tiktok.com/@a", "https://evil.example/x-i.1.2", "javascript:alert(1)"])
    assert.equal(parseProductLink(link), null, link);
});
test("สินค้าอันแรก: เลือก 1 แถม 1 ก่อน แล้วหน้าสินค้าก่อนคลิป", () => {
  const clip = "https://www.tiktok.com/@a/video/1", page = "https://www.tiktok.com/view/product/2";
  const pick = (list) => firstProducts(list, deal)[0].link;
  assert.equal(pick([{ name: "หูฟัง", link: page }, { name: "หูฟัง 1 แถม 1", link: clip }]), clip);
  assert.equal(pick([{ name: "หูฟัง 1 แถม 1", link: clip }, { name: "หูฟัง 1 แถม 1", link: page }]), page);
  assert.equal(firstProducts([{ name: "หูฟัง", link: page }], deal)[0].promo, false);
  assert.deepEqual(firstProducts(null, deal), []);
});
test("ร้านที่ไม่มีราคาได้ลิงก์สินค้าอันแรก โดยค้นเพิ่มครั้งเดียว", async () => {
  const urls = [], cache = new Map();
  const ask = (second) => answerProducts({ params: new URLSearchParams({ q: "หูฟัง", p: "bogo" }), client: "first", options: { apiKey: "K", appId: "", secret: "", cache, fetchImpl: async (url) => {
    const search = new URL(url).searchParams;
    urls.push(search);
    return search.get("engine") === "google" ? second : { ok: true, status: 200, json: async () => results };
  } } });
  const failed = await ask({ ok: false, status: 429 });
  assert.equal(failed.headers["Cache-Control"], "no-store");
  assert.equal(failed.body.products.length, 3);
  const good = await ask({ ok: true, status: 200, json: async () => ({ organic_results: [{ title: "หูฟัง 1 แถม 1", link: "https://www.tiktok.com/view/product/9" }] }) });
  assert.equal(urls.at(-1).get("q"), "หูฟัง 1 แถม 1 (site:tiktok.com)");
  assert.equal(good.body.first[0].link, "https://www.tiktok.com/view/product/9");
  assert.match(good.headers["Cache-Control"], /s-maxage/);
  const calls = urls.length;
  await ask(null);
  assert.equal(urls.length, calls);
});

test("สินค้าต้องตรงชนิดและยี่ห้อที่ขอ", () => {
  const fits = (query, name) => isAskedFor(name, parseDealQuery(query));
  const right = [
    ["ลิป dior", "Dior Addict Lip Glow 3.2g"], ["ลิป dior", "ดิออร์ ลิปสติก Rouge"], ["ลิป dior", "เซ็ตลิป Dior แท้"], ["ลิปดิออร์", "DIOR ลิปบาล์ม"],
    ["หูฟัง", "โปร 1แถม1 หูฟังไร้สาย"], ["หูฟัง sony", "หูฟังโซนี่ WH-CH520"], ["jeans", "กางเกงยีนส์ 1 แถม 1"],
  ];
  const wrong = [
    ["ลิป dior", "1 แถม 1 (ได้ 2 ขวด) #น้ำหอมดีว่า 35 มล. กลิ่นฮิต จัดโปรสุดคุ้ม"], ["ลิป dior", "น้ำหอม Dior Sauvage"], ["ลิป dior", "ลิปสติก MAC 1 แถม 1"],
    ["ลิป", "คลิปหนีบกระดาษ 1 แถม 1"], ["ลิป", "หลอดไฟฟิลิปส์"], ["หูฟัง", "จุกหูฟัง 1 แถม 1"], ["หูฟัง sony", "หูฟัง JBL 1 แถม 1"], ["jeans", "เสื้อยีนส์"],
  ];
  for (const [query, name] of right) assert.equal(fits(query, name), true, `${query} -> ${name}`);
  for (const [query, name] of wrong) assert.equal(fits(query, name), false, `${query} -> ${name}`);
});
test("ร้านที่ไม่มี 1 แถม 1 ได้สินค้าที่ตรงแทน และมีป้ายบอก", () => {
  const lip = parseDealQuery("ลิป dior");
  const list = [["น้ำหอม 1 แถม 1", 210, "Shopee"], ["Dior Lip Glow", 1500, "Shopee"], ["ลิป Dior", 900, "Lazada"], ["ลิป Dior 1 แถม 1", 1800, "Lazada"]]
    .map(([name, price, store], i) => ({ name, price, store, link: store === "Shopee" ? `https://shopee.co.th/x-i.1.${i}` : `https://www.lazada.co.th/products/x-${i}.html` }));
  assert.deepEqual(cleanProducts(fittingProducts(list, lip), lip).map((item) => [item.name, item.promo]), [["Dior Lip Glow", false], ["ลิป Dior 1 แถม 1", true]]);
});

test("เตือนเมื่อสินค้าแบรนด์ถูกผิดปกติ", () => {
  const flagged = (query, prices) => {
    const wanted = parseDealQuery(query);
    return cleanProducts(prices.map((price, i) => ({ name: "x", price, link: `https://shopee.co.th/x-i.1.${i}` })), wanted).filter((item) => item.tooCheap).map((item) => item.price);
  };
  assert.deepEqual(flagged("ลิป dior", [349, 1000, 1824, 2000, 2150]), [349]);
  assert.deepEqual(flagged("ลิปดิออร์", [349, 1824, 2000]), [349]);
  assert.deepEqual(flagged("ลิป dior ไม่เกิน 500", [349, 1000, 1824, 2000, 2150]), [349]);
  assert.deepEqual(flagged("ลิป dior", [1500, 1824, 2000]), []);
  assert.deepEqual(flagged("ลิป dior", [349, 2000]), []);
  assert.deepEqual(flagged("หูฟังไร้สาย", [55, 500, 600]), []);
  assert.deepEqual(flagged("airpods", [199, 4500, 5000]), [199]);
});

test("ไม่ตัดตัวอักษรของชื่อสินค้า", () => {
  const cut = { "อยากได้ของขวัญให้แฟน งบ 500": "ของขวัญให้แฟน", "ของเล่นแมว": "ของเล่น แมว", "หารองเท้า": "รองเท้า", "หาร่ม": "ร่ม", "หาหูฟัง": "หูฟัง", "ขอหูฟัง": "หูฟัง", "หารหูฟัง": "หูฟัง", "หารเสื้อ": "เสื้อ", "หาร Netflix": "Netflix", "หายาสีฟัน": "ยาสีฟัน", "ผ้าไหม": "ผ้าไหม", "มีหูฟังไหม": "มีหูฟัง", "ผงซักฟอก ไม่เกิน 200": "ผงซักฟอก", "หาราวตากผ้า": "ราวตากผ้า", "หารถเข็น": "รถเข็น" };
  for (const [query, keywords] of Object.entries(cut)) assert.equal(parseDealQuery(query).keywords.replace(/\s/gu, ""), keywords.replace(/\s/gu, ""), query);
  assert.equal(matchLevel("น้ำยาซักผ้า 1 แถม 1", "", "ผงซักฟอก"), 0);
});

test("คำถามเรื่องเว็บไม่ถูกเอาไปค้นเป็นสินค้า", () => {
  const topics = (text) => readChatMessage(text, { keywords: "หูฟัง" }).topics?.join() || readChatMessage(text).kind;
  const asked = { "มันคืออะไร โกงไหม": "what,safe", "หารกันยังไง": "how", "โกงไหม": "safe", "เว็บนี้ปลอดภัยไหม": "safe", "จ่ายเงินยังไง": "pay", "ของไม่มาทำไง": "refund", "มีค่าธรรมเนียมไหม": "fee", "ใช้ยังไง": "how", "How does it work?": "how", "Is it safe?": "safe", "ทำไมฟ้าสีฟ้า": "unknown" };
  for (const [text, want] of Object.entries(asked)) assert.equal(topics(text), want, text);
  for (const text of ["หูฟัง", "ต้นโกงกาง", "อาหารแมว", "กระเป๋าเงิน", "กล่องของขวัญ", "กรรไกรปลอดภัย", "เสื้อยืด ไม่เกิน 200 บาท", "T-shirt under 200 baht", "ลิป dior"]) assert.equal(readChatMessage(text).kind, "search", text);
  assert.equal(readChatMessage("ขอบคุณครับ").kind, "thanks");
});

test("ถามต่อจากสินค้าล่าสุดได้", () => {
  const last = { keywords: "หูฟังบลูทูธ", promo: "bogo", maxPrice: 300 };
  for (const text of ["มีถูกกว่านี้ไหม", "ถูกกว่านี้มีไหม", "ขอถูกกว่านี้หน่อย", "แพงไป", "แพงจัง", "cheaper?"]) assert.equal(readChatMessage(text, last).kind, "cheaper", text);
  assert.equal(readChatMessage("หูฟังถูกกว่านี้", last).kind, "search");
  const black = readChatMessage("มีสีดำไหม", last);
  assert.equal(black.deal.keywords, "หูฟังบลูทูธ สีดำ");
  assert.equal(black.deal.maxPrice, 300);
  assert.equal(readChatMessage("สีไม้", last).deal.keywords, "สีไม้");
});

test("ตอบเรื่องเว็บได้หลายเรื่อง และไม่เอาเรื่องอื่นไปค้นเป็นสินค้า", () => {
  const asked = { "มันคือไร": "what", "หัวกลุ่มได้เงินตอนไหน": "payout", "สร้างกลุ่มยังไง": "create", "ออกจากกลุ่มได้ไหม": "leave", "ต้องสมัครไหม": "login", "แพ็กเกจราคาเท่าไหร่": "plus", "ติดต่อแอดมินยังไง": "contact", "ของแท้ไหม": "prices", "How do I pay?": "pay", "เธอชื่ออะไร": "unknown", "รักนะ": "unknown", "กินอะไรดี": "unknown", "555": "unknown", "Who are you": "unknown" };
  for (const [text, want] of Object.entries(asked)) assert.equal(readChatMessage(text).topics?.join(), want, text);
  for (const text of ["หูฟังรุ่นไหนดี", "ครีมรักแร้", "น้ำยารักษาสิว", "กระเป๋าของแท้", "กระดาษติดผนัง", "เครื่องพิมพ์ plus size", "สบู่"]) assert.equal(readChatMessage(text).kind, "search", text);
});

test("AI เลือกได้แค่คำตอบที่เตรียมไว้ ไม่ได้เขียนคำตอบเอง", async () => {
  assert.deepEqual(helpFrom({ kind: "site", topics: ["pay", "pay", "made-up", "safe", "how"] }), ["pay", "safe"]);
  assert.deepEqual(helpFrom({ kind: "site", topics: ["โอนมาที่บัญชีนี้"] }), ["unknown"]);
  assert.deepEqual(helpFrom({ kind: "other", topics: ["pay"] }), ["unknown"]);
  assert.equal(helpFrom({ kind: "product", topics: [] }), null);
  const base = { apiKey: "TEST_KEY", allow: () => true };
  const site = await searchDeal({ ...base, query: "ถ้าเพื่อนเบี้ยวจะเป็นไร", cache: new Map(), fetchImpl: answer({ kind: "site", topics: ["safe"], keywords: "", promo: "none", maxPrice: 0 }) });
  assert.deepEqual(site.help, ["safe"]);
  const product = await searchDeal({ ...base, query: "หูฟัง", cache: new Map(), fetchImpl: answer({ kind: "product", topics: [], keywords: "หูฟัง", promo: "none", maxPrice: 0 }) });
  assert.equal(product.help, undefined);
  assert.equal(product.deal.keywords, "หูฟัง");
});
