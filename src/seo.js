// Titles, descriptions and indexing rules for search engines and link previews.
// vite.config.js uses the same list for the static pages, sitemap.xml and robots.txt.

// The one address search engines should show. Change it here when the site gets its own domain.
export const SITE_URL = "https://harnkhong.vercel.app";
export const SHARE_IMAGE = `${SITE_URL}/images/share.png`;

const BRAND = "HarnKhong";

// Pages that anyone can open and that should appear in search results.
export const PAGES = {
  "/": {
    th: ["หาคนหารของ 1 แถม 1 ค่าส่ง และแอปรายเดือน", "หาคนมาหารค่าของด้วยกัน ทั้งของ 1 แถม 1 ค่าส่ง และแอปรายเดือน เงินพักที่กองกลาง แอดมินตรวจสลิปทุกใบ คนร่วมหารไม่เสียค่าธรรมเนียม"],
    en: ["Split buy 1 get 1 deals, shipping and monthly apps", "Find people to split the cost of buy 1 get 1 deals, shipping and monthly apps. Money is held by the platform, an admin checks every slip, and buyers pay no fee."],
  },
  "/explore": {
    th: ["หาตี้หารของที่เปิดอยู่ตอนนี้", "ดูกลุ่มหารของที่ยังมีที่ว่าง เห็นราคาต่อคนก่อนเข้าร่วม ดูได้เลยไม่ต้องสมัคร"],
    en: ["Open groups to split with", "See groups that still have a free seat, with the price per person before you join. No account needed to look."],
  },
  "/deals": {
    th: ["หาของ 1 แถม 1 จาก Shopee, Lazada และ TikTok", "พิมพ์ชื่อสินค้า แล้วผู้ช่วยจะหาของ 1 แถม 1 จาก Shopee, Lazada และ TikTok มาเทียบราคา พร้อมเปิดกลุ่มหาคนหาร"],
    en: ["Find buy 1 get 1 deals on Shopee, Lazada and TikTok", "Type a product and compare buy 1 get 1 deals from Shopee, Lazada and TikTok, then start a group to split one."],
  },
  "/requests": {
    th: ["โพสต์หาคนหาร บอกของที่อยากได้", "บอกว่าอยากหารอะไร แล้วรอคนมาเสนอกลุ่ม หรือดูว่าตอนนี้คนอื่นกำลังหาอะไรอยู่"],
    en: ["Post what you want to split", "Say what you want to split and let others offer a group, or see what people are looking for now."],
  },
  "/subscription": {
    th: ["แพ็กเกจฟรีและ Plus", "ใช้ฟรีจัดการพร้อมกันได้ 2 กลุ่ม หรือ Plus เดือนละ 49 บาท จัดการได้ 5 กลุ่ม"],
    en: ["Free and Plus plans", "The free plan handles 2 groups at a time. Plus is 49 baht a month and handles 5."],
  },
};

const page = (path, locale) => {
  const [title, description] = PAGES[path][locale === "en" ? "en" : "th"];
  return { title: `${title} | ${BRAND}`, description };
};

/**
 * What the head of a page should say. `heading` is the page's own <h1>. `group` is the group
 * on a group page: null when it does not exist, undefined while groups are still loading.
 */
export function pageMeta(path, { locale = "th", heading = "", group } = {}) {
  if (Object.hasOwn(PAGES, path)) return { ...page(path, locale), index: true, canonical: SITE_URL + path };
  const home = page("/", locale), name = heading.replace(/\s+/g, " ").trim();
  const title = name ? `${name.slice(0, 70)} | ${BRAND}` : home.title;
  // A group reached only by an invitation link must never be listed.
  const isGroup = /^\/groups\/(?!create$)[^/]+$/.test(path), isRequest = /^\/requests\/(?!new$)[^/]+$/.test(path);
  const index = isGroup ? group === undefined || group?.visibility === "public" : isRequest;
  return { title: isGroup && group?.visibility !== "public" ? home.title : title, description: home.description, index, canonical: index ? SITE_URL + path : "" };
}

const escape = (text) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** The home page's HTML with another public page's title, description and address. */
export function pageHtml(html, path) {
  const from = page("/", "th"), to = page(path, "th");
  return html
    .replaceAll(escape(from.title), () => escape(to.title))
    .replaceAll(escape(from.description), () => escape(to.description))
    .replace("</head>", () => `  <link rel="canonical" href="${SITE_URL}${path}" />\n    <meta property="og:url" content="${SITE_URL}${path}" />\n  </head>`);
}

/** Head tags that every page is served with. index.html is also the fallback for unknown
 * addresses, so it has no canonical of its own: the app adds that when it opens a page. */
export function headHtml() {
  const { title, description } = page("/", "th");
  const site = { "@context": "https://schema.org", "@type": "WebSite", name: BRAND, alternateName: "หารของ", url: `${SITE_URL}/`, inLanguage: "th" };
  return `<title>${escape(title)}</title>
    <meta name="description" content="${escape(description)}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${BRAND}" />
    <meta property="og:locale" content="th_TH" />
    <meta property="og:title" content="${escape(title)}" />
    <meta property="og:description" content="${escape(description)}" />
    <meta property="og:image" content="${SHARE_IMAGE}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${JSON.stringify(site)}</script>`;
}

/** Shown only when scripts do not run. */
export const noscriptHtml = () =>
  `<noscript><h1>${escape(page("/", "th").title)}</h1><p>${escape(page("/", "th").description)}</p><ul>${Object.keys(PAGES).map((path) => `<li><a href="${path}">${escape(PAGES[path].th[0])}</a></li>`).join("")}</ul></noscript>`;

export const robotsTxt = () => `User-agent: *\nDisallow: /api/\nDisallow: /admin\n\nSitemap: ${SITE_URL}/sitemap.xml\n`;

export const sitemapXml = () =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(PAGES).map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`).join("\n")}\n</urlset>\n`;

/** Puts pageMeta into the open page. */
export function applyMeta(meta, doc = document) {
  const put = (selector, make, attribute, value) => {
    let element = doc.head.querySelector(selector);
    if (!value) return element?.remove();
    if (!element) doc.head.append((element = make()));
    element.setAttribute(attribute, value);
  };
  const tag = (name, attributes) => () => Object.assign(doc.createElement(name), attributes);
  const property = (name) => () => {
    const element = doc.createElement("meta");
    element.setAttribute("property", name);
    return element;
  };
  doc.title = meta.title;
  put('meta[name="description"]', tag("meta", { name: "description" }), "content", meta.description);
  put('meta[name="robots"]', tag("meta", { name: "robots" }), "content", meta.index ? "" : "noindex");
  put('link[rel="canonical"]', tag("link", { rel: "canonical" }), "href", meta.canonical);
  put('meta[property="og:title"]', property("og:title"), "content", meta.title);
  put('meta[property="og:description"]', property("og:description"), "content", meta.description);
  put('meta[property="og:url"]', property("og:url"), "content", meta.canonical);
}
