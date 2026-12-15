import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { restartBle } from '@/ble/bleEngine';
import { useNow } from '@/hooks/useNow';
import { useAppStore } from '@/store/appStore';
import {
  useLiveIncomingCount,
  useNearbyPeerViews,
} from '@/store/useSelectors';
import { FingerprintHeart } from '@/ui/FingerprintHeart';
import { HeartSeal } from '@/ui/HeartSeal';
import { NearbySheet } from '@/ui/NearbySheet';
import { colors, fonts, gradients, shadow } from '@/ui/theme';

export default function NearbyScreen() {
  const router = useRouter();
  const now = useNow(10_000);
  const { width, height } = useWindowDimensions();
  const settings = useAppStore((state) => state.settings);
  const ble = useAppStore((state) => state.ble);
  const likes = useAppStore((state) => state.likes);
  const received = useAppStore((state) => state.received);
  const peers = useNearbyPeerViews(now);
  const incomingCount = useLiveIncomingCount(now);
  const ringSignal = useAppStore((state) => state.ringSignal);
  const toggleLike = useAppStore((state) => state.toggleLike);
  const simulateRing = useAppStore((state) => state.simulateRing);
  const [sheetOpen, setSheetOpen] = useState(false);

  const mutualCount = peers.filter(
    (peer) => Boolean(likes[peer.userId]) && Boolean(received[peer.userId]?.active)
  ).length;

  const heartSize = Math.min(width * 0.5, height * 0.26, 220);

  const status = settings.demoMode
    ? { label: 'Demo mode', dot: colors.warning }
    : ble.phase === 'active'
      ? { label: 'Discovering', dot: colors.success }
      : ble.phase === 'starting'
        ? { label: 'Starting', dot: colors.warning }
        : ble.phase === 'needs-permission'
          ? { label: 'Allow Bluetooth', dot: colors.warning }
          : ble.phase === 'bluetooth-off'
            ? { label: 'Bluetooth off', dot: colors.danger }
            : ble.phase === 'unsupported'
              ? { label: 'Not supported', dot: colors.danger }
              : ble.phase === 'error'
                ? { label: 'Paused', dot: colors.danger }
                : { label: 'Paused', dot: colors.white };

  const handleTopAction = () => {
    void Haptics.selectionAsync().catch(() => undefined);
    if (settings.demoMode) {
      simulateRing('demo-jae');
    } else {
      void restartBle();
    }
  };

  const handleToggleLike = (peerId: string, alias: string) => {
    void Haptics.selectionAsync().catch(() => undefined);
    toggleLike(peerId, alias);
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={gradients.hero}
        locations={[0, 0.42, 0.72, 1]}
        start={{ x: 0.12, y: 0 }}
        end={{ x: 0.88, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.hazeTop} />
      <View pointerEvents="none" style={styles.hazeBottom} />

      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${status.label}. Open nearby hearts`}
            onPress={() => setSheetOpen(true)}
            style={({ pressed }) => [styles.statusChip, pressed && styles.pressed]}
          >
            <View style={[styles.statusDot, { backgroundColor: status.dot }]} />
            <Text style={styles.statusLabel}>{status.label}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              settings.demoMode ? 'Test a nearby ring' : 'Restart nearby discovery'
            }
            onPress={handleTopAction}
            style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}
          >
            <Ionicons
              name={settings.demoMode ? 'heart-circle' : 'refresh'}
              size={20}
              color={colors.white}
            />
          </Pressable>
        </View>

        <View style={styles.body}>
          <View style={styles.brandBlock}>
            <Text style={styles.wordmark}>LoveAlarm</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open nearby hearts"
            onPress={() => setSheetOpen(true)}
            style={({ pressed }) => [styles.heartPress, pressed && styles.pressedHeart]}
          >
            <FingerprintHeart size={heartSize} active={peers.length > 0} burstKey={ringSignal} />
          </Pressable>

          <View style={styles.countBlock}>
            <Text style={styles.count}>{incomingCount}</Text>
            <Text style={styles.countLabel}>
              {incomingCount === 1 ? 'person likes you' : 'people like you'}
            </Text>
          </View>

          <View style={styles.sealBlock}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="See people nearby"
              onPress={() => setSheetOpen(true)}
              style={({ pressed }) => [styles.sealPress, pressed && styles.pressedHeart]}
            >
              <HeartSeal size={100} />
            </Pressable>
            <Text style={styles.sealLabel}>
              {peers.length > 0
                ? `${peers.length} ${peers.length === 1 ? 'person' : 'people'} nearby · tap to see`
                : settings.demoMode
                  ? 'Simulated hearts nearby · tap to see'
                  : 'Tap to see who is close'}
            </Text>
          </View>
        </View>
      </SafeAreaView>

      <NearbySheet
        visible={sheetOpen}
        peers={peers}
        incomingCount={incomingCount}
        mutualCount={mutualCount}
        demoMode={settings.demoMode}
        bleError={ble.error}
        now={now}
        onClose={() => setSheetOpen(false)}
        onToggleLike={(peer) => handleToggleLike(peer.userId, peer.alias)}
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
    backgroundColor: gradients.hero[0],
  },
  safe: { flex: 1 },
  hazeTop: {
    position: 'absolute',
    width: 460,
    height: 460,
    borderRadius: 230,
    top: -250,
    right: -150,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  hazeBottom: {
    position: 'absolute',
    width: 380,
    height: 380,
    borderRadius: 190,
    bottom: -210,
    left: -160,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  topBar: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 6,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.34)',
    backgroundColor: 'rgba(9, 62, 72, 0.16)',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusLabel: {
    color: colors.white,
    fontFamily: fonts.bodySemi,
    fontSize: 10,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.34)',
    backgroundColor: 'rgba(9, 62, 72, 0.14)',
  },
  body: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 26,
    paddingBottom: 8,
  },
  brandBlock: {
    alignItems: 'center',
  },
  wordmark: {
    color: colors.white,
    fontFamily: fonts.display,
    fontSize: 26,
    letterSpacing: 0.4,
    textShadowColor: 'rgba(8, 62, 72, 0.22)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  heartPress: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedHeart: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
  countBlock: {
    alignItems: 'center',
    gap: 1,
  },
  count: {
    color: colors.white,
    fontFamily: fonts.body,
    fontSize: 64,
    lineHeight: 70,
    letterSpacing: -1.6,
    textShadowColor: 'rgba(8, 62, 72, 0.18)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  countLabel: {
    color: 'rgba(255, 255, 255, 0.82)',
    fontFamily: fonts.bodySemi,
    fontSize: 10.5,
    letterSpacing: 1.7,
    textTransform: 'uppercase',
  },
  sealBlock: {
    alignItems: 'center',
    gap: 12,
  },
  sealPress: {
    borderRadius: 999,
    ...shadow.seal,
  },
  sealLabel: {
    color: 'rgba(255, 255, 255, 0.78)',
    fontFamily: fonts.bodyMedium,
    fontSize: 11.5,
    letterSpacing: 0.2,
    textAlign: 'center',
    maxWidth: 260,
  },
  pressed: {
    opacity: 0.78,
  },
});
