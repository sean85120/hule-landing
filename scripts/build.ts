import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const APP_STORE_URL = "";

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
    title: "胡了｜台灣十六張麻將計台",
    description: "台灣十六張麻將計台 App。一台一台列給你看，各家該付多少也算好。",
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

const layout = (page: (typeof pages)[number]) => {
  const content = joinCjkLines(read(`src/pages/${page.source}.html`)).replace("{{STORE}}", store);
  const main = page.heading
    ? `<main class="doc">\n<h1>${page.heading}</h1>\n${content}</main>`
    : `<main>\n${content}</main>`;
  return `<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.title}</title>
<meta name="description" content="${page.description}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/styles.css">
</head>
<body>
<header class="top">
<a class="brand" href="/">胡了</a>
<nav aria-label="主要">
<a href="/support/">支援</a>
<a href="/privacy/">隱私權政策</a>
<a href="/terms/">使用條款</a>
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

rmSync(out, { recursive: true, force: true });
cpSync(path.join(root, "public"), out, { recursive: true });
cpSync(path.join(root, "src/styles.css"), path.join(out, "styles.css"));
for (const page of pages) {
  const file = path.join(out, page.target);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, layout(page));
}
