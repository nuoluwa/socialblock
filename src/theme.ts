export const colors = {
  background: '#0B0B0F',
  surface: '#16161D',
  border: '#2A2A35',
  text: '#F5F5F7',
  textMuted: '#8E8E99',
  overlay: 'rgba(11, 11, 15, 0.82)',
};

/**
 * Mobile Safari on current iOS. The sites gate logins (and sometimes the whole
 * page) on a recognised browser UA, so the default WKWebView string is not
 * usable here.
 */
export const MOBILE_SAFARI_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
