import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const root = path.join(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const files = ["index.html", "privacy/index.html", "support/index.html"];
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
