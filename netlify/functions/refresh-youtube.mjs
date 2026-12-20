import { getStore } from "@netlify/blobs";
import { getFeed } from "../../lib/channel.mjs";
export const config = { schedule: "30 0 * * *" };
export default async function () {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) {
    console.info(
      "Using the bundled selection until YOUTUBE_API_KEY is configured.",
    );
    return;
  }
  const feed = await getFeed(key);
  await getStore("mindrest-videos").setJSON("channel-v1", feed);
  console.info("Latest and Popular updated", feed.updatedAt);
}
