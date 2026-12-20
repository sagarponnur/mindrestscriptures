# MindRest Scriptures 1.3.0

## Update the Astro project

1. This update requires MindRest Scriptures 1.2.1. Start from a clean branch. Extract this archive separately and merge src and public into the existing folders, keeping other files. Copy package.json and package-lock.json together. Keep .git, .env, netlify and lib untouched. Check the diff before committing.
2. Use Node 24. Run these commands from the project root.

```sh
npm ci
node --test tests/*.mjs
npm run build
```

3. Start the local server with the first command. After reviewing the site, stop it with the second.

```sh
npx astro dev --background
npx astro dev stop
```

4. Review git status and git diff. Commit the changes including the new folders and lockfile, push to GitHub and check the Netlify preview. Merge into the connected production branch when ready. Keep the existing Netlify build command and output folder. To roll back, restore the previous Netlify deployment and revert the merge.

## Set up automatic YouTube updates

1. In [Google Cloud](https://console.cloud.google.com/apis/library/youtube.googleapis.com), enable YouTube Data API v3 for your project. Create a server API key in Credentials and restrict its API access to YouTube Data API v3.
2. In Netlify project settings, add YOUTUBE_API_KEY as a secret environment variable available to Functions in production. Keep the key out of Git, browser code and PUBLIC_ variables. Deploy after saving the variable.
3. In the deployed project's Functions panel, open refresh-youtube and select Run now, or wait for the daily run at 06:00 India time (00:30 UTC). Check its logs for “Latest and Popular updated”. Open /.netlify/functions/prayer-videos on the production domain and confirm it returns JSON with a recent updatedAt. Allow up to 15 minutes for cached results to refresh.
4. Latest uses publication date and Popular uses total views across public uploads from @MindRestScriptures. Each shows three videos. The same video can qualify for both. On failure the last successful snapshot remains available for up to 28 days. With no usable snapshot the endpoint returns 204 and the homepage keeps the bundled videos. Local Astro alone shows the bundled selection. The live run requires your production key and Netlify Blobs.

## Daily content and checks

- The homepage rotates 365 readings from the [World English Bible Classic](https://ebible.org/eng-web/) in src/data/year.json. Four featured prayers rotate through 100 topics in 25 days. Both follow the visitor’s local calendar, including leap days, without a scheduled rebuild. Individual prayer pages retain their separate seven-reading cycle.
- Test both themes, the consent panel, verse copy and WhatsApp sharing, featured links, search, audio and video tabs on desktop and mobile. Live Hostinger prayer generation can consume the daily allowance and incur costs.
- Analytics is restricted to production domains. Check that declining keeps tracking disabled and that opt-in events carry no typed prayer text. Existing GTM configuration is unchanged.
- Review npm audit before deployment. The release audit reported one high and 13 moderate findings. Avoid forced dependency changes. Test any upgrades on a branch with the Astro and Netlify adapter versions kept compatible.

## Prayer tools in 1.3

- The greeting follows the browser clock. Morning begins at 5 am, afternoon at noon, evening at 5 pm and night at 9 pm. The menu overrides the greeting and Auto restores it. The light and dark theme switch stays independent.
- Tap Rain, Ocean or Piano to start or pause an original synthesized loop. Each has its own volume. Use the native prayer player for seeking and spoken volume (hardware volume on some phones). Replay and speed apply to the spoken track only.
- Choose a sleep timer of 5, 10, 15 or 30 minutes. It pauses audio on the current page. Leaving the page ends the session. Mobile browsers can delay timers while suspended.
- Choose Save written prayer on a topic page or Save prayer on a personalized result. Open My prayers on the homepage or a topic page to read saved text and replay available audio. Saving an audio link does not extend its lifetime. Do not rely on it for permanent access.
- Recent plays are off by default. Enabling them saves up to ten distinct played prayers. Clear recent plays separately from removing favorites. Personal text, topics and audio links in local storage are visible to others using the same browser profile. No sync or user account is provided. Removing an entry does not erase records from the external generation service.
- Select I prayed today for a voluntary daily check-in. Missing a local date restarts the streak. Generating or listening does not mark a check-in.
- For production checks, verify the new assets under public/sounds, test the mix with narration on a phone, and confirm the external service permits real playback. No new API key is needed for these controls.
