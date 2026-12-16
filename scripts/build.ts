import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const APP_STORE_URL = "";
const SITE = "https://hule.kairosaitech.com";
const NAME = "胡了";

const root = path.join(import.meta.dirname, "..");
const out = path.join(root, "dist");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

const store = APP_STORE_URL
  ? `<a class="store" href="${APP_STORE_URL}">在 App Store 下載</a>`
  : `<span class="store">即將上架 App Store</span>`;

const pages = [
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
];

const cjk = "[\\u3000-\\u303f\\u4e00-\\u9fff\\uff00-\\uffef「」『』]";
const joinCjkLines = (html: string) =>
  html.replace(new RegExp(`(?<=${cjk})[ \\t]*\\n\\s*(?=${cjk})`, "g"), "");

const pathOf = (page: (typeof pages)[number]) =>
  page.target === "index.html" ? "/" : `/${path.dirname(page.target)}/`;

const ascii = (json: string) =>
  json.replace(/[^ -~]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);

const structuredData = ascii(
  JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE}/#website`,
        name: NAME,
        url: `${SITE}/`,
        inLanguage: "zh-Hant-TW",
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
        featureList: [
          "台灣十六張麻將計台",
          "逐條列出台數名目與台數",
          "各家應付金額",
          "自訂台數規則（完整版）",
          "牌局紀錄（完整版）",
        ],
        ...(APP_STORE_URL ? { installUrl: APP_STORE_URL } : {}),
      },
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
];

const layout = (page: (typeof pages)[number]) => {
  const content = joinCjkLines(read(`src/pages/${page.source}.html`)).replace("{{STORE}}", store);
  const main = page.heading
    ? `<main class="doc">\n<h1>${page.heading}</h1>\n${content}</main>`
    : `<main>\n${content}</main>`;
  const url = `${SITE}${pathOf(page)}`;
  const nav = tabs
    .map((tab) => {
      const current = tab.href === pathOf(page) ? ' aria-current="page"' : "";
      return `<a href="${tab.href}"${current}>${tab.label}</a>`;
    })
    .join("\n");
  const ld =
    page.source === "index"
      ? `\n<script type="application/ld+json">${structuredData}</script>`
      : "";
  return `<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.title}</title>
<meta name="description" content="${page.description}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#dce8dc" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#123a2b" media="(prefers-color-scheme: dark)">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="zh-Hant-TW" href="${url}">
<link rel="alternate" hreflang="x-default" href="${url}">
<meta property="og:site_name" content="${NAME}">
<meta property="og:type" content="website">
<meta property="og:locale" content="zh_TW">
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="胡了 App 的算台結果畫面">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/styles.css">${ld}
</head>
<body>
<header class="top">
<a class="brand" href="/">${NAME}</a>
<nav aria-label="主要">
${nav}
</nav>
</header>
${main}
<footer class="foot">
<p>聯絡信箱：<a href="mailto:support@kairosaitech.com">support@kairosaitech.com</a></p>
</footer>
</body>
</html>
`;
};

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((page) => `<url><loc>${SITE}${pathOf(page)}</loc></url>`).join("\n")}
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
