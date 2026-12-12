import Ionicons from '@expo/vector-icons/Ionicons';
import {
  setAudioModeAsync,
  useAudioPlayer,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Animated,
  AppState,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppStore } from '@/store/appStore';
import { Avatar } from '@/ui/components';
import { colors, fonts, gradients, radius, shadow } from '@/ui/theme';

const HAPTIC_PULSES = 9;
const HAPTIC_INTERVAL_MS = 850;

export function AlarmOverlay() {
  const router = useRouter();
  const alarm = useAppStore((state) => state.activeAlarm);
  const soundEnabled = useAppStore((state) => state.settings.sound);
  const vibrationEnabled = useAppStore((state) => state.settings.vibration);
  const dismissAlarm = useAppStore((state) => state.dismissAlarm);
  const player = useAudioPlayer(require('../../assets/sounds/love_alarm.mp3'));
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!alarm) {
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 900,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [alarm, pulse]);

  useEffect(() => {
    let cancelled = false;

    if (!alarm || !soundEnabled) {
      player.pause();
      return;
    }

    // With the app in the background the notification owns the sound; two
    // players at once would double the chime.
    if (AppState.currentState !== 'active') {
      player.pause();
      return;
    }

    const start = async () => {
      try {
        await setAudioModeAsync({
          playsInSilentMode: false,
          interruptionMode: 'duckOthers',
          shouldPlayInBackground: false,
          allowsRecording: false,
        });
        if (cancelled) {
          return;
        }
        // expo-audio exposes these as imperative player properties.
        // eslint-disable-next-line react-hooks/immutability
        player.loop = true;
        player.volume = 1;
        await player.seekTo(0);
        if (!cancelled) {
          player.play();
        }
      } catch {
        // Sound is best effort: a missing audio route must not hide the alarm.
      }
    };

    void start();
    return () => {
      cancelled = true;
      player.pause();
    };
  }, [alarm, player, soundEnabled]);

  useEffect(() => {
    if (!alarm || !vibrationEnabled) {
      return;
    }

    // The notification's own vibration handles the pocket case; doubling it
    // here would buzz twice for the same like.
    if (AppState.currentState !== 'active') {
      return;
    }

    let cancelled = false;
    let pulses = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const nextPulse = async () => {
      if (cancelled || pulses >= HAPTIC_PULSES) {
        return;
      }
      pulses += 1;
      await Haptics.impactAsync(
        pulses % 3 === 0
          ? Haptics.ImpactFeedbackStyle.Heavy
          : Haptics.ImpactFeedbackStyle.Medium
      ).catch(() => undefined);
      if (!cancelled) {
        timer = setTimeout(() => {
          void nextPulse();
        }, HAPTIC_INTERVAL_MS);
      }
    };

    void nextPulse();

    return () => {
      cancelled = true;
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [alarm, vibrationEnabled]);

  const handleDismiss = () => {
    void Haptics.selectionAsync().catch(() => undefined);
    dismissAlarm();
  };

  const openLikes = () => {
    dismissAlarm();
    router.push('/likes');
  };

  if (!alarm) {
    return null;
  }

  const badge = alarm.mutual ? 'Mutual match' : 'A secret admirer';
  const title = alarm.mutual
    ? `${alarm.displayName ?? alarm.alias} likes you too`
    : 'Someone nearby likes you';
  const description = alarm.mutual
    ? 'You both chose each other. Say hello while you are still close.'
    : 'The app keeps one-sided admirers masked until you like them back.';

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleDismiss}
    >
      <View style={styles.root}>
        <LinearGradient
          colors={gradients.hero}
          locations={[0, 0.42, 0.72, 1]}
          start={{ x: 0.12, y: 0 }}
          end={{ x: 0.88, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.roseGlow} />

        <SafeAreaView style={styles.safeArea}>
          <View style={styles.content}>
            <View style={styles.badge}>
              <Ionicons
                name={alarm.mutual ? 'heart' : 'heart-half'}
                size={13}
                color={colors.white}
              />
              <Text style={styles.badgeLabel}>{badge}</Text>
            </View>

            <View style={styles.pulseStage}>
              <Animated.View
                style={[
                  styles.pulseRing,
                  {
                    opacity: pulse.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.38, 0],
                    }),
                    transform: [
                      {
                        scale: pulse.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.92, 1.3],
                        }),
                      },
                    ],
                  },
                ]}
              />
              <Animated.View
                style={[
                  styles.pulseRingInner,
                  {
                    opacity: pulse.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.5, 0.12],
                    }),
                    transform: [
                      {
                        scale: pulse.interpolate({
                          inputRange: [0, 1],
                          outputRange: [1, 1.08],
                        }),
                      },
                    ],
                  },
                ]}
              />
              {alarm.mutual ? (
                <Avatar
                  name={alarm.displayName ?? alarm.alias}
                  photoBase64={alarm.photoBase64}
                  photoMime={alarm.photoMime}
                  size={132}
                  ring
                  style={styles.alarmAvatar}
                />
              ) : (
                <View style={[styles.maskedAvatar, shadow.rose]}>
                  <LinearGradient
                    colors={gradients.rose}
                    style={StyleSheet.absoluteFill}
                  />
                  <Ionicons name="heart" size={48} color={colors.white} />
                </View>
              )}
            </View>

            <Text style={styles.title}>{title}</Text>
            <Text style={styles.description}>{description}</Text>

            {alarm.mutual && alarm.displayName ? (
              <Text style={styles.hint}>You are both in Bluetooth range right now.</Text>
            ) : null}

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss alarm"
                onPress={handleDismiss}
                style={({ pressed }) => [styles.primaryOuter, pressed && styles.pressed]}
              >
                <LinearGradient
                  colors={gradients.rose}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.primaryButton}
                >
                  <Text style={styles.primaryLabel}>I&apos;m awake</Text>
                </LinearGradient>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="See who likes you"
                onPress={openLikes}
                style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
              >
                <Ionicons name="heart-circle-outline" size={18} color={colors.white} />
                <Text style={styles.secondaryLabel}>
                  {alarm.mutual ? 'Open matches' : 'See who likes me'}
                </Text>
              </Pressable>
            </View>

            <Text style={styles.footnote}>
              {soundEnabled
                ? 'Sounds may be silent when your phone is on silent. Vibration still tries to pulse.'
                : 'Sound is off. Vibration is your active alert.'}
            </Text>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  safeArea: { flex: 1 },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingVertical: 28,
  },
  roseGlow: {
    position: 'absolute',
    width: 480,
    height: 480,
    borderRadius: 240,
    top: '22%',
    alignSelf: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginBottom: 42,
  },
  badgeLabel: {
    color: colors.white,
    fontFamily: fonts.bodySemi,
    fontSize: 11.5,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  pulseStage: {
    width: 260,
    height: 260,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  pulseRing: {
    position: 'absolute',
    width: 252,
    height: 252,
    borderRadius: 126,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.72)',
  },
  pulseRingInner: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.55)',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  alarmAvatar: {
    borderColor: colors.white,
    borderWidth: 3,
  },
  maskedAvatar: {
    width: 132,
    height: 132,
    borderRadius: 66,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.72)',
  },
  title: {
    color: colors.white,
    fontFamily: fonts.display,
    fontSize: 33,
    lineHeight: 40,
    textAlign: 'center',
    paddingHorizontal: 8,
    textShadowColor: 'rgba(8, 62, 72, 0.24)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  description: {
    color: 'rgba(255, 255, 255, 0.86)',
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 12,
    maxWidth: 320,
  },
  hint: {
    color: '#FFE7EE',
    fontFamily: fonts.bodyMedium,
    fontSize: 12.5,
    marginTop: 14,
    textAlign: 'center',
  },
  actions: {
    width: '100%',
    gap: 11,
    marginTop: 38,
  },
  primaryOuter: {
    borderRadius: radius.pill,
    overflow: 'hidden',
    ...shadow.rose,
  },
  primaryButton: {
    minHeight: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    color: colors.white,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
  },
  secondaryButton: {
    minHeight: 52,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  secondaryLabel: {
    color: colors.white,
    fontFamily: fonts.bodySemi,
    fontSize: 15,
  },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  footnote: {
    color: 'rgba(255, 255, 255, 0.72)',
    fontFamily: fonts.body,
    fontSize: 11.5,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 20,
    maxWidth: 300,
  },
});
