/**
 * Loads fixture pages in Chromium with the injected blocker script attached
 * before content (the same point `injectedJavaScriptBeforeContentLoaded` runs)
 * and asserts what disappears and — just as importantly — what does not.
 *
 *   npm test           (needs a Chromium: `npx playwright install chromium`,
 *                       or point CHROMIUM_PATH at an existing one)
 */
import { chromium } from 'playwright';

import { instagram } from '../src/blockers/ig.ts';
import { buildInjectedScript } from '../src/blockers/runtime.ts';
import { x } from '../src/blockers/x.ts';
import { youtube } from '../src/blockers/yt.ts';
import { fixtures } from './fixtures.mjs';

const CASES = [
  {
    name: 'youtube home redirects to subscriptions and drops Shorts',
    site: youtube,
    start: 'https://m.youtube.com/',
    expectUrl: (url) => url.endsWith('/feed/subscriptions'),
    hidden: ['#shorts-shelf', '#recommended-shelf', '#pivot-shorts'],
    visible: ['#search', '#subs', '#sub-video', '#pivot-home', '#pivot-subs'],
  },
  {
    name: 'youtube watch keeps the video and comments, drops up-next and end cards',
    site: youtube,
    start: 'https://m.youtube.com/watch?v=abc',
    hidden: ['#endscreen', '#card', '#secondary', '#watch-related'],
    visible: ['#watch-comments'],
  },
  {
    name: 'instagram forces the following feed and drops suggestions',
    site: instagram,
    start: 'https://www.instagram.com/',
    expectUrl: (url) => url.includes('variant=following'),
    hidden: ['#nav-explore', '#nav-reels', '#suggested-post', '#rail'],
    visible: ['#nav-home', '#nav-search', '#nav-dm', '#real-post'],
  },
  {
    name: 'x switches to Following and drops ads, trends and follow suggestions',
    site: x,
    start: 'https://x.com/home',
    hidden: ['#tab-foryou', '#promoted-tweet', '#who-to-follow', '#sidebar'],
    visible: ['#tab-following', '#real-tweet'],
  },
];

const serveFixture = (route, request) => {
  const url = new URL(request.url());
  const body = fixtures[url.host + url.pathname + url.search] ?? fixtures[url.host + url.pathname];
  if (!body) return route.fulfill({ status: 404, contentType: 'text/html', body: `no fixture for ${url.href}` });
  return route.fulfill({ status: 200, contentType: 'text/html', body });
};

/** The fixtures' tab bar reacts to clicks the way the real one does. */
const tabBehaviour = () => {
  document.addEventListener(
    'click',
    (event) => {
      const tab = event.target.closest && event.target.closest('[role="tab"]');
      if (!tab) return;
      document
        .querySelectorAll('[role="tab"]')
        .forEach((candidate) => candidate.setAttribute('aria-selected', String(candidate === tab)));
    },
    true,
  );
};

/** Counts an element as hidden when an ancestor hides it, too. */
const visibilityOf = (selector) => {
  const element = document.querySelector(selector);
  if (!element) return 'missing';
  if (typeof element.checkVisibility === 'function') {
    return element.checkVisibility() ? 'visible' : 'hidden';
  }
  const style = getComputedStyle(element);
  const hidden = style.display === 'none' || style.visibility === 'hidden' || element.getClientRects().length === 0;
  return hidden ? 'hidden' : 'visible';
};

const run = async () => {
  const browser = await chromium.launch(
    process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  );
  const failures = [];

  for (const testCase of CASES) {
    const context = await browser.newContext();
    await context.route('**/*', serveFixture);
    const page = await context.newPage();
    await page.addInitScript({ content: buildInjectedScript(testCase.site) });
    await page.addInitScript(tabBehaviour);
    await page.goto(testCase.start, { waitUntil: 'domcontentloaded' });
    // Let the observer, the sweep interval and any redirect settle.
    await page.waitForTimeout(1500);

    const before = failures.length;
    const fail = (message) => failures.push(`${testCase.name}: ${message}`);

    if (testCase.expectUrl && !testCase.expectUrl(page.url())) fail(`ended on ${page.url()}`);

    for (const [selectors, expected] of [
      [testCase.hidden ?? [], 'hidden'],
      [testCase.visible ?? [], 'visible'],
    ]) {
      for (const selector of selectors) {
        const state = await page.evaluate(visibilityOf, selector);
        if (state !== expected) fail(`${selector} is ${state}, expected ${expected}`);
      }
    }

    console.log(`${failures.length > before ? '✗' : '✓'} ${testCase.name}`);
    await context.close();
  }

  await browser.close();

  if (failures.length) {
    for (const failure of failures) console.error(`  ${failure}`);
    process.exit(1);
  }
  console.log(`\n${CASES.length} blocker checks passed`);
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
