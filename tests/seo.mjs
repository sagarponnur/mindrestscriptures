import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { topics } from "../src/data/daily.js";

const read = path => readFileSync("dist/" + path, "utf8");
const origin = "https://mindrestscriptures.com";
const urls = new Set(Array.from(read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1]));

test("Sitemap, canonical, social and internal links use final URLs", () => {
  assert.equal(urls.size, 106);
  for (const url of urls) {
    assert(url.startsWith(origin + "/") && url.endsWith("/"), url);
    const page = read(new URL(url).pathname.slice(1) + "index.html");
    assert(page.includes('rel="canonical" href="' + url + '"'), url);
    assert(page.includes('property="og:url" content="' + url + '"'), url);
    for (const [, href] of page.matchAll(/<a\b[^>]*\bhref="(\/[^"]*)"/g)) {
      assert(urls.has(origin + href.split("#")[0]), href);
    }
  }
  for (let day = 0; day < 25; day++)
    for (const item of topics(day)) assert(urls.has(origin + item.url), item.url);
});

test("All nine legacy redirects ship and lead to current prayer pages", () => {
  const rules = read("_redirects").split("\n").filter(line => line.startsWith("/comfort/"));
  assert.equal(new Set(rules.map(line => line.split(/\s+/)[0])).size, 9);
  for (const rule of rules) {
    const [, target, code] = rule.split(/\s+/);
    assert.equal(code, "301");
    assert(urls.has(origin + target), target);
  }
});

test("Information pages have email links, unique titles and footer navigation", () => {
  const paths = ["about", "contact", "privacy", "terms"];
  const titles = new Set();
  for (const path of paths) {
    const html = read(path + "/index.html");
    assert(urls.has(origin + "/" + path + "/"));
    assert(html.includes('href="mailto:hello@mindrestscriptures.com"'));
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    titles.add(html.match(/<title>([^<]+)<\/title>/)[1]);
  }
  assert.equal(titles.size, paths.length);
  for (const url of urls) {
    const html = read(new URL(url).pathname.slice(1) + "index.html");
    const footer = html.split("<footer>")[1].split("</footer>")[0];
    for (const path of paths) assert(footer.includes('href="/' + path + '/"'), url);
  }
});
