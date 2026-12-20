const validId = (id) => typeof id === "string" && /^[\w-]{11}$/.test(id);
const apiRoot = "https://www.googleapis.com/youtube/v3/";
export async function getFeed(key, request = fetch) {
  if (!key?.trim()) throw Error("YOUTUBE_API_KEY is missing");
  async function api(method, params) {
    const url = new URL(method, apiRoot);
    url.search = new URLSearchParams(params);
    const res = await request(url, {
      headers: { "X-Goog-Api-Key": key.trim() },
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if (!res.ok) throw Error("YouTube " + method + " returned " + res.status);
    return res.json();
  }
  const channel = await api("channels", {
    part: "contentDetails",
    forHandle: "@MindRestScriptures",
  });
  const playlistId =
    channel.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!playlistId) throw Error("Channel uploads could not be found");
  const seen = new Set(),
    records = new Map();
  let pageToken = "";
  do {
    if (seen.has(pageToken)) throw Error("Repeated playlist page");
    seen.add(pageToken);
    const page = await api("playlistItems", {
      part: "contentDetails",
      playlistId,
      maxResults: "50",
      ...(pageToken ? { pageToken } : {}),
    });
    const ids = (page.items || [])
      .map((i) => i.contentDetails?.videoId)
      .filter(validId);
    if (ids.length) {
      const batch = await api("videos", {
        part: "snippet,statistics,status",
        id: ids.join(","),
      });
      for (const item of batch.items || []) {
        const s = item.snippet;
        if (
          !ids.includes(item.id) ||
          item.status?.privacyStatus !== "public" ||
          s?.liveBroadcastContent === "upcoming" ||
          !s?.title ||
          !Date.parse(s.publishedAt)
        )
          continue;
        records.set(item.id, {
          id: item.id,
          title: s.title,
          views: Number(item.statistics?.viewCount) || 0,
          date: Date.parse(s.publishedAt),
        });
      }
    }
    pageToken = page.nextPageToken;
  } while (pageToken);
  if (records.size < 3) throw Error("Not enough public videos");
  const all = [...records.values()];
  const latest = all.sort((a, b) => b.date - a.date).slice(0, 3);
  const popular = all
    .sort((a, b) => b.views - a.views || b.date - a.date)
    .slice(0, 3);
  // Fetch only public thumbnails, with no API key and no browser request to YouTube.
  const images = {};
  await Promise.all(
    [...new Set([...latest, ...popular].map((v) => v.id))].map(async (id) => {
      try {
        const res = await request(
          "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg",
          { signal: AbortSignal.timeout(5000), redirect: "error" },
        );
        if (
          !res.ok ||
          !res.headers.get("content-type")?.startsWith("image/jpeg")
        )
          return;
        const bytes = Buffer.from(await res.arrayBuffer());
        if (bytes.length < 150000)
          images[id] = "data:image/jpeg;base64," + bytes.toString("base64");
      } catch {
        /* Use the local landscape if an individual thumbnail fails. */
      }
    }),
  );
  const pick = ({ id, title }) => ({ id, title });
  return {
    latest: latest.map(pick),
    popular: popular.map(pick),
    images,
    updatedAt: new Date().toISOString(),
  };
}
