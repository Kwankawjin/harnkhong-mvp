import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { defineConfig } from "vite";
import { PAGES, headHtml, noscriptHtml, pageHtml, robotsTxt, sitemapXml } from "./src/seo.js";

// Writes a small HTML file for each public page, so link previews and search engines get the
// right title without running the app, plus robots.txt and sitemap.xml.
const seo = () => {
  let out;
  return {
    name: "harnkhong-seo",
    configResolved(config) {
      out = join(config.root, config.build.outDir);
    },
    transformIndexHtml: (html) => html.replace("<!--seo-head-->", headHtml).replace("<!--seo-noscript-->", noscriptHtml),
    async closeBundle() {
      const html = await readFile(join(out, "index.html"), "utf8").catch(() => null);
      if (html === null) return; // the build failed, and Vite reports that itself
      await writeFile(join(out, "robots.txt"), robotsTxt());
      await writeFile(join(out, "sitemap.xml"), sitemapXml());
      for (const path of Object.keys(PAGES).filter((item) => item !== "/")) {
        await mkdir(join(out, path), { recursive: true });
        await writeFile(join(out, path, "index.html"), pageHtml(html, path));
      }
    },
  };
};

export default defineConfig({ plugins: [seo()] });
