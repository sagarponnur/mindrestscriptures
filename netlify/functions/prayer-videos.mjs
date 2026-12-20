import { getStore } from "@netlify/blobs";
export default async function () {
  try {
    const feed = await getStore("mindrest-videos").get("channel-v1", {
      type: "json",
    });
    if (feed && Date.now() - Date.parse(feed.updatedAt) < 28 * 86400000) {
      return Response.json(feed, {
        headers: {
          "Cache-Control": "public, max-age=300",
          "Netlify-CDN-Cache-Control": "public, s-maxage=900",
        },
      });
    }
  } catch {
    console.warn("Channel snapshot unavailable");
  }
  return new Response(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
}
