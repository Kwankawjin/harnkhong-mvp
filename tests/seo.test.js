import test from "node:test";
import assert from "node:assert/strict";
import { PAGES, SITE_URL, headHtml, pageHtml, pageMeta, robotsTxt, sitemapXml } from "../src/seo.js";

test("every public page has its own title and description in both languages", () => {
  for (const locale of ["th", "en"]) {
    const metas = Object.keys(PAGES).map((path) => pageMeta(path, { locale }));
    assert.equal(new Set(metas.map((meta) => meta.title)).size, metas.length);
    assert.equal(new Set(metas.map((meta) => meta.description)).size, metas.length);
    for (const meta of metas) assert.ok(meta.index && meta.canonical.startsWith(SITE_URL));
  }
});

test("personal pages and unknown addresses stay out of search results", () => {
  for (const path of ["/login", "/profile", "/my-groups", "/chat/1", "/orders/1", "/groups/create", "/groups/a/join", "/groups/a/chat", "/requests/new", "/requests/a/edit", "/nothing"]) {
    const meta = pageMeta(path, { heading: "x" });
    assert.equal(meta.index, false, path);
    assert.equal(meta.canonical, "", path);
  }
});

test("only public groups are listed, and a hidden group's name is not used", () => {
  const open = pageMeta("/groups/a", { heading: "หาร\n  หูฟัง", group: { visibility: "public" } });
  assert.equal(open.title, "หาร หูฟัง | HarnKhong");
  assert.equal(open.index, true);
  for (const group of [{ visibility: "link" }, { visibility: "private" }, null]) {
    const meta = pageMeta("/groups/a", { heading: "ลับ", group });
    assert.equal(meta.index, false);
    assert.ok(!meta.title.includes("ลับ"));
  }
  assert.equal(pageMeta("/groups/a").index, true, "no noindex while groups are loading");
});

test("static pages carry their own tags once, and the sitemap lists exactly the public pages", () => {
  const home = `<head>${headHtml()}</head>`;
  for (const path of Object.keys(PAGES).filter((item) => item !== "/")) {
    const html = pageHtml(home, path);
    assert.equal(html.split("<title>").length, 2);
    assert.ok(html.includes(`<title>${PAGES[path].th[0]} | HarnKhong</title>`));
    assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL}${path}" />`));
    assert.ok(!html.includes(PAGES["/"].th[0]));
  }
  assert.ok(!home.includes("canonical"));
  assert.deepEqual([...sitemapXml().matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]), Object.keys(PAGES).map((path) => SITE_URL + path));
  assert.ok(robotsTxt().includes(`Sitemap: ${SITE_URL}/sitemap.xml`));
});
