import { test } from "node:test";
import assert from "node:assert/strict";
import { dailyVerse, topics, dayNumber } from "../src/data/daily.js";
import { getFeed } from "../lib/channel.mjs";
import { readFileSync, existsSync } from "node:fs";
test("365 different passages across a leap day and local midnight", () => {
  const a = dayNumber(new Date(2028, 1, 28, 23, 59, 59));
  assert.equal(dayNumber(new Date(2028, 1, 29)), a + 1);
  const year = Array.from({ length: 365 }, (_, i) => dailyVerse(a + i));
  for (const i of [0, 1])
    assert.equal(new Set(year.map((r) => r[i])).size, 365);
  assert.deepEqual(dailyVerse(a + 365), year[0]);
});
test("four per day, all 100 routes once per cycle", () => {
  const urls = Array.from({ length: 25 }, (_, i) => topics(i))
    .flat()
    .map((t) => t.url);
  assert.equal(new Set(urls).size, 100);
  assert.deepEqual(topics(0), topics(25));
  for (const path of urls) assert(existsSync("dist" + path + "/index.html"));
  assert.equal(
    readFileSync("dist/sitemap.xml", "utf8").match(/<loc>/g).length,
    106,
  );
});
test("channel feed covers multiple pages, excludes private and upcoming, sorts numerically", async () => {
  const ids = Array.from({ length: 7 }, (_, i) => "abcdefghij" + i);
  const result = await getFeed("test", async (url, a) => {
    if (typeof url === "string") {
      assert(!a.headers);
      return new Response("", { status: 404 });
    }
    assert.equal(a.headers["X-Goog-Api-Key"], "test");
    if (url.pathname.endsWith("/channels"))
      return Response.json({
        items: [{ contentDetails: { relatedPlaylists: { uploads: "foo" } } }],
      });
    if (url.pathname.endsWith("/playlistItems")) {
      const last = url.searchParams.has("pageToken");
      return Response.json({
        items: (last ? ids.slice(4) : ids.slice(0, 4)).map((videoId) => ({
          contentDetails: { videoId },
        })),
        nextPageToken: last ? undefined : "page2",
      });
    }
    return Response.json({
      items: url.searchParams
        .get("id")
        .split(",")
        .map((id) => {
          const i = ids.indexOf(id);
          return {
            id,
            status: { privacyStatus: i === 6 ? "private" : "public" },
            snippet: {
              title: id,
              liveBroadcastContent: i === 5 ? "upcoming" : "none",
              publishedAt: "2026-01-0" + (i + 1) + "T00:00:00Z",
            },
            statistics: {
              viewCount: ["100", "20", "4", "6", "7", "1000", "9000"][i],
            },
          };
        }),
    });
  });
  assert.deepEqual(
    result.latest.map((v) => v.id),
    [ids[4], ids[3], ids[2]],
  );
  assert.deepEqual(
    result.popular.map((v) => v.id),
    [ids[0], ids[1], ids[4]],
  );
});
test("API errors never produce an empty replacement", async () => {
  await assert.rejects(getFeed(""));
  await assert.rejects(
    getFeed("test", async () => new Response(null, { status: 403 })),
    /403/,
  );
});
