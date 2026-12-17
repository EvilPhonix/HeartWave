import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useStoreHydrated } from '@/hooks/useStoreHydrated';
import { useAppStore } from '@/store/appStore';
import { Background } from '@/ui/components';
import { colors, fonts, glow, radius } from '@/ui/theme';

export default function IndexScreen() {
  const hydrated = useStoreHydrated();
  const profile = useAppStore((state) => state.profile);

  if (!hydrated) {
    return (
      <Background>
        <View style={styles.loading}>
          <View style={styles.logo}>
            <Text style={styles.logoHeart}>♥</Text>
          </View>
          <Text style={styles.wordmark}>HeartWave</Text>
          <ActivityIndicator color={colors.primary} style={styles.spinner} />
        </View>
      </Background>
    );
  }

  return <Redirect href={profile ? '/nearby' : '/onboarding'} />;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...glow.coral,
  },
  logoHeart: {
    color: colors.onAccent,
    fontSize: 40,
  },
  wordmark: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 28,
    marginTop: 18,
    letterSpacing: 0.2,
  },
  spinner: {
    marginTop: 28,
  },
});
