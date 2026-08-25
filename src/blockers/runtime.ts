import type { SiteBlocker } from './types';

const json = (value: unknown) => JSON.stringify(value);

const hideRule = (selectors: string[], prefix = '') =>
  selectors.length === 0
    ? ''
    : `${selectors.map((selector) => `${prefix}${selector}`).join(',\n')} { display: none !important; }`;

/** Builds the stylesheet that does the actual hiding. */
export function buildCss(site: SiteBlocker): string {
  const blocks = [hideRule(site.hide)];

  for (const scope of site.scopedHide ?? []) {
    const operator = scope.exact ? '=' : '^=';
    blocks.push(hideRule(scope.selectors, `html[data-sb-path${operator}${json(scope.pathPrefix)}] `));
  }

  if (site.extraCss) blocks.push(site.extraCss);

  return blocks.filter(Boolean).join('\n\n');
}

/**
 * Builds the script handed to `injectedJavaScriptBeforeContentLoaded`.
 *
 * All three sites are single page apps that re-render constantly and put back
 * anything that is removed, so the script installs a MutationObserver, hooks
 * the history API and keeps a slow interval as a backstop. Hiding is done with
 * a stylesheet (plus `display: none` on text-matched nodes) rather than by
 * removing nodes, which keeps the site's own JS from tripping over a missing
 * element.
 */
export function buildInjectedScript(site: SiteBlocker): string {
  return `(function () {
  var KEY = ${json(site.key)};
  var STYLE_ID = 'social-block-style';
  var CSS = ${json(buildCss(site))};
  var REDIRECTS = ${json(site.redirects)};
  var TEXT_RULES = ${json(site.textRules ?? [])};

  if (window.__SOCIAL_BLOCK__ && window.__SOCIAL_BLOCK__.key === KEY) {
    window.__SOCIAL_BLOCK__.sweep();
    return;
  }

  function notify(type, detail) {
    try {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ source: 'social-block', type: type, detail: detail }));
      }
    } catch (error) {}
  }

  function qsa(selector, root) {
    try {
      return Array.prototype.slice.call((root || document).querySelectorAll(selector));
    } catch (error) {
      return [];
    }
  }

  function textOf(element) {
    if (!element) return '';
    return String(element.innerText || element.textContent || '').trim();
  }

  function hide(element) {
    if (!element || element === document.body || element === document.documentElement) return false;
    if (element.getAttribute && element.getAttribute('data-sb-hidden') === '1') return false;
    try {
      element.setAttribute('data-sb-hidden', '1');
      if (element.style) element.style.setProperty('display', 'none', 'important');
      return true;
    } catch (error) {
      return false;
    }
  }

  // \`selector\` may be a list, in which case the first selector that matches an
  // ancestor wins — nearest-ancestor semantics would otherwise pick the inner
  // wrapper and leave the outer container behind as blank space.
  function hideClosest(element, selector) {
    if (!element) return false;
    var target = null;
    if (selector && element.closest) {
      var selectors = Object.prototype.toString.call(selector) === '[object Array]' ? selector : [selector];
      for (var i = 0; i < selectors.length && !target; i++) {
        target = element.closest(selectors[i]);
      }
    }
    return hide(target || element);
  }

  function injectStyle() {
    var root = document.head || document.documentElement;
    if (!root) return;
    var style = document.getElementById(STYLE_ID);
    if (style && style.parentNode === root) return;
    if (style && style.parentNode) style.parentNode.removeChild(style);
    style = document.createElement('style');
    style.id = STYLE_ID;
    style.type = 'text/css';
    style.appendChild(document.createTextNode(CSS));
    root.appendChild(style);
  }

  function markPath() {
    var root = document.documentElement;
    if (!root) return;
    var path = location.pathname || '/';
    if (root.getAttribute('data-sb-path') !== path) root.setAttribute('data-sb-path', path);
    if (root.getAttribute('data-sb-site') !== KEY) root.setAttribute('data-sb-site', KEY);
  }

  function applyRedirects() {
    for (var i = 0; i < REDIRECTS.length; i++) {
      var rule = REDIRECTS[i];
      if (location.pathname !== rule.from) continue;
      if (rule.onlyWhenNoQuery && location.search) continue;
      var target = new URL(rule.to, location.href).href;
      if (target === location.href) continue;
      notify('redirect', { from: location.href, to: target });
      location.replace(target);
      return true;
    }
    return false;
  }

  function applyTextRules() {
    for (var i = 0; i < TEXT_RULES.length; i++) {
      var rule = TEXT_RULES[i];
      var candidates = qsa(rule.match);
      for (var j = 0; j < candidates.length; j++) {
        var element = candidates[j];
        var value = textOf(element);
        if (!value) continue;
        if (rule.maxTextLength && value.length > rule.maxTextLength) continue;
        var lowered = value.toLowerCase();
        for (var k = 0; k < rule.text.length; k++) {
          var needle = String(rule.text[k]).toLowerCase();
          var hit = rule.exact ? lowered === needle : lowered.indexOf(needle) !== -1;
          if (hit) {
            hideClosest(element, rule.closest);
            break;
          }
        }
      }
    }
  }

  var sb = {
    key: KEY,
    /** Scratch space for site scripts that need to remember something. */
    state: {},
    qsa: qsa,
    text: textOf,
    hide: hide,
    hideClosest: hideClosest,
    notify: notify,
    path: function () {
      return location.pathname || '/';
    },
    /** First element matching \`selector\` whose text passes \`predicate\`. */
    findByText: function (selector, predicate, root) {
      var candidates = qsa(selector, root);
      for (var i = 0; i < candidates.length; i++) {
        if (predicate(textOf(candidates[i]), candidates[i])) return candidates[i];
      }
      return null;
    },
    /**
     * Walks up at most \`levels\` parents (never past <body>, never past
     * \`stopSelector\`) and hides what it lands on. For blocks whose wrapper has
     * no stable selector of its own.
     */
    hideUp: function (element, levels, stopSelector) {
      var node = element;
      for (var i = 0; i < levels && node && node.parentElement; i++) {
        var parent = node.parentElement;
        if (parent === document.body || parent === document.documentElement) break;
        if (stopSelector && parent.matches && parent.matches(stopSelector)) break;
        node = parent;
      }
      return hide(node);
    },
    /** Hides every element matching \`selector\` whose text passes \`predicate\`. */
    hideByText: function (selector, predicate, closest) {
      var candidates = qsa(selector);
      for (var i = 0; i < candidates.length; i++) {
        if (predicate(textOf(candidates[i]), candidates[i])) hideClosest(candidates[i], closest);
      }
    },
  };

  function siteSweep() {
    ${site.sweep ?? '/* no site-specific sweep */'}
  }

  var sweeping = false;
  function sweep() {
    if (sweeping) return;
    sweeping = true;
    try {
      markPath();
      injectStyle();
      if (applyRedirects()) return;
      applyTextRules();
      siteSweep();
    } catch (error) {
      notify('error', String((error && error.message) || error));
    } finally {
      sweeping = false;
    }
  }

  var scheduled = false;
  function scheduleSweep() {
    if (scheduled) return;
    scheduled = true;
    var run = function () {
      scheduled = false;
      sweep();
    };
    if (window.requestAnimationFrame) window.requestAnimationFrame(run);
    else setTimeout(run, 16);
  }

  function observe() {
    var root = document.documentElement || document.body;
    if (!root || !window.MutationObserver) return;
    if (sb.state.__observer) sb.state.__observer.disconnect();
    var observer = new MutationObserver(scheduleSweep);
    observer.observe(root, { childList: true, subtree: true });
    sb.state.__observer = observer;
  }

  function onNavigation() {
    sb.state.navigatedAt = Date.now();
    scheduleSweep();
  }

  function patchHistory(name) {
    var original = history[name];
    if (typeof original !== 'function' || original.__socialBlock) return;
    var patched = function () {
      var result = original.apply(this, arguments);
      onNavigation();
      return result;
    };
    patched.__socialBlock = true;
    history[name] = patched;
  }

  window.__SOCIAL_BLOCK__ = { key: KEY, sweep: sweep, sb: sb };

  patchHistory('pushState');
  patchHistory('replaceState');
  window.addEventListener('popstate', onNavigation);
  window.addEventListener('DOMContentLoaded', function () {
    observe();
    sweep();
  });
  window.addEventListener('load', function () {
    observe();
    sweep();
  });
  // The SPAs render long after "load", and re-render on their own schedule.
  setInterval(sweep, 1000);

  observe();
  sweep();
})();
true;
`;
}
