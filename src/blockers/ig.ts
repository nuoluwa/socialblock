import type { SiteBlocker } from './types';

/**
 * Instagram mobile web (www.instagram.com).
 *
 * Keeps: search, the Following feed, profiles, DMs.
 * Drops: Explore tab, Reels tab, suggested posts and "Suggested for you".
 */
export const instagram: SiteBlocker = {
  key: 'instagram',
  name: 'Instagram',
  tagline: 'Following feed only — no Explore, Reels or suggestions',
  accent: '#E1306C',
  url: 'https://www.instagram.com/?variant=following',
  hosts: ['instagram.com', 'cdninstagram.com', 'facebook.com', 'fbcdn.net', 'threads.net'],
  redirects: [{ from: '/', to: '/?variant=following', onlyWhenNoQuery: true }],

  hide: [
    // Explore + Reels entry points in the nav bars. Instagram serves search
    // from /explore/search/..., so those links are explicitly spared.
    'nav a[href^="/explore/"]:not([href*="search"])',
    '[role="navigation"] a[href^="/explore/"]:not([href*="search"])',
    'a[href="/explore/"]',
    'a[href="/explore/people/"]',
    'nav a[href^="/reels/"]',
    '[role="navigation"] a[href^="/reels/"]',
    'a[href="/reels/"]',
    'a[href="/reels/audio/"]',
    'a[href^="/reels/videos/"]',

    // Suggested-account rails that ship with their own test ids.
    '[data-pagelet="suggested_users"]',
    '[data-pagelet^="Suggested"]',
    'div[aria-label="Suggested for you"]',
    'section[aria-label="Suggested for you"]',
  ],

  scopedHide: [
    // Anything the app still renders on /explore or /reels if we land there.
    { pathPrefix: '/explore', selectors: ['main[role="main"] > div'] },
    { pathPrefix: '/reels', selectors: ['main[role="main"] > div'] },
  ],

  textRules: [
    {
      // Suggested posts injected into the feed carry this label above them.
      match: 'span, h2, h3, div[role="heading"]',
      text: ['suggested for you', 'suggested posts', 'suggested accounts', 'suggested threads'],
      maxTextLength: 40,
      closest: ['article'],
    },
  ],

  sweep: `
    // Nav items are icon-only; the aria-label is the only reliable handle.
    // "Search" is deliberately left alone — search stays usable.
    ['Explore', 'Reels', 'Reels and Remix', 'Create reel'].forEach(function (label) {
      sb.qsa('[aria-label="' + label + '"]').forEach(function (element) {
        sb.hideClosest(element, 'a, [role="link"], [role="tab"], [role="menuitem"], li');
      });
    });

    // "Suggested for you" blocks outside an <article> (sidebar rails, the
    // block that follows the last real post in the feed).
    sb.qsa('span, h2, h3, div[role="heading"]').forEach(function (element) {
      var text = sb.text(element).toLowerCase();
      if (text.length > 40) return;
      if (text.indexOf('suggested for you') === -1 && text.indexOf('suggested accounts') === -1) return;
      if (element.closest && element.closest('article')) return;
      sb.hideUp(element, 4, 'main, section, [role="main"]');
    });

    // Instagram sometimes rewrites the feed variant back to its own default.
    var path = sb.path();
    if (path === '/' && location.search.indexOf('variant=following') === -1) {
      sb.state.variantFixes = (sb.state.variantFixes || 0) + 1;
      if (sb.state.variantFixes <= 3) {
        sb.notify('force-following-feed', location.href);
        location.replace('/?variant=following');
      }
    } else if (path !== '/') {
      sb.state.variantFixes = 0;
    }
  `,
};
