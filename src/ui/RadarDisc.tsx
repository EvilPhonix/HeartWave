import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';

import { hashString } from '@/core/ids';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { FingerprintHeart } from '@/ui/FingerprintHeart';
import { colors, fonts } from '@/ui/theme';

export interface RadarPeer {
  userId: string;
  rssi: number | null;
  mutual?: boolean;
}

interface RadarDiscProps {
  size: number;
  /** Discovery is actively scanning and advertising. */
  active?: boolean;
  paused?: boolean;
  peers: RadarPeer[];
  /** Bump when a like rings so the inner heart pulses. */
  burstKey?: number;
}

/** Fades to transparent at the rim so the radar has no hard circle outline. */
const RADAR_WASH = [
  'rgba(255, 255, 255, 0.55)',
  'rgba(255, 240, 241, 0.2)',
  'rgba(250, 220, 227, 0)',
] as const;
const MAX_BLIPS = 7;
const SWEEP_DURATION_MS = 7200;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * The borderless rose radar wash on the Nearby screen. It is purely decorative:
 * the surrounding Pressable owns the accessible label and the long-press pause.
 */
export function RadarDisc({
  size,
  active = false,
  paused = false,
  peers,
  burstKey,
}: RadarDiscProps) {
  const reduceMotion = useReducedMotion();
  const [spin] = useState(() => new Animated.Value(0));
  const [blipPulse] = useState(() => new Animated.Value(0));

  const spinning = active && !paused && !reduceMotion;

  useEffect(() => {
    if (!spinning) {
      spin.stopAnimation();
      spin.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: SWEEP_DURATION_MS,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      })
    );
    loop.start();
    return () => loop.stop();
  }, [spin, spinning]);

  useEffect(() => {
    if (paused || reduceMotion) {
      blipPulse.stopAnimation();
      blipPulse.setValue(0.5);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(blipPulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(blipPulse, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [blipPulse, paused, reduceMotion]);

  const center = size / 2;
  const radius = size / 2;
  const heartSize = Math.round(size * 0.5);
  const visiblePeers = peers.slice(0, MAX_BLIPS);
  const overflow = peers.length - visiblePeers.length;

  const blips = visiblePeers.map((peer, index) => {
    const hash = hashString(peer.userId);
    const angle = (((hash % 360) + index * 41) * Math.PI) / 180;
    const rssi = peer.rssi ?? -70;
    const closeness = clamp((-45 - rssi) / 45, 0, 1);
    const distance = (0.24 + closeness * 0.48) * radius;
    const x = center + Math.cos(angle) * distance;
    const y = center + Math.sin(angle) * distance;
    const box = peer.mutual ? 24 : 20;

    return (
      <View
        key={peer.userId}
        style={[
          styles.blip,
          peer.mutual && styles.blipMutual,
          {
            width: box,
            height: box,
            borderRadius: box / 2,
            left: x - box / 2,
            top: y - box / 2,
          },
        ]}
      >
        <Ionicons
          name="heart"
          size={peer.mutual ? 17 : 12}
          color={peer.mutual ? colors.primary : colors.glowGold}
        />
      </View>
    );
  });

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.disc,
        {
          width: size,
          height: size,
          borderRadius: radius,
        },
      ]}
    >
      <LinearGradient
        colors={RADAR_WASH}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {!paused ? (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [
                {
                  rotate: spin.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '360deg'],
                  }),
                },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={['rgba(194, 37, 92, 0)', 'rgba(194, 37, 92, 0.24)']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{
              position: 'absolute',
              left: center,
              top: 0,
              width: center,
              height: size,
              borderTopRightRadius: center,
              borderBottomRightRadius: center,
              opacity: spinning ? 1 : 0.35,
            }}
          />
        </Animated.View>
      ) : null}

      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          paused
            ? { opacity: 0.35 }
            : {
                opacity: blipPulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.72, 1],
                }),
              },
        ]}
      >
        {blips}
      </Animated.View>

      <View style={[styles.heartWrap, StyleSheet.absoluteFill]}>
        <FingerprintHeart size={heartSize} active={active && !paused} burstKey={burstKey} />
      </View>

      {paused ? (
        <View style={styles.pausedBadge}>
          <Ionicons name="pause" size={12} color={colors.warning} />
          <Text style={styles.pausedLabel}>Paused</Text>
        </View>
      ) : null}

      {overflow > 0 && !paused ? (
        <View style={[styles.overflowBadge, { bottom: size * 0.08 }]}>
          <Text style={styles.overflowLabel}>+{overflow} nearby</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  disc: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blip: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.95,
  },
  blipMutual: {
    backgroundColor: 'rgba(194, 37, 92, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(194, 37, 92, 0.24)',
  },
  heartWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pausedBadge: {
    position: 'absolute',
    bottom: '9%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    backgroundColor: colors.warningFaint,
  },
  pausedLabel: {
    color: colors.warning,
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  overflowBadge: {
    position: 'absolute',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
  overflowLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 11,
  },
});
