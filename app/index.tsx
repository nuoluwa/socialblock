import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SITES } from '../src/blockers';
import { colors } from '../src/theme';

export default function PickerScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.header}>
        <Text style={styles.title}>SOCIAL-BLOCK</Text>
        <Text style={styles.subtitle}>The parts you chose. None of the parts that chose you.</Text>
      </View>

      <View style={styles.buttons}>
        {SITES.map((site) => (
          <Link key={site.key} href={{ pathname: '/site/[site]', params: { site: site.key } }} asChild>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open ${site.name}`}
              style={({ pressed }) => [
                styles.button,
                { borderColor: site.accent },
                pressed && styles.buttonPressed,
              ]}
            >
              <View style={[styles.accentDot, { backgroundColor: site.accent }]} />
              <View style={styles.buttonText}>
                <Text style={styles.buttonTitle}>{site.name}</Text>
                <Text style={styles.buttonTagline}>{site.tagline}</Text>
              </View>
            </Pressable>
          </Link>
        ))}
      </View>

      <Text style={styles.footer}>Sessions stay signed in between launches.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  header: {
    gap: 8,
  },
  title: {
    color: colors.text,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 2,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 21,
  },
  buttons: {
    gap: 16,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 104,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: colors.surface,
  },
  buttonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.99 }],
  },
  accentDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  buttonText: {
    flex: 1,
    gap: 4,
  },
  buttonTitle: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
  },
  buttonTagline: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  footer: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
});
