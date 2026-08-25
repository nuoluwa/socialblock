import type { SiteBlocker } from './types';

/**
 * YouTube mobile web (m.youtube.com).
 *
 * Keeps: search, subscriptions, playlists, library, the watch page.
 * Drops: home feed grid, Shorts, recommended/up-next suggestions, end cards.
 */
export const youtube: SiteBlocker = {
  key: 'youtube',
  name: 'YouTube',
  tagline: 'Subscriptions only — no home feed, Shorts or up-next',
  accent: '#FF0033',
  url: 'https://m.youtube.com/feed/subscriptions',
  hosts: ['youtube.com', 'youtu.be', 'google.com', 'googleusercontent.com', 'ggpht.com'],
  redirects: [{ from: '/', to: '/feed/subscriptions' }],

  hide: [
    // Shorts: shelves, the dedicated tab, individual lockups.
    'ytm-reel-shelf-renderer',
    'ytm-shorts-lockup-view-model',
    'ytm-reel-item-renderer',
    'ytm-rich-section-renderer:has(ytm-reel-shelf-renderer)',
    'ytm-item-section-renderer:has(ytm-reel-shelf-renderer)',
    'ytm-pivot-bar-item-renderer[tab-identifier="FEshorts"]',
    'a[href^="/shorts/"]',
    'ytd-reel-shelf-renderer',
    'ytd-rich-section-renderer:has([is-shorts])',
    '[is-shorts]',

    // End-of-video cards and the pause overlay ("more videos" suggestions).
    '.ytp-endscreen-content',
    '.ytp-ce-element',
    '.ytp-ce-covering-overlay',
    '.ytp-pause-overlay',
    '.ytp-suggestion-set',
    '.ytp-videowall-still',
    '.ytp-scroll-min',

    // Explicitly recommendation-flavoured surfaces.
    'ytm-watch-next-secondary-results-renderer',
    'ytd-watch-next-secondary-results-renderer',
    'ytm-item-section-renderer[section-identifier="related-items"]',
    '#related',
    'ytm-companion-slot-renderer',
    'ytm-promoted-sparkles-web-renderer',
    'ytm-promoted-video-renderer',
  ],

  scopedHide: [
    // Home feed grid — the redirect normally keeps us off "/", this is the
    // belt-and-braces pass for when YouTube navigates there itself.
    {
      pathPrefix: '/',
      exact: true,
      selectors: [
        'ytm-rich-grid-renderer',
        'ytm-browse [role="main"] ytm-section-list-renderer',
        'ytm-rich-item-renderer',
        'ytm-feed-filter-chip-bar-renderer',
      ],
    },
    // Everything under the player on a watch page is "up next" / recommended.
    {
      pathPrefix: '/watch',
      selectors: [
        'ytm-single-column-watch-next-results-renderer > ytm-item-section-renderer:not(:has(ytm-comment-section-renderer)):not(:has(ytm-comments-entry-point-header-renderer))',
        'ytm-autonav-endpoint-renderer',
        'ytm-autonav-toggle-button-renderer',
        'ytm-video-with-context-renderer[is-related]',
        'ytm-compact-video-renderer',
        'ytm-horizontal-card-list-renderer',
      ],
    },
  ],

  textRules: [
    {
      match: 'ytm-item-section-renderer h2, ytm-rich-section-renderer h2, .shelf-title-text, .rich-shelf-title',
      text: [
        'shorts',
        'people also watched',
        'for you',
        'recommended',
        'mixes for you',
        'you might also like',
        'previously watched',
        'from related searches',
        'trending',
      ],
      maxTextLength: 60,
      closest: ['ytm-item-section-renderer', 'ytm-rich-section-renderer', 'ytm-shelf-renderer'],
    },
  ],

  sweep: `
    // Fallback for engines without :has() — hide the shelf that owns a Short.
    sb.qsa('ytm-reel-shelf-renderer, ytm-shorts-lockup-view-model, ytm-reel-item-renderer, [is-shorts]').forEach(function (element) {
      sb.hideClosest(element, ['ytm-rich-section-renderer', 'ytm-item-section-renderer', 'ytm-shelf-renderer', 'ytm-rich-item-renderer']);
    });

    // The Shorts entry in the bottom bar has no stable attribute on every build.
    sb.hideByText('ytm-pivot-bar-item-renderer, .pivot-bar-item-tab', function (text) {
      return text.toLowerCase() === 'shorts';
    });
  `,
};
