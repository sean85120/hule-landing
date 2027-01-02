import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const APP_STORE_URL = "";
const SITE = "https://hule.kairosaitech.com";
const NAME = "胡了";
const COMPANY = "Kairos.ai Co., Ltd.";
const EMAIL = "support@kairosaitech.com";
const YEAR = new Date().getFullYear();

const root = path.join(import.meta.dirname, "..");
const out = path.join(root, "dist");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

const storeFor = (en: boolean) =>
  APP_STORE_URL
    ? `<a class="store" href="${APP_STORE_URL}">${en ? "Download on the App Store" : "在 App Store 下載"}</a>`
    : `<span class="store">${en ? "Coming soon to the App Store" : "即將上架 App Store"}</span>`;

type Page = {
  source: string;
  target: string;
  title: string;
  description: string;
  heading: string;
  hidden?: boolean;
  lang?: "en";
};

const pages: Page[] = [
  {
    source: "index",
    target: "index.html",
    title: "胡了｜台灣十六張麻將計台 App",
    description:
      "胡了是台灣十六張麻將計台 App：點牌填這一局，一台一台列出名目，各家該付多少也算好。計台免費，不需帳號，也不需要網路。",
    heading: "",
  },
  {
    source: "privacy",
    target: "privacy/index.html",
    title: "隱私權政策｜胡了",
    description: "胡了 App 與本網站的隱私權政策。",
    heading: "隱私權政策",
  },
  {
    source: "terms",
    target: "terms/index.html",
    title: "使用條款｜胡了",
    description: "胡了 App 的使用條款、完整版與訂閱說明。",
    heading: "使用條款",
  },
  {
    source: "support",
    target: "support/index.html",
    title: "支援｜胡了",
    description: "胡了的使用方式、常見問題與聯絡信箱。",
    heading: "支援",
  },
  {
    source: "en",
    target: "en/index.html",
    title: "Hu Le | Taiwan 16-tile mahjong scorer for iPhone",
    description:
      "Hu Le scores Taiwanese 16-tile mahjong on iPhone: tap in the hand and it lists every tai and what each player owes. Scoring is free, with no account and no internet needed. The app's interface is in Traditional Chinese.",
    heading: "",
    lang: "en",
  },
  {
    source: "404",
    target: "404.html",
    title: "找不到頁面｜胡了",
    description: "找不到這一頁。",
    heading: "找不到這一頁",
    hidden: true,
  },
];

const cjk = "[\\u3000-\\u303f\\u4e00-\\u9fff\\uff00-\\uffef「」『』]";
const joinCjkLines = (html: string) =>
  html.replace(new RegExp(`(?<=${cjk})[ \\t]*\\n\\s*(?=${cjk})`, "g"), "");

const pathOf = (page: Page) =>
  page.target === "index.html" ? "/" : `/${path.dirname(page.target)}/`;

const ascii = (json: string) =>
  json.replace(/[^ -~]|</g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);

const entities = (text: string) =>
  text.replace(/&#32;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

const plain = (html: string) =>
  entities(html.replace(/<[^>]+>/g, ""))
    .replace(/\s+/g, " ")
    .trim();

const faqOf = (html: string) => {
  const section = html.match(/<section class="faq"[\s\S]*?<\/section>/)?.[0] ?? "";
  return [...section.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map(([, q, a]) => ({
    "@type": "Question",
    name: plain(q),
    acceptedAnswer: { "@type": "Answer", text: plain(a) },
  }));
};

const structuredData = (faq: ReturnType<typeof faqOf>) =>
  ascii(
    JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": `${SITE}/#website`,
          name: NAME,
          url: `${SITE}/`,
          inLanguage: "zh-Hant-TW",
          publisher: { "@id": `${SITE}/#org` },
        },
        {
          "@type": "Organization",
          "@id": `${SITE}/#org`,
          name: COMPANY,
          logo: `${SITE}/icon-512.png`,
          email: EMAIL,
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer support",
            email: EMAIL,
            availableLanguage: ["zh-Hant", "en"],
          },
        },
        {
          "@type": "MobileApplication",
          "@id": `${SITE}/#app`,
          name: NAME,
          alternateName: "Hu Le",
          url: `${SITE}/`,
          image: `${SITE}/og.png`,
          description: "台灣十六張麻將計台 App。點牌、填這一局，台數和各家該付多少馬上列出來。",
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "iOS",
          inLanguage: "zh-Hant-TW",
          isPartOf: { "@id": `${SITE}/#website` },
          author: { "@id": `${SITE}/#org` },
          publisher: { "@id": `${SITE}/#org` },
          featureList: [
            "台灣十六張麻將計台",
            "逐條列出台數名目與台數",
            "各家應付金額",
            "自訂台數規則（完整版）",
            "牌局紀錄（完整版）",
          ],
          ...(APP_STORE_URL
            ? {
                installUrl: APP_STORE_URL,
                offers: { "@type": "Offer", price: "0", priceCurrency: "TWD" },
              }
            : {}),
        },
        { "@type": "FAQPage", "@id": `${SITE}/#faq`, inLanguage: "zh-Hant-TW", mainEntity: faq },
      ],
    }),
  );

const structuredDataEn = (faq: ReturnType<typeof faqOf>) =>
  ascii(
    JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "MobileApplication",
          "@id": `${SITE}/#app`,
          name: "Hu Le",
          alternateName: NAME,
          url: `${SITE}/en/`,
          image: `${SITE}/og.png`,
          description:
            "Scoring app for Taiwanese 16-tile mahjong on iPhone. Tap in the hand and it lists every tai and what each player pays.",
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "iOS",
          inLanguage: "zh-Hant-TW",
          isPartOf: { "@id": `${SITE}/#website` },
          author: { "@id": `${SITE}/#org` },
          publisher: { "@id": `${SITE}/#org` },
          featureList: [
            "Taiwanese 16-tile mahjong scoring",
            "Every tai line listed with its value",
            "What each player pays",
            "Custom tai values (full version)",
            "Game history (full version)",
          ],
          ...(APP_STORE_URL
            ? {
                installUrl: APP_STORE_URL,
                offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
              }
            : {}),
        },
        { "@type": "FAQPage", "@id": `${SITE}/en/#faq`, inLanguage: "en", mainEntity: faq },
      ],
    }),
  );

const tabs = [
  { href: "/#how", label: "怎麼算", home: true },
  { href: "/#rules", label: "規則", home: true },
  { href: "/#plans", label: "方案", home: true },
  { href: "/support/", label: "支援" },
  { href: "/privacy/", label: "隱私權政策" },
  { href: "/terms/", label: "使用條款" },
  { href: "/en/", label: "English", lang: "en" },
];

const tabsEn = [
  { href: "/en/#how", label: "How it works" },
  { href: "/en/#rules", label: "Rules" },
  { href: "/en/#plans", label: "Plans" },
  { href: "/en/#faq", label: "FAQ" },
  { href: "/support/", label: "Support" },
  { href: "/privacy/", label: "Privacy" },
  { href: "/terms/", label: "Terms" },
  { href: "/", label: "中文", lang: "zh-Hant-TW" },
];

const footerFor = (en: boolean) =>
  en
    ? `<p class="foot-brand">Hu Le | Taiwan 16-tile mahjong scorer for iPhone</p>
<p>Contact: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
<nav aria-label="Footer">
<a href="/en/#plans">Plans and pricing</a>
<a href="/en/#faq">FAQ</a>
<a href="/support/">Support</a>
<a href="/privacy/">Privacy</a>
<a href="/terms/">Terms</a>
</nav>
<p class="copy">© ${YEAR} ${COMPANY} All rights reserved.</p>
<p class="copy">Apple, the App Store and iPhone are trademarks of Apple Inc.</p>`
    : `<p class="foot-brand">${NAME}｜台灣十六張麻將計台 App</p>
<p>聯絡信箱：<a href="mailto:${EMAIL}">${EMAIL}</a></p>
<nav aria-label="頁尾">
<a href="/#plans">方案與價格</a>
<a href="/#faq">常見問題</a>
<a href="/support/">支援</a>
<a href="/privacy/">隱私權政策</a>
<a href="/terms/">使用條款</a>
</nav>
<p class="copy">© ${YEAR} ${COMPANY} All rights reserved.</p>
<p class="copy">Apple、App Store 與 iPhone 為 Apple Inc. 的商標。</p>`;

const pageContent = (page: Page) =>
  joinCjkLines(read(`src/pages/${page.source}.html`)).replace(
    "{{STORE}}",
    storeFor(page.lang === "en"),
  );

const layout = (page: Page) => {
  const content = pageContent(page);
  const main = page.heading
    ? `<main class="doc">\n<h1>${page.heading}</h1>\n${content}</main>`
    : `<main>\n${content}</main>`;
  const url = `${SITE}${pathOf(page)}`;
  const en = page.lang === "en";
  const nav = (en ? tabsEn : tabs)
    .map((tab) => {
      const current = tab.href === pathOf(page) ? ' aria-current="page"' : "";
      const lang = "lang" in tab ? ` lang="${tab.lang}" hreflang="${tab.lang}"` : "";
      return `<a href="${tab.href}"${lang}${current}>${tab.label}</a>`;
    })
    .join("\n");
  const ld =
    page.source === "index"
      ? `\n<script type="application/ld+json">${structuredData(faqOf(content))}</script>`
      : en
        ? `\n<script type="application/ld+json">${structuredDataEn(faqOf(content))}</script>`
        : "";
  const twin = page.source === "index" || en;
  const alternates = twin
    ? `<link rel="alternate" hreflang="zh-Hant-TW" href="${SITE}/">
<link rel="alternate" hreflang="en" href="${SITE}/en/">
<link rel="alternate" hreflang="x-default" href="${SITE}/">
`
    : `<link rel="alternate" hreflang="zh-Hant-TW" href="${url}">
<link rel="alternate" hreflang="x-default" href="${url}">
`;
  return `<!doctype html>
<html lang="${en ? "en" : "zh-Hant-TW"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.title}</title>
<meta name="description" content="${page.description}">
<meta name="robots" content="${page.hidden ? "noindex" : "index, follow, max-image-preview:large"}">
<meta name="theme-color" content="#dce8dc" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#123a2b" media="(prefers-color-scheme: dark)">
${
  page.hidden
    ? ""
    : `<link rel="canonical" href="${url}">
${alternates}`
}<meta property="og:site_name" content="${NAME}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${en ? "en_US" : "zh_TW"}">
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.description}">
${page.hidden ? "" : `<meta property="og:url" content="${url}">\n`}<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${en ? "Result screen of the Hu Le app" : "胡了 App 的算台結果畫面"}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/styles.css">${ld}
</head>
<body>
<header class="top">
<a class="brand" href="${en ? "/en/" : "/"}"${en ? ' lang="zh-Hant-TW"' : ""}>${NAME}</a>
<nav aria-label="${en ? "Main" : "主要"}">
${nav}
</nav>
</header>
${main}
<footer class="foot">
${footerFor(en)}
</footer>
</body>
</html>
`;
};

const listed = pages.filter((page) => !page.hidden);

const toText = (html: string) => {
  const lines = entities(
    html
      .replace(/<script[\s\S]*?<\/script>/g, "")
      .replace(/<(\w+)[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/\1>/g, "")
      .replace(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/g, "\n### $1\n")
      .replace(/<li[^>]*>/g, "\n- ")
      .replace(/<(dt|dd)[^>]*>/g, "\n")
      .replace(/<span class="store">/g, "\n")
      .replace(/<\/span>/g, " ")
      .replace(/<(br|\/p|\/div|\/section|\/figure)[^>]*>/g, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return lines
    .flatMap((line) => (line.startsWith("### ") ? ["", line] : [line]))
    .join("\n")
    .trim();
};

const llmsFull = `${read("public/llms.txt").split("\n## 頁面")[0].trim()}

${listed
  .map((page) => `## ${page.title}\n\n${SITE}${pathOf(page)}\n\n${toText(pageContent(page))}`)
  .join("\n\n")}
`;

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${listed.map((page) => `<url><loc>${SITE}${pathOf(page)}</loc></url>`).join("\n")}
</urlset>
`;

rmSync(out, { recursive: true, force: true });
cpSync(path.join(root, "public"), out, { recursive: true });
cpSync(path.join(root, "src/styles.css"), path.join(out, "styles.css"));
for (const page of pages) {
  const file = path.join(out, page.target);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, layout(page));
}
writeFileSync(path.join(out, "sitemap.xml"), sitemap);
writeFileSync(path.join(out, "llms-full.txt"), llmsFull);
