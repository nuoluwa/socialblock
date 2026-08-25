export type SiteKey = 'instagram' | 'x' | 'youtube';

/**
 * A redirect applied as early as possible (before the page's own JS runs) and
 * again whenever the SPA changes the URL.
 */
export type Redirect = {
  /** Pathname that triggers the redirect. */
  from: string;
  /** Where to send the browser instead — a path or an absolute URL. */
  to: string;
  /**
   * Only redirect when the current search string is empty. Used so that a
   * deliberate `?variant=...` navigation is not rewritten in a loop.
   */
  onlyWhenNoQuery?: boolean;
};

/**
 * Selectors that are hidden only while the browser is on a given path. Keeps
 * feed-level rules from leaking into the pages we want to keep usable.
 */
export type ScopedHide = {
  /** Matched against `location.pathname`. */
  pathPrefix: string;
  /** Require the pathname to equal `pathPrefix` instead of starting with it. */
  exact?: boolean;
  selectors: string[];
};

/**
 * Rules for the things that cannot be expressed as a CSS selector: blocks that
 * are only identifiable by the text they render ("Suggested for you",
 * "Promoted", "Who to follow", ...).
 */
export type TextRule = {
  /** Selector for the candidate elements whose text is inspected. */
  match: string;
  /** Any of these strings (case-insensitive) marks a hit. */
  text: string[];
  /** Require the whole trimmed text to equal the needle rather than contain it. */
  exact?: boolean;
  /**
   * Ancestor to hide instead of the matched element. A list is tried in order,
   * so the outermost container can be preferred over the nearest wrapper.
   */
  closest?: string | string[];
  /** Ignore candidates whose text is longer than this (avoids hitting <body>). */
  maxTextLength?: number;
};

export type SiteBlocker = {
  key: SiteKey;
  /** Display name on the picker screen. */
  name: string;
  /** One-line description of what is left after blocking. */
  tagline: string;
  /** Accent colour used by the picker button. */
  accent: string;
  /** Entry point loaded by the WebView. */
  url: string;
  /** Hosts that stay inside the WebView; anything else opens externally. */
  hosts: string[];
  redirects: Redirect[];
  /** Selectors hidden everywhere on the site. */
  hide: string[];
  /** Selectors hidden only on some paths. */
  scopedHide?: ScopedHide[];
  /** Text-matched blocks, re-checked on every sweep. */
  textRules?: TextRule[];
  /** Extra CSS appended verbatim to the injected stylesheet. */
  extraCss?: string;
  /**
   * Site-specific JavaScript run on every sweep (initial load, DOM mutation,
   * SPA navigation and a slow interval). The `sb` helper object is in scope —
   * see `src/blockers/runtime.ts` for what it exposes. Written as a source
   * string because it is injected into the WebView, not run in the app.
   */
  sweep?: string;
};
