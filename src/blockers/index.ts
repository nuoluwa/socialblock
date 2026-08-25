import { instagram } from './ig';
import { x } from './x';
import { youtube } from './yt';
import type { SiteBlocker, SiteKey } from './types';

export * from './types';
export { buildCss, buildInjectedScript } from './runtime';

/** Order the sites appear on the picker screen. */
export const SITES: SiteBlocker[] = [instagram, x, youtube];

export const SITES_BY_KEY: Record<SiteKey, SiteBlocker> = {
  instagram,
  x,
  youtube,
};

export function isSiteKey(value: unknown): value is SiteKey {
  return typeof value === 'string' && value in SITES_BY_KEY;
}

export function getSite(key: string | undefined): SiteBlocker | undefined {
  return isSiteKey(key) ? SITES_BY_KEY[key] : undefined;
}

/** True when a URL should stay inside the site's WebView. */
export function isInternalUrl(site: SiteBlocker, url: string): boolean {
  const match = /^https?:\/\/([^/?#]+)/i.exec(url);
  if (!match) return true; // about:blank, data:, in-page anchors
  const host = match[1].toLowerCase().replace(/^www\./, '').split(':')[0];
  return site.hosts.some((allowed) => host === allowed || host.endsWith('.' + allowed));
}
