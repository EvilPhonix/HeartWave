import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useStoreHydrated } from '@/hooks/useStoreHydrated';
import { useAppStore } from '@/store/appStore';
import { Background } from '@/ui/components';
import { colors, fonts } from '@/ui/theme';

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
          <Text style={styles.wordmark}>LoveAlarm</Text>
          <ActivityIndicator color={colors.white} style={styles.spinner} />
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
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoHeart: {
    color: colors.white,
    fontSize: 40,
  },
  wordmark: {
    color: colors.white,
    fontFamily: fonts.display,
    fontSize: 31,
    marginTop: 18,
    textShadowColor: 'rgba(8, 62, 72, 0.22)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  spinner: {
    marginTop: 28,
  },
});
