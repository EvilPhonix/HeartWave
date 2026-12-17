import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { restartBle } from '@/ble/bleEngine';
import type { AlarmItem } from '@/core/types';
import { useNow } from '@/hooks/useNow';
import { useAppStore } from '@/store/appStore';
import {
  useLiveIncomingCount,
  useNearbyPeerViews,
} from '@/store/useSelectors';
import {
  IconButton,
  StatusPill,
} from '@/ui/components';
import { NearbySheet } from '@/ui/NearbySheet';
import { RadarDisc } from '@/ui/RadarDisc';
import { colors, fonts, glow, gradients, radius } from '@/ui/theme';

const QUICK_PAUSE_DELAY_MS = 600;

type PillTone = 'neutral' | 'active' | 'warning' | 'danger';

export default function NearbyScreen() {
  const router = useRouter();
  const now = useNow(10_000);
  const { width, height } = useWindowDimensions();
  const settings = useAppStore((state) => state.settings);
  const ble = useAppStore((state) => state.ble);
  const likes = useAppStore((state) => state.likes);
  const received = useAppStore((state) => state.received);
  const ringSignal = useAppStore((state) => state.ringSignal);
  const toggleLike = useAppStore((state) => state.toggleLike);
  const blockPeer = useAppStore((state) => state.blockPeer);
  const simulateRing = useAppStore((state) => state.simulateRing);
  const setSetting = useAppStore((state) => state.setSetting);
  const dismissAlarm = useAppStore((state) => state.dismissAlarm);
  const peers = useNearbyPeerViews(now);
  const incomingCount = useLiveIncomingCount(now);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [arrival, setArrival] = useState<AlarmItem | null>(null);
  const [arrivalAnim] = useState(() => new Animated.Value(0));
  const [countPulse] = useState(() => new Animated.Value(0));
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const useNativeDriver = Platform.OS !== 'web';

  const paused = settings.discoveryPaused;

  // A like rings into the radar itself instead of opening a full-screen page.
  // The heart bursts via `burstKey`, the count beneath it pulses, and a small
  // note slides in for a few seconds without moving the disc.
  useEffect(() => {
    const showArrival = (alarm: AlarmItem) => {
      setArrival(alarm);
      arrivalAnim.stopAnimation();
      arrivalAnim.setValue(0);
      countPulse.stopAnimation();
      countPulse.setValue(0);

      Animated.parallel([
        Animated.spring(arrivalAnim, {
          toValue: 1,
          friction: 8,
          tension: 55,
          useNativeDriver,
        }),
        Animated.sequence([
          Animated.timing(countPulse, {
            toValue: 1,
            duration: 180,
            easing: Easing.out(Easing.cubic),
            useNativeDriver,
          }),
          Animated.timing(countPulse, {
            toValue: 0,
            duration: 520,
            easing: Easing.out(Easing.cubic),
            useNativeDriver,
          }),
        ]),
      ]).start();

      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
      }
      hideTimer.current = setTimeout(() => {
        Animated.timing(arrivalAnim, {
          toValue: 0,
          duration: 340,
          easing: Easing.in(Easing.quad),
          useNativeDriver,
        }).start(({ finished }) => {
          if (finished) {
            setArrival(null);
            dismissAlarm();
          }
        });
      }, 5600);
    };

    const unsubscribe = useAppStore.subscribe((state, previous) => {
      if (state.ringSignal === previous.ringSignal) {
        return;
      }
      const alarm = state.activeAlarm;
      if (alarm) {
        showArrival(alarm);
      }
    });

    return () => {
      unsubscribe();
      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
      }
    };
  }, [arrivalAnim, countPulse, dismissAlarm, useNativeDriver]);

  const discSize = Math.round(
    Math.min(width - 84, 326, height * 0.43)
  );

  const status: { label: string; tone: PillTone; message: string } = paused
    ? {
        label: 'Paused',
        tone: 'warning',
        message: 'Nothing is scanned or shared. Hold the radar to start again.',
      }
    : settings.demoMode
      ? {
          label: 'Demo mode',
          tone: 'warning',
          message: 'Previewing simulated hearts. Real Bluetooth discovery is off.',
        }
      : ble.phase === 'active'
        ? {
            label: 'Discovering',
            tone: 'active',
            message:
              peers.length > 0
                ? `${peers.length} ${peers.length === 1 ? 'heart' : 'hearts'} close by right now.`
                : 'Keep HeartWave open near people you want to find.',
          }
        : ble.phase === 'starting'
          ? { label: 'Starting', tone: 'warning', message: 'Waking up nearby discovery.' }
          : ble.phase === 'needs-permission'
            ? {
                label: 'Allow nearby',
                tone: 'warning',
                message: 'Nearby devices permission is needed to find hearts.',
              }
            : ble.phase === 'bluetooth-off'
              ? {
                  label: 'Bluetooth off',
                  tone: 'danger',
                  message: 'Turn on Bluetooth so nearby hearts can reach you.',
                }
              : ble.phase === 'unsupported'
                ? {
                    label: 'Not supported',
                    tone: 'danger',
                    message: 'This device cannot scan for nearby hearts.',
                  }
                : ble.phase === 'error'
                  ? {
                      label: 'Needs attention',
                      tone: 'danger',
                      message: ble.error ?? 'Nearby discovery needs another try.',
                    }
                  : {
                      label: 'Paused',
                      tone: 'neutral',
                      message: 'Nearby discovery is not running right now.',
                    };

  const radarPeers = peers.map((peer) => ({
    userId: peer.userId,
    rssi: peer.rssi,
    mutual: Boolean(likes[peer.userId]) && Boolean(received[peer.userId]?.active),
  }));

  const togglePause = () => {
    const next = !paused;
    setSetting('discoveryPaused', next);
    void Haptics.notificationAsync(
      next
        ? Haptics.NotificationFeedbackType.Warning
        : Haptics.NotificationFeedbackType.Success
    ).catch(() => undefined);
  };

  const handleTopAction = () => {
    void Haptics.selectionAsync().catch(() => undefined);
    if (settings.demoMode) {
      simulateRing('demo-jae');
    } else if (paused) {
      togglePause();
    } else {
      void restartBle();
    }
  };

  const handleToggleLike = (peerId: string, alias: string) => {
    void Haptics.selectionAsync().catch(() => undefined);
    toggleLike(peerId, alias);
  };

  const handleBlockPeer = (peer: (typeof peers)[number]) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
      () => undefined
    );
    blockPeer(peer.userId, peer.alias);
  };

  const dismissArrival = () => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
    Animated.timing(arrivalAnim, {
      toValue: 0,
      duration: 180,
      easing: Easing.in(Easing.quad),
      useNativeDriver,
    }).start(({ finished }) => {
      if (finished) {
        setArrival(null);
        dismissAlarm();
      }
    });
  };

  const openAdmirers = () => {
    dismissArrival();
    router.navigate('/admirers');
  };

  const radarLabel = paused
    ? `Radar paused. ${peers.length} ${peers.length === 1 ? 'person' : 'people'} nearby.`
    : `Radar. ${peers.length} ${peers.length === 1 ? 'person' : 'people'} nearby, ${incomingCount} ${incomingCount === 1 ? 'person likes' : 'people like'} you.`;

  const likesLabel =
    incomingCount === 0
      ? 'No one nearby has liked you yet'
      : incomingCount === 1
        ? '1 person nearby likes you'
        : `${incomingCount} people nearby like you`;

  const arrivalTitle = arrival
    ? arrival.mutual
      ? `It's mutual with ${arrival.displayName ?? 'your crush'}`
      : 'Someone nearby likes you'
    : '';
  const arrivalText = arrival
    ? arrival.mutual
      ? 'You both chose each other. Say hi while you are close.'
      : 'Their name stays hidden until you like them back.'
    : '';

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={gradients.screen}
        locations={[0, 0.55, 1]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topBar}>
          <StatusPill
            label={status.label}
            tone={status.tone}
            onPress={() => setSheetOpen(true)}
            hint="Opens nearby hearts"
          />
          <View style={styles.topActions}>
            <IconButton
              icon="person-add-outline"
              label="Add a crush by code"
              tone="rose"
              onPress={() => router.push('/add-crush')}
            />
            <IconButton
              icon={settings.demoMode ? 'heart-circle-outline' : paused ? 'play' : 'refresh'}
              label={
                settings.demoMode
                  ? 'Test a nearby ring'
                  : paused
                    ? 'Resume nearby discovery'
                    : 'Restart nearby discovery'
              }
              onPress={handleTopAction}
            />
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.brandBlock}>
            <View style={styles.brandLockup}>
              <Text style={styles.wordmark}>HeartWave</Text>
              <Ionicons
                name="heart"
                size={15}
                color={colors.primary}
                style={styles.wordmarkHeart}
              />
            </View>
            <Text style={styles.tagline}>
              {paused
                ? 'Discovery is paused'
                : settings.demoMode
                  ? 'Simulated hearts nearby'
                  : 'Love is closer than you think'}
            </Text>
          </View>

          <View style={styles.radarArea}>
            {arrival ? (
              <Animated.View
                pointerEvents="box-none"
                style={[
                  styles.arrivalWrap,
                  {
                    opacity: arrivalAnim,
                    transform: [
                      {
                        translateY: arrivalAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [-10, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${arrivalTitle}. ${arrivalText} Opens Admirers.`}
                  accessibilityLiveRegion="polite"
                  onPress={openAdmirers}
                  style={({ pressed }) => [
                    styles.arrival,
                    arrival.mutual && styles.arrivalMutual,
                    pressed && styles.arrivalPressed,
                  ]}
                >
                  <LinearGradient
                    colors={
                      arrival.mutual
                        ? gradients.coral
                        : ['#FFFFFF', '#FFEFF1']
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    pointerEvents="none"
                    style={styles.arrivalFill}
                  />
                  <View
                    style={[
                      styles.arrivalIcon,
                      arrival.mutual && styles.arrivalIconMutual,
                    ]}
                  >
                    <Ionicons
                      name="heart"
                      size={16}
                      color={colors.onAccent}
                    />
                  </View>
                  <View style={styles.arrivalCopy}>
                    <Text
                      style={[
                        styles.arrivalTitle,
                        arrival.mutual && styles.arrivalTitleMutual,
                      ]}
                    >
                      {arrivalTitle}
                    </Text>
                    <Text
                      style={[
                        styles.arrivalText,
                        arrival.mutual && styles.arrivalTextMutual,
                      ]}
                    >
                      {arrivalText}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={arrival.mutual ? colors.onAccent : colors.primary}
                  />
                </Pressable>
              </Animated.View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={radarLabel}
              accessibilityHint="Tap to see nearby hearts. Long press to pause or resume discovery."
              accessibilityState={{ selected: paused }}
              delayLongPress={QUICK_PAUSE_DELAY_MS}
              onPress={() => setSheetOpen(true)}
              onLongPress={togglePause}
              style={({ pressed }) => [pressed && styles.radarPressed]}
            >
              <RadarDisc
                size={discSize}
                active={ble.phase === 'active' || settings.demoMode}
                paused={paused}
                peers={radarPeers}
                burstKey={ringSignal}
              />
            </Pressable>

            <Animated.View
              accessibilityLiveRegion="polite"
              accessibilityLabel={likesLabel}
              style={[
                styles.likesRow,
                incomingCount > 0 && styles.likesRowActive,
                {
                  transform: [
                    {
                      scale: countPulse.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.14],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Ionicons
                name={incomingCount > 0 ? 'heart' : 'heart-outline'}
                size={14}
                color={incomingCount > 0 ? colors.primaryBright : colors.textMuted}
              />
              <Text
                style={[
                  styles.likesLabel,
                  incomingCount > 0 && styles.likesLabelActive,
                ]}
              >
                {likesLabel}
              </Text>
            </Animated.View>

            <View style={styles.gestureRow}>
              <Ionicons
                name={paused ? 'play' : 'pause'}
                size={12}
                color={paused ? colors.warning : colors.textMuted}
              />
              <Text style={[styles.gestureHint, paused && styles.gestureHintPaused]}>
                {paused ? 'Hold the radar to resume' : 'Hold the radar to pause'}
              </Text>
            </View>
          </View>

          <Text style={styles.statusMessage}>{status.message}</Text>
        </View>
      </SafeAreaView>

      <NearbySheet
        visible={sheetOpen}
        peers={peers}
        incomingCount={incomingCount}
        demoMode={settings.demoMode}
        bleError={ble.error}
        now={now}
        onClose={() => setSheetOpen(false)}
        onToggleLike={(peer) => handleToggleLike(peer.userId, peer.alias)}
        onBlockPeer={handleBlockPeer}
        onManageLikes={() => router.push('/manage-likes')}
        onTestRing={() => simulateRing('demo-jae')}
        onRetry={() => void restartBle()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  safe: { flex: 1 },
  topBar: {
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 22,
    paddingTop: 6,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  body: {
    flex: 1,
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingBottom: 10,
    paddingTop: 4,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 2,
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  wordmark: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 36,
    lineHeight: 43,
    letterSpacing: -0.5,
  },
  wordmarkHeart: {
    marginTop: 5,
    transform: [{ rotate: '14deg' }],
  },
  tagline: {
    color: colors.primaryBright,
    fontFamily: fonts.displayItalic,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  radarArea: {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    minHeight: 220,
  },
  arrivalWrap: {
    position: 'absolute',
    top: 2,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 5,
  },
  arrival: {
    width: '100%',
    maxWidth: 360,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 12,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    ...glow.card,
  },
  arrivalFill: {
    borderRadius: radius.card,
  },
  arrivalMutual: {
    borderColor: 'rgba(255, 255, 255, 0.28)',
    backgroundColor: colors.primary,
  },
  arrivalPressed: {
    opacity: 0.86,
  },
  arrivalIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  arrivalIconMutual: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  arrivalCopy: {
    flex: 1,
    gap: 2,
  },
  arrivalTitle: {
    color: colors.text,
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    lineHeight: 19,
  },
  arrivalTitleMutual: {
    color: colors.onAccent,
  },
  arrivalText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  arrivalTextMutual: {
    color: 'rgba(255, 249, 247, 0.9)',
  },
  radarPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.992 }],
  },
  likesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  likesRowActive: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    ...glow.card,
  },
  likesLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 13.5,
  },
  likesLabelActive: {
    color: colors.primaryBright,
    fontFamily: fonts.bodyBold,
  },
  gestureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
  },
  gestureHint: {
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
  gestureHintPaused: {
    color: colors.warning,
    fontFamily: fonts.bodySemi,
  },
  statusMessage: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 10,
    maxWidth: 320,
  },
});
