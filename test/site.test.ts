import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const root = path.join(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const files = ["index.html", "privacy/index.html", "support/index.html", "terms/index.html"];
const read = (file: string) => readFileSync(path.join(dist, file), "utf8");
const SITE = "https://hule.kairosaitech.com";
const urlOf = (file: string) => (file === "index.html" ? "/" : `/${path.dirname(file)}/`);
const ldJson = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;

test("every local link and asset exists", () => {
  for (const file of files) {
    const html = read(file);
    for (const [, url] of html.matchAll(/(?:href|src|srcset)="(\/[^"#]*)"/g)) {
      const target = url.endsWith("/") ? `${url}index.html` : url;
      assert.ok(existsSync(path.join(dist, target)), `${file} links to missing ${url}`);
    }
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) {
      assert.ok(html.includes(`id="${id}"`), `${file} has no #${id}`);
    }
  }
});

test("the heading font covers every character on the site", () => {
  const covered = new Set(readFileSync(path.join(root, "public/fonts/chars.txt"), "utf8"));
  const missing = new Set(
    files.flatMap((file) => [...read(file).replace(/\s/g, "")]).filter((c) => !covered.has(c)),
  );
  assert.deepEqual([...missing], []);
});

test("no page claims photo recognition or has unfilled placeholders", () => {
  for (const file of files) {
    assert.doesNotMatch(read(file), /拍照|相簿|辨識|\{\{|—|–/, file);
  }
});

test("policy text is in the markup", () => {
  assert.match(read("privacy/index.html"), /不收集、不上傳任何個人資料/);
  assert.match(read("support/index.html"), /support@kairosaitech\.com/);
});

test("the product name keeps its space", () => {
  for (const file of files) assert.doesNotMatch(read(file), /胡了完整版/, file);
});

test("pages load nothing from another origin and run no code", () => {
  const sameOrigin = new RegExp(`^(\\/(?!\\/)|#|mailto:|${SITE}(/|$))`);
  for (const file of files) {
    const html = read(file).replace(ldJson, "");
    assert.doesNotMatch(
      html,
      /<(script|iframe|object|embed|form|base)\b|http-equiv|\sstyle=|<style\b|\son\w+=/i,
      file,
    );
    for (const [, tag] of html.matchAll(/<((?!a\s)[a-z][^>]*)>/gi)) {
      for (const [, url] of tag.matchAll(/\s(?:href|src|srcset|poster)="([^"]*)"/gi)) {
        assert.match(url, sameOrigin, `${file} loads ${url}`);
      }
    }
  }
  const css = readFileSync(path.join(dist, "styles.css"), "utf8");
  assert.doesNotMatch(css, /@import/i);
  for (const [, url] of css.matchAll(/url\(\s*["']?([^"')]*)/gi)) {
    assert.match(url, sameOrigin, `styles.css loads ${url}`);
  }
});

test("purchase wording describes the subscription and the buyout", () => {
  const text = files.map(read).join("\n");
  assert.match(text, /自動續訂/);
  assert.match(text, /訂閱項目/);
  assert.match(text, /買斷/);
  assert.doesNotMatch(
    text,
    /非訂閱|(?<!買斷是)一次購買，不是訂閱|一次性購買|one-time (in-app )?purchase/i,
  );
});

test("the terms page keeps the EULA link and the renewal disclosure", () => {
  const html = read("terms/index.html");
  assert.match(
    html,
    /href="https:\/\/www\.apple\.com\/legal\/internet-services\/itunes\/dev\/stdeula\/"/,
  );
  assert.match(html, /到期前至少\s*24\s*小時取消/);
  assert.match(html, /取消後可用到當期結束/);
  assert.match(html, /買斷是一次購買，不是訂閱/);
  assert.match(html, /恢復購買/);
});

test("pages that name the monthly plan also name the yearly plan", () => {
  for (const file of files) {
    const html = read(file);
    if (/月費|monthly/i.test(html)) assert.match(html, /年費|按年|yearly/i, file);
  }
});

test("every page has a canonical URL, social tags and a unique title and description", () => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const file of files) {
    const html = read(file);
    const url = `${SITE}${urlOf(file)}`;
    assert.match(html, new RegExp(`<link rel="canonical" href="${url}">`), file);
    assert.match(html, new RegExp(`<meta property="og:url" content="${url}">`), file);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image">/, file);
    titles.add(html.match(/<title>([^<]+)<\/title>/)?.[1] ?? "");
    descriptions.add(html.match(/<meta name="description" content="([^"]+)">/)?.[1] ?? "");
    const image = html.match(/<meta property="og:image" content="([^"]+)">/)?.[1] ?? "";
    assert.ok(image.startsWith(`${SITE}/`), `${file} og:image ${image}`);
    assert.ok(existsSync(path.join(dist, image.slice(SITE.length))), `${file} missing ${image}`);
  }
  assert.equal(titles.size, files.length);
  assert.equal(descriptions.size, files.length);
  assert.ok(!titles.has("") && !descriptions.has(""));
});

test("structured data is valid JSON for the app", () => {
  const blocks = [...read("index.html").matchAll(ldJson)].map((m) => JSON.parse(m[1]));
  assert.equal(blocks.length, 1);
  const types = blocks[0]["@graph"].map((node: { "@type": string }) => node["@type"]);
  assert.deepEqual(types, ["WebSite", "MobileApplication"]);
  for (const file of files.slice(1)) assert.doesNotMatch(read(file), ldJson, file);
});

test("the nav reaches every page and every home section", () => {
  const targets = ["/#how", "/#rules", "/#plans", "/support/", "/privacy/", "/terms/"];
  for (const file of files) {
    const nav = read(file).match(/<nav[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
    for (const href of targets)
      assert.ok(nav.includes(`href="${href}"`), `${file} nav lacks ${href}`);
    if (file !== "index.html")
      assert.match(nav, new RegExp(`href="${urlOf(file)}" aria-current="page"`), file);
  }
  for (const id of ["how", "rules", "plans"])
    assert.match(read("index.html"), new RegExp(`id="${id}"`));
});

test("crawler files list the pages and point at the sitemap", () => {
  const sitemap = read("sitemap.xml");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual([...locs].sort(), files.map((file) => `${SITE}${urlOf(file)}`).sort());
  const robots = read("robots.txt");
  assert.match(robots, new RegExp(`^Sitemap: ${SITE}/sitemap\\.xml$`, "m"));
  assert.doesNotMatch(robots, /^Disallow: \/\s*$/m);
  const llms = read("llms.txt");
  assert.match(llms, /^# 胡了/);
  for (const [, url] of llms.matchAll(/\((https:\/\/[^)]+)\)/g)) {
    assert.ok(locs.includes(url), `llms.txt links to ${url}, which is not in the sitemap`);
  }
});

test("the home hero animates only when motion is allowed", () => {
  const css = read("styles.css");
  const gate = css.indexOf("@media (prefers-reduced-motion: no-preference)");
  assert.ok(gate > 0);
  assert.equal(css.slice(0, gate).includes("animation"), false);
  const html = read("index.html");
  assert.equal(
    (html.match(/<div class="phone cycle">[\s\S]*?<\/div>/)?.[0].match(/<img/g) ?? []).length,
    3,
  );
  assert.match(html, /<ul class="chips" aria-hidden="true">/);
});
