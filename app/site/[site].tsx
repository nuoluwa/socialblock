import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import type {
  ShouldStartLoadRequest,
  WebViewMessageEvent,
  WebViewNavigation,
} from 'react-native-webview/lib/WebViewTypes';

import { buildInjectedScript, getSite, isInternalUrl } from '../../src/blockers';
import { MOBILE_SAFARI_USER_AGENT, colors } from '../../src/theme';

export default function SiteScreen() {
  const params = useLocalSearchParams<{ site?: string }>();
  const site = getSite(params.site);
  const insets = useSafeAreaInsets();
  const webViewRef = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);

  // The script is identical on every load; building it once keeps the WebView
  // from remounting when this screen re-renders.
  const injectedScript = useMemo(() => (site ? buildInjectedScript(site) : ''), [site]);

  const goToPicker = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);

  const onNavigationStateChange = useCallback((navigation: WebViewNavigation) => {
    setCanGoBack(navigation.canGoBack);
  }, []);

  const onShouldStartLoadWithRequest = useCallback(
    (request: ShouldStartLoadRequest) => {
      if (!site) return false;
      const { url } = request;
      if (/^(https?|about|data|blob):/i.test(url)) {
        // Logins bounce through the sites' own auth domains, so anything on a
        // known host stays in the WebView; the rest goes to Safari.
        if (isInternalUrl(site, url)) return true;
        Linking.openURL(url).catch(() => undefined);
        return false;
      }
      // mailto:, tel:, itms-apps:, ...
      Linking.openURL(url).catch(() => undefined);
      return false;
    },
    [site],
  );

  const onMessage = useCallback((event: WebViewMessageEvent) => {
    if (!__DEV__) return;
    try {
      const message = JSON.parse(event.nativeEvent.data);
      if (message?.source === 'social-block') {
        console.log('[social-block]', message.type, message.detail);
      }
    } catch {
      // Pages post their own messages too; ignore anything we did not send.
    }
  }, []);

  if (!site) {
    return (
      <View style={styles.fallback}>
        <Text style={styles.fallbackText}>Unknown site.</Text>
        <Pressable onPress={goToPicker} style={styles.fallbackButton}>
          <Text style={styles.fallbackButtonText}>Back to picker</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: site.name }} />
      <WebView
        ref={webViewRef}
        source={{ uri: site.url }}
        originWhitelist={['https://*', 'http://*']}
        applicationNameForUserAgent="SocialBlock/1.0"
        userAgent={MOBILE_SAFARI_USER_AGENT}
        // Blocking runs before the page's own scripts, and again after each
        // document load in case the first pass raced the app's bootstrap.
        injectedJavaScriptBeforeContentLoaded={injectedScript}
        injectedJavaScript={injectedScript}
        // Keep the login: cookies are shared with the system store and survive
        // relaunches, and the WebView is never in a private session.
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        incognito={false}
        cacheEnabled
        domStorageEnabled
        javaScriptEnabled
        javaScriptCanOpenWindowsAutomatically
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        // The screen's own edge gesture is what returns to the picker.
        allowsBackForwardNavigationGestures={false}
        pullToRefreshEnabled
        setSupportMultipleWindows={false}
        contentInsetAdjustmentBehavior="automatic"
        style={styles.webView}
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        onNavigationStateChange={onNavigationStateChange}
        onShouldStartLoadWithRequest={onShouldStartLoadWithRequest}
        onMessage={onMessage}
      />

      {loading ? (
        <View pointerEvents="none" style={styles.loading}>
          <ActivityIndicator color={site.accent} />
        </View>
      ) : null}

      <View style={[styles.controls, { bottom: insets.bottom + 24 }]}>
        {canGoBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Back within ${site.name}`}
            onPress={() => webViewRef.current?.goBack()}
            style={({ pressed }) => [styles.control, pressed && styles.controlPressed]}
          >
            <Text style={styles.controlGlyph}>‹</Text>
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to picker"
          onPress={goToPicker}
          style={({ pressed }) => [
            styles.control,
            styles.controlPrimary,
            { borderColor: site.accent },
            pressed && styles.controlPressed,
          ]}
        >
          <Text style={styles.controlLabel}>APPS</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  webView: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  controls: {
    position: 'absolute',
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  control: {
    minWidth: 44,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.overlay,
  },
  controlPrimary: {
    borderWidth: 1.5,
  },
  controlPressed: {
    opacity: 0.6,
  },
  controlGlyph: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 26,
    fontWeight: '600',
  },
  controlLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    backgroundColor: colors.background,
  },
  fallbackText: {
    color: colors.text,
    fontSize: 18,
  },
  fallbackButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fallbackButtonText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
});
