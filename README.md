# SOCIAL-BLOCK

An iOS app that wraps the mobile web versions of Instagram, X and YouTube and
strips the algorithmic parts out of them. You get search, the people you chose
to follow, profiles and DMs. You don't get Explore, Reels, Shorts, For You,
trends, "Suggested for you" or promoted posts.

Built with Expo (SDK 57), TypeScript, expo-router and react-native-webview.

## Running it

```bash
npm install
npm start            # then press "i", or scan the QR code with Expo Go
npm run ios          # open directly in the iOS simulator
```

Logins persist between launches: the WebView shares the system cookie store
(`sharedCookiesEnabled`, `thirdPartyCookiesEnabled`, `incognito={false}`) and
reports a mobile Safari user agent, which the three sites require before they
will let you sign in.

## How it works

- `app/index.tsx` — launch screen, three large buttons.
- `app/site/[site].tsx` — full-screen WebView for the chosen site, with an
  edge-swipe back to the picker and a floating **APPS** button that does the
  same. A second floating button appears when the site itself can go back.
- `src/blockers/{ig,x,yt}.ts` — everything site-specific: selectors, redirects
  and per-site sweep logic.
- `src/blockers/runtime.ts` — turns a config into the script handed to
  `injectedJavaScriptBeforeContentLoaded`.

The script runs before the page's own JavaScript, so redirects happen before
the algorithmic feed is ever requested. Because all three sites are SPAs that
re-render constantly and put back anything removed, the script keeps a
`MutationObserver` running, hooks `pushState`/`replaceState`/`popstate` and
re-sweeps on a one-second interval as a backstop.

Hiding is done by injecting a stylesheet (`display: none !important`) rather
than removing nodes, so the sites' own JavaScript never trips over a missing
element. Only blocks that cannot be selected in CSS — the ones identified by
their text, such as "Suggested for you" or "Who to follow" — get an inline
`display: none` instead.

### What each site loses

| Site | Redirect | Hidden | Kept |
| --- | --- | --- | --- |
| YouTube | `/` → `/feed/subscriptions` | Shorts shelves and tab, home feed grid, up-next/recommended, end-screen cards | search, subscriptions, playlists, watch page |
| Instagram | `/` → `/?variant=following` | Explore tab, Reels tab, suggested posts, "Suggested for you" | search, following feed, profiles, DMs |
| X | `/` → `/home`, forces the **Following** tab | For You tab, trends sidebar, "Who to follow", promoted posts | search, following timeline, profiles |

## When a site changes its markup

That is the expected failure mode, and the reason every selector lives in one
place. Open the relevant `src/blockers/*.ts` and edit:

- `hide` — selectors hidden everywhere on the site.
- `scopedHide` — selectors hidden only under a path prefix (`/watch`, `/`, …).
- `textRules` — blocks identifiable only by the text they render. `closest`
  takes an ordered list of ancestor selectors; the first that matches is what
  gets hidden, so put the outer container first.
- `sweep` — site-specific JavaScript run on every sweep. It is a source string
  because it executes inside the WebView; the `sb` helper (`qsa`, `text`,
  `hide`, `hideClosest`, `hideUp`, `hideByText`, `findByText`, `notify`,
  `state`) is in scope.

Then check the change:

```bash
npx playwright install chromium   # once
npm test
```

`tests/blockers.test.mjs` loads the fixtures in `tests/fixtures.mjs` in
Chromium with the injected script attached, and asserts both what disappears
and what has to survive — the second half is what stops an over-broad selector
from taking search or the following feed with it. Add a fixture whenever you
add a rule. Set `CHROMIUM_PATH` to reuse a Chromium you already have.

In development the injected script posts what it does (redirects, forcing the
Following tab, errors) back to the app; those show up in the Metro logs as
`[social-block] …`.
