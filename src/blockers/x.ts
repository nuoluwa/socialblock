import type { SiteBlocker } from './types';

/**
 * X mobile web (x.com).
 *
 * Keeps: search, the Following timeline, profiles.
 * Drops: For You tab, Trends, "Who to follow", promoted posts.
 */
export const x: SiteBlocker = {
  key: 'x',
  name: 'X',
  tagline: 'Following timeline only — no For You, trends or ads',
  accent: '#1D9BF0',
  url: 'https://x.com/home',
  hosts: ['x.com', 'twitter.com', 'twimg.com', 't.co'],
  redirects: [{ from: '/', to: '/home' }],

  hide: [
    // Trends live in the right-hand column and in their own timeline module.
    '[data-testid="sidebarColumn"]',
    '[aria-label="Trending"]',
    '[aria-label="Timeline: Trending now"]',
    '[aria-label="Timeline: Explore"]',
    '[data-testid="trend"]',

    // Follow suggestions.
    '[aria-label="Timeline: Who to follow"]',
    '[data-testid="UserCell"][data-sb-suggestion="1"]',

    // Promoted content markers.
    '[data-testid="placementTracking"]',
    '[data-testid="promotedIndicator"]',
  ],

  scopedHide: [
    // The Explore tab is nothing but trends and algorithmic picks.
    { pathPrefix: '/explore', selectors: ['[data-testid="primaryColumn"] section'] },
  ],

  textRules: [
    {
      // Module headers: "Who to follow", "Discover more", "You might like".
      match: 'h2[role="heading"] span, [role="heading"] span, aside h2 span',
      text: ['who to follow', 'discover more', 'you might like', 'trends for you', "what's happening"],
      maxTextLength: 40,
      closest: ['[data-testid="cellInnerDiv"]', 'aside'],
    },
    {
      // Ads render a short "Ad" / "Promoted" label inside the post.
      match: 'article span',
      text: ['promoted', 'promoted by', 'ad'],
      exact: true,
      maxTextLength: 16,
      closest: ['[data-testid="cellInnerDiv"]', 'article'],
    },
  ],

  sweep: `
    var path = sb.path();
    if (path !== '/home') {
      // Leaving home resets the "force Following" state for the next visit.
      sb.state.following = false;
      sb.state.attempts = 0;
      return;
    }

    var tabs = sb.qsa('[role="tab"]');
    var followingTab = null;
    var forYouTab = null;
    for (var i = 0; i < tabs.length; i++) {
      var label = sb.text(tabs[i]).toLowerCase();
      if (label === 'following') followingTab = tabs[i];
      if (label === 'for you') forYouTab = tabs[i];
    }
    if (!followingTab) return;

    if (followingTab.getAttribute('aria-selected') === 'true') {
      sb.state.following = true;
    } else if (!sb.state.following && (sb.state.attempts || 0) < 20) {
      // The tab bar mounts before it is interactive, so retry a bounded number
      // of times instead of clicking once and hoping.
      sb.state.attempts = (sb.state.attempts || 0) + 1;
      sb.notify('force-following-tab', sb.state.attempts);
      followingTab.click();
    }

    // Only hide "For You" once Following is actually the selected tab —
    // otherwise the user is left on the algorithmic timeline with no way back.
    if (forYouTab && sb.state.following) sb.hide(forYouTab);

    // Promoted posts: the tracking wrapper is the reliable marker.
    sb.qsa('[data-testid="placementTracking"]').forEach(function (element) {
      sb.hideClosest(element, ['[data-testid="cellInnerDiv"]', 'article']);
    });
  `,
};
