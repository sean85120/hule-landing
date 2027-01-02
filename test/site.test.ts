import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const root = path.join(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const files = ["index.html", "privacy/index.html", "support/index.html", "terms/index.html"];
const enFile = "en/index.html";
const everyPage = [...files, enFile];
const read = (file: string) => readFileSync(path.join(dist, file), "utf8");
const SITE = "https://hule.kairosaitech.com";
const urlOf = (file: string) => (file === "index.html" ? "/" : `/${path.dirname(file)}/`);
const ldJson = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
const ldText = (html: string) => [...html.matchAll(ldJson)].map((m) => m[1]).join("");

test("every local link and asset exists", () => {
  for (const file of everyPage) {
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
    [...everyPage, "404.html"]
      .flatMap((file) => [...read(file).replace(/\s/g, "")])
      .filter((c) => !covered.has(c)),
  );
  assert.deepEqual([...missing], []);
});

test("no page claims photo recognition or has unfilled placeholders", () => {
  for (const file of everyPage) {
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
  const sameOrigin = new RegExp(`^(\\/(?!\\/)|#|mailto:|${SITE.replace(/\./g, "\\.")}(/|$))`);
  for (const file of everyPage) {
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
  for (const file of everyPage) {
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
  assert.equal(titles.size, everyPage.length);
  assert.equal(descriptions.size, everyPage.length);
  assert.ok(!titles.has("") && !descriptions.has(""));
});

test("structured data is valid JSON for the app, the company and the FAQ", () => {
  const blocks = [...read("index.html").matchAll(ldJson)].map((m) => JSON.parse(m[1]));
  assert.equal(blocks.length, 1);
  const graph = blocks[0]["@graph"];
  const types = graph.map((node: { "@type": string }) => node["@type"]);
  assert.deepEqual(types, ["WebSite", "Organization", "MobileApplication", "FAQPage"]);
  const comingSoon = read("index.html").includes("即將上架");
  const app = graph[2];
  assert.equal("offers" in app, !comingSoon);
  assert.doesNotMatch(JSON.stringify(app), /aggregateRating/);
  assert.equal("installUrl" in app, !comingSoon);
  assert.equal(graph[1].email, "support@kairosaitech.com");
  assert.equal(/尚未在 App Store 上架/.test(read("llms.txt")), comingSoon);
  for (const file of files.slice(1)) assert.doesNotMatch(read(file), ldJson, file);

  const html = read("index.html");
  const section = html.match(/<section class="faq"[\s\S]*?<\/section>/)?.[0] ?? "";
  const text = (s: string) =>
    s
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim();
  const visible = [...section.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map(
    ([, q, a]) => [text(q), text(a)],
  );
  const faq = graph[3].mainEntity.map((q: { name: string; acceptedAnswer: { text: string } }) => [
    q.name,
    q.acceptedAnswer.text,
  ]);
  assert.equal(visible.length, (section.match(/<dt\b/g) ?? []).length);
  assert.ok(visible.length >= 8);
  assert.doesNotMatch(ldText(html), /</);
  assert.deepEqual(faq, visible);
});

test("the plans section shows every price, and the FAQ, JSON-LD and llms files agree", () => {
  const html = read("index.html");
  const plans = html.match(/<section class="price" id="plans">[\s\S]*?<\/section>/)?.[0] ?? "";
  const cards = [...plans.matchAll(/<h3>([^<]+)<\/h3>\s*<p class="amount">([\s\S]*?)<\/p>/g)].map(
    ([, name, amount]) => [
      name,
      amount
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    ],
  );
  assert.deepEqual(cards, [
    ["免費", "NT$0"],
    ["月費", "NT$30 ／月"],
    ["年費", "NT$300 ／年"],
    ["買斷", "NT$450"],
  ]);
  assert.match(plans, /3 天免費試用/);
  assert.match(plans, /自動續訂/);
  assert.match(plans, /到期前至少 24\s*小時取消/);
  assert.match(plans, /買斷不是訂閱/);
  assert.match(plans, /href="\/terms\/"/);
  for (const price of ["NT$30", "NT$300", "NT$450"]) {
    for (const file of ["index.html", "llms.txt", "llms-full.txt"])
      assert.ok(read(file).includes(price), `${file} lacks ${price}`);
  }
});

test("every page has a footer with the contact email, links and a copyright line", () => {
  for (const file of files) {
    const footer = read(file).match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? "";
    assert.match(footer, /href="mailto:support@kairosaitech\.com"/, file);
    assert.match(footer, /© \d{4} Kairos\.ai Co\., Ltd\. All rights reserved\./, file);
    for (const href of ["/#plans", "/#faq", "/support/", "/privacy/", "/terms/"])
      assert.ok(footer.includes(`href="${href}"`), `${file} footer lacks ${href}`);
  }
  assert.match(read("index.html"), /id="faq"/);
});

test("the 404 page is not indexed, not in the sitemap, and the others link the touch icon", () => {
  const html = read("404.html");
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(html, /rel="canonical"|og:url/);
  assert.doesNotMatch(read("sitemap.xml"), /404/);
  for (const file of files)
    assert.match(read(file), /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png">/, file);
  for (const [icon, size] of [
    ["apple-touch-icon.png", 180],
    ["icon-512.png", 512],
  ] as const) {
    const png = readFileSync(path.join(dist, icon));
    assert.equal(png.readUInt32BE(16), size, icon);
    assert.equal(png.readUInt32BE(20), size, icon);
  }
});

test("llms-full.txt carries every page as plain text", () => {
  const full = read("llms-full.txt");
  assert.match(full, /^# 胡了/);
  assert.doesNotMatch(full, /<[a-z/]|&#|\{\{/i);
  for (const word of ["清一色", "大三元", "常見問題", "使用條款", "隱私權政策", "NT$450"])
    assert.ok(full.includes(word), `llms-full.txt lacks ${word}`);
  for (const file of everyPage) assert.ok(full.includes(`${SITE}${urlOf(file)}`), file);
});

test("the nav reaches every page and every home section", () => {
  const targets = ["/#how", "/#rules", "/#plans", "/support/", "/privacy/", "/terms/"];
  for (const file of files) {
    const nav = read(file).match(/<nav[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
    for (const href of targets)
      assert.ok(nav.includes(`href="${href}"`), `${file} nav lacks ${href}`);
    const current = [...nav.matchAll(/href="([^"]+)" aria-current="page"/g)].map((m) => m[1]);
    assert.deepEqual(current, file === "index.html" ? [] : [urlOf(file)], file);
  }
  for (const id of ["how", "rules", "plans"])
    assert.match(read("index.html"), new RegExp(`id="${id}"`));
});

test("crawler files list the pages and point at the sitemap", () => {
  const sitemap = read("sitemap.xml");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual([...locs].sort(), everyPage.map((file) => `${SITE}${urlOf(file)}`).sort());
  const robots = read("robots.txt");
  assert.match(robots, new RegExp(`^Sitemap: ${SITE}/sitemap\\.xml$`, "m"));
  assert.doesNotMatch(robots, /^Disallow: \/\s*$/m);
  const llms = read("llms.txt");
  assert.match(llms, /^# 胡了/);
  for (const [, url] of llms.matchAll(/\((https:\/\/[^)]+)\)/g)) {
    if (url === `${SITE}/llms-full.txt`) continue;
    assert.ok(locs.includes(url), `llms.txt links to ${url}, which is not in the sitemap`);
  }
  assert.ok(llms.includes(`${SITE}/llms-full.txt`));
});

test("the home hero animates only when motion is allowed", () => {
  const css = read("styles.css");
  const gate = css.indexOf("@media (prefers-reduced-motion: no-preference)");
  assert.ok(gate > 0);
  let depth = 0;
  let end = css.indexOf("{", gate);
  for (let i = end; i < css.length; i++) {
    if (css[i] === "{") depth++;
    if (css[i] === "}" && --depth === 0) {
      end = i + 1;
      break;
    }
  }
  const outside = css.slice(0, gate) + css.slice(end);
  assert.doesNotMatch(outside, /animation|transition|scroll-behavior/);
  const html = read("index.html");
  assert.equal(
    (html.match(/<div class="phone cycle">[\s\S]*?<\/div>/)?.[0].match(/<img/g) ?? []).length,
    3,
  );
  assert.match(html, /<ul class="chips" aria-hidden="true">/);
});

test("the sticky header does not hide focus or the first hero image loads first", () => {
  assert.match(read("styles.css"), /html\s*{\s*scroll-padding-top:/);
  const cycle = read("index.html").match(/<div class="phone cycle">[\s\S]*?<\/div>/)?.[0] ?? "";
  const imgs = [...cycle.matchAll(/<img[^>]*>/g)].map((m) => m[0]);
  assert.doesNotMatch(imgs[0], /loading=/);
  for (const img of imgs.slice(1)) assert.match(img, /loading="lazy"/);
});

test("og.png is the 1200 by 630 image the tags promise", () => {
  const png = readFileSync(path.join(dist, "og.png"));
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  assert.match(read("index.html"), /og:image:width" content="1200"/);
  assert.match(read("index.html"), /og:image:height" content="630"/);
});

test("the rule table lists all 40 rules once each, grouped by tai", () => {
  const html = read("index.html");
  const groups = [...html.matchAll(/<section class="rule-group">([\s\S]*?)<\/section>/g)].map(
    (m) => m[1],
  );
  const tais = groups.map((g) => Number(g.match(/<h3><b>(\d+)<\/b>/)?.[1]));
  assert.deepEqual(
    tais,
    [...tais].sort((a, b) => a - b),
  );
  assert.equal(new Set(tais).size, tais.length);
  const names = groups.flatMap((g) => [...g.matchAll(/<dt>(.*?)<\/dt>/g)].map((m) => m[1]));
  assert.equal(names.length, 40);
  assert.equal(new Set(names).size, 40);
  const byTai: Record<number, string[]> = {
    1: "莊家 圈風 門風 風牌 正花 花槓 花牌 三元牌 門清 自摸 槓上開花 海底撈月 河底撈魚 搶槓 獨聽 全求人 明槓".split(
      " ",
    ),
    2: "連莊 槓上自摸 暗槓 平胡 無字無花 三暗刻".split(" "),
    3: ["門清自摸"],
    4: "碰碰胡 混一色 小三元".split(" "),
    5: ["四暗刻"],
    8: "五暗刻 清一色 字一色 大三元 小四喜 七搶一 八仙過海 天聽 地聽".split(" "),
    16: ["大四喜", "地胡"],
    24: ["天胡"],
  };
  const found: Record<number, string[]> = {};
  groups.forEach((g, i) => {
    found[tais[i]] = [...g.matchAll(/<dt>(.*?)<\/dt>/g)].map((m) => m[1]);
  });
  for (const tai of Object.keys(byTai)) {
    assert.deepEqual(
      [...(found[Number(tai)] ?? [])].sort(),
      [...byTai[Number(tai)]].sort(),
      `${tai} 台`,
    );
  }
});

test("tai numbers stay readable in dark mode", () => {
  const css = read("styles.css");
  assert.match(css, /prefers-color-scheme: dark\)\s*{\s*:root\s*{[^}]*--num:\s*#[0-9a-f]{6}/);
  for (const selector of [".lines b", ".rule-group h3 b"]) {
    const rule = css.match(new RegExp(`${selector.replace(".", "\\.")}[^{]*{([^}]*)}`))?.[1] ?? "";
    assert.match(rule, /color:\s*var\(--num\)/, selector);
  }
});

test("each sample's tai lines add up to its total", () => {
  const html = read("index.html");
  const samples = [...html.matchAll(/<article class="sample">([\s\S]*?)<\/article>/g)].map(
    (m) => m[1],
  );
  assert.equal(samples.length, 3);
  for (const sample of samples) {
    const lines = [...sample.matchAll(/<li><span>[^<]+<\/span><b>(\d+) 台<\/b><\/li>/g)].map((m) =>
      Number(m[1]),
    );
    const total = Number(sample.match(/class="sum">合計 <b>(\d+) 台<\/b>/)?.[1]);
    assert.ok(lines.length >= 2);
    assert.equal(
      lines.reduce((a, b) => a + b, 0),
      total,
    );
  }
});

test("every app screenshot has a light and a dark version and alt text", () => {
  for (const file of everyPage) {
    const html = read(file);
    for (const picture of html.matchAll(/<picture[\s\S]*?<\/picture>/g)) {
      const light = picture[0].match(/<img[^>]*src="\/screens\/([^"]+)-light\.jpg"/)?.[1];
      if (!light) continue;
      assert.match(picture[0], new RegExp(`srcset="/screens/${light}-dark\\.jpg"`), light);
      if (!/aria-hidden="true"/.test(picture[0])) {
        assert.match(picture[0], /alt="[^"]{6,}"/, `${light} needs alt text`);
      }
    }
  }
  const home = read("index.html");
  for (const shot of ["home", "hand", "round", "result", "rules", "settings"]) {
    assert.match(home, new RegExp(`/screens/${shot}-light\\.jpg`));
  }
});

test("the English page is linked both ways and stays in English", () => {
  const en = read(enFile);
  const zh = read("index.html");
  assert.match(en, /<html lang="en">/);
  assert.match(en, /<meta property="og:locale" content="en_US">/);
  for (const html of [en, zh]) {
    assert.match(html, new RegExp(`<link rel="alternate" hreflang="zh-Hant-TW" href="${SITE}/">`));
    assert.match(html, new RegExp(`<link rel="alternate" hreflang="en" href="${SITE}/en/">`));
    assert.match(html, new RegExp(`<link rel="alternate" hreflang="x-default" href="${SITE}/">`));
  }
  assert.match(en, new RegExp(`<link rel="canonical" href="${SITE}/en/">`));
  for (const file of files) {
    const nav = read(file).match(/<nav[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
    assert.ok(nav.includes('href="/en/"'), `${file} nav lacks the English link`);
  }
  const nav = en.match(/<nav[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
  for (const href of [
    "/en/#how",
    "/en/#rules",
    "/en/#plans",
    "/en/#faq",
    "/support/",
    "/privacy/",
    "/terms/",
    "/",
  ])
    assert.ok(nav.includes(`href="${href}"`), `English nav lacks ${href}`);
  const footer = en.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? "";
  assert.match(footer, /href="mailto:support@kairosaitech\.com"/);
  assert.match(footer, /© \d{4} Kairos\.ai Co\., Ltd\. All rights reserved\./);
  const comingSoon = zh.includes("即將上架");
  assert.match(en, comingSoon ? /Coming soon to the App Store/ : /Download on the App Store/);
});

test("the English plans show the USD prices and the renewal terms", () => {
  const html = read(enFile);
  const plans = html.match(/<section class="price" id="plans">[\s\S]*?<\/section>/)?.[0] ?? "";
  const cards = [...plans.matchAll(/<h3>([^<]+)<\/h3>\s*<p class="amount">([\s\S]*?)<\/p>/g)].map(
    ([, name, amount]) => [
      name,
      amount
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    ],
  );
  assert.deepEqual(cards, [
    ["Free", "US$0"],
    ["Monthly", "US$0.99 / month"],
    ["Yearly", "US$9.99 / year"],
    ["Lifetime", "US$14.99"],
  ]);
  assert.match(plans, /3-day free trial/);
  assert.match(plans, /at least 24 hours before/);
  assert.match(plans, /Not a subscription/);
  assert.match(plans, /NT\$30 a\s+month, NT\$300 a year, NT\$450 Lifetime/);
  assert.match(plans, /href="\/terms\/"/);
  const yearlySaving = (0.99 * 12 - 9.99).toFixed(2);
  assert.ok(plans.includes(`US$${yearlySaving} less than twelve monthly payments`));
  for (const file of ["llms.txt", "llms-full.txt"]) {
    const text = read(file);
    for (const price of ["US$0.99", "US$9.99", "US$14.99"])
      assert.ok(text.includes(price), `${file} lacks ${price}`);
  }
});

test("the English FAQ matches its JSON-LD", () => {
  const html = read(enFile);
  const blocks = [...html.matchAll(ldJson)].map((m) => JSON.parse(m[1]));
  assert.equal(blocks.length, 1);
  const graph = blocks[0]["@graph"];
  assert.deepEqual(
    graph.map((node: { "@type": string }) => node["@type"]),
    ["MobileApplication", "FAQPage"],
  );
  assert.equal(graph[0].inLanguage, "zh-Hant-TW");
  assert.equal(graph[1].inLanguage, "en");
  assert.equal("offers" in graph[0], !html.includes("Coming soon"));
  assert.doesNotMatch(ldText(html), /</);
  const section = html.match(/<section class="faq"[\s\S]*?<\/section>/)?.[0] ?? "";
  const text = (s: string) =>
    s
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim();
  const visible = [...section.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map(
    ([, q, a]) => [text(q), text(a)],
  );
  assert.equal(visible.length, (section.match(/<dt\b/g) ?? []).length);
  assert.ok(visible.length >= 8);
  const faq = graph[1].mainEntity.map((q: { name: string; acceptedAnswer: { text: string } }) => [
    q.name,
    q.acceptedAnswer.text,
  ]);
  assert.deepEqual(faq, visible);
});

test("the English page says the interface is Chinese and keeps its claims inside the policy", () => {
  const html = read(enFile);
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  assert.match(text, /interface is in Traditional Chinese for now/);
  assert.match(
    html,
    /<meta name="description" content="[^"]*interface is in Traditional Chinese\.">/,
  );
  assert.match(
    read("llms.txt"),
    /English overview of Hu Le \(the app's interface is Traditional Chinese\)/,
  );
  assert.match(text, /Is the app available in English\? Not yet\..*Traditional Chinese for now/);
  assert.doesNotMatch(text, /never uploaded(?! by the app)/);
  assert.doesNotMatch(html, /<a [^>]*\slang="[^"]*"[^>]*>\s*[A-Za-z]/);
  assert.match(html, /<span lang="zh-Hant-TW">恢復購買<\/span>/);
});

test("English payment facts are stated in the FAQ and the fine print, and only one way", () => {
  const html = read(enFile);
  const faq = html.match(/<section class="faq"[\s\S]*?<\/section>/)?.[0] ?? "";
  const fine = html.match(/<p class="fine">[\s\S]*?<\/p>/)?.[0] ?? "";
  const flat = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  for (const fact of [
    /US\$0\.99 a month, US\$9\.99 a year, or US\$14\.99 for Lifetime/,
    /3 days free on your first monthly or yearly subscription/,
    /Cancel at least 24 hours before it ends/,
    /otherwise the subscription starts automatically/,
    /Each Apple Account gets one trial/,
    /Cancel at least 24 hours before the period ends to stop renewal/,
    /Lifetime is not a subscription and never renews/,
  ])
    assert.match(flat(faq), fact);
  for (const fact of [
    /Monthly and yearly plans renew automatically/,
    /Cancel at least 24 hours before the period ends to stop renewal/,
    /you keep access until the period ends/,
    /nothing is charged during the trial/,
    /the subscription starts and is charged automatically/,
    /Each Apple Account gets one trial/,
  ])
    assert.match(flat(fine), fact);
  const all = flat(html);
  for (const [, n] of all.matchAll(/(\d+)[- ]days?\b/g)) assert.equal(n, "3", `trial length ${n}`);
  for (const [, n] of all.matchAll(/(\d+) hours\b/g)) assert.equal(n, "24", `notice ${n}`);
  assert.ok((all.match(/3-day|3 days/g) ?? []).length >= 3);
  assert.doesNotMatch(all, /US\$(?!0(?![.\d])|0\.99\b|9\.99\b|14\.99\b|1\.89\b)/);
});

test("Chinese payment facts are stated in the FAQ and the fine print, and only one way", () => {
  const html = read("index.html");
  const faq = html.match(/<section class="faq"[\s\S]*?<\/section>/)?.[0] ?? "";
  const fine = html.match(/<p class="fine">[\s\S]*?<\/p>/)?.[0] ?? "";
  const flat = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  for (const fact of [
    /月費 NT\$30、年費 NT\$300，或買斷 NT\$450/,
    /3 天免費試用/,
    /試用結束前至少 24 小時取消就不會被收費/,
    /每個 Apple 帳號只能試用一次/,
    /到期前至少 24 小時取消即可停止續訂/,
    /買斷不是訂閱，不會續訂/,
  ])
    assert.match(flat(faq), fact);
  for (const fact of [
    /月費與年費會自動續訂/,
    /到期前至少 24 小時取消即可停止續訂/,
    /取消後可用到當期結束/,
    /試用不扣款/,
    /每個 Apple 帳號只能試用一次/,
  ])
    assert.match(flat(fine), fact);
  const all = flat(html);
  for (const [, n] of all.matchAll(/(\d+) 天/g)) assert.equal(n, "3", `試用 ${n} 天`);
  for (const [, n] of all.matchAll(/至少 (\d+) 小時/g)) assert.equal(n, "24", `notice ${n}`);
});

test("English links point at anchors that exist and stay on the English page", () => {
  const html = read(enFile);
  for (const [, id] of html.matchAll(/href="\/en\/#([^"]+)"/g))
    assert.ok(html.includes(`id="${id}"`), `/en/#${id} has no target`);
  const footer = html.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? "";
  assert.doesNotMatch(footer, /href="\/#/);
  for (const id of ["plans", "faq"]) assert.ok(footer.includes(`href="/en/#${id}"`), id);
  assert.match(html, /<a class="brand" href="\/en\/"/);
  assert.match(read("index.html"), /<a class="brand" href="\/">/);
});
