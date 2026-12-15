import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const root = path.join(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const files = ["index.html", "privacy/index.html", "support/index.html", "terms/index.html"];
const read = (file: string) => readFileSync(path.join(dist, file), "utf8");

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
  const sameOrigin = /^(\/(?!\/)|#|mailto:)/;
  for (const file of files) {
    const html = read(file);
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
