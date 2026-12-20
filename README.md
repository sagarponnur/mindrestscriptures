# MindRest Scriptures 1.2.0

This source package updates v1.1.1. It keeps the Netlify adapter, the Hostinger prayer service, the existing Razorpay link, the GA4 and GTM IDs, the daily-use storage key and the 102 sitemap URLs. The homepage, prayer directory and sitemap are now generated at build time. The existing standalone Gemini API route is unchanged and is not used by the prayer form.

## Deploy with GitHub and Netlify

1. Start from a clean checkout of your site. Create a branch with git switch -c mindrest-v1-2.
2. Extract this archive outside the checkout. Copy src and public into the project root, merging the contents. Copy package.json and package-lock.json to the root as well. Compare any changes made since v1.1.1 before overwriting files. Keep local environment files, Git metadata, Netlify settings and credentials. The four-file update from v1.1.1 is insufficient for this release.
3. Use Node 24 and npm. Run npm ci and npm run build in the project root. The existing Netlify build command and output directory stay the same. The local fonts and icons are included through npm.
4. Review git status and git diff. Stage the intended source and asset changes, commit and push this branch. Open a pull request and check your Netlify deploy preview if enabled. Check the phone menu, theme, search, directory and video links. The analytics loader is disabled outside the production domains. The real prayer service is still connected, so a successful generation can consume a daily prayer and incur costs. Its allowed origins may exclude previews.
5. Merge into the connected production branch after review. No new GTM publish or sitemap submission is necessary for these UI changes. Check the homepage and an emotion page, try a prayer and verify the audio. If visitors opt in, check GA4 Realtime or Tag Assistant for the four custom events. Confirm outgoing page locations, titles and referrers contain no emotion names or typed searches. For rollback restore the previous Netlify deployment and revert the merge.

## Content and behavior

- src/pages/index.astro contains the featured topics and three curated Shorts. The thumbnail files in public correspond to their YouTube IDs. These selections do not update automatically.
- src/data/reading.js contains original short prayers and a weekly cycle of seven readings from the Classic World English Bible (https://ebible.org/eng-web/). The verse changes on the visitor’s local calendar day. Review wording before publishing.
- src/data/find.js maps phrases to the existing 100 feelings. For example, sleep suggestions lead to Restless. Only a selected feeling or exact feeling name can start generation. Typed search text stays in the browser.
- src/scripts/prayer.js handles requests, error states and audio. Server responses with status 429 count as the daily limit. Text remains readable if audio is unavailable. Personalized results are not saved on reload.
- src/components/AnalyticsChoice.astro retains the opt-in controls in the footer. Events are prayer_generated, prayer_play (first playback per page), youtube_click and donation_click. A click does not confirm payment.
- src/styles/site.css contains theme colors, navigation and responsive layouts. The initial theme follows the device preference. A manual choice is saved locally.
- The original logo remains in public. The header uses an optimized WebP. Dawn and night illustrations are original AI-generated assets. The fonts are Lora and DM Sans. Icons use Lucide.
