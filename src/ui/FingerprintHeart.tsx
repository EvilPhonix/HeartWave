import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { colors } from '@/ui/theme';

interface FingerprintHeartProps {
  size?: number;
  active?: boolean;
  /**
   * Bump this value when a like arrives. The heart swells and releases one
   * burst, then settles back into its idle pulse.
   */
  burstKey?: number;
}

const RIDGES = [
  { scale: 1, opacity: 0.95 },
  { scale: 0.86, opacity: 0.82 },
  { scale: 0.72, opacity: 0.68 },
  { scale: 0.58, opacity: 0.54 },
  { scale: 0.44, opacity: 0.4 },
  { scale: 0.3, opacity: 0.26 },
];

/**
 * The reference art is a heart built from nested white ridges, like a
 * fingerprint. Stacking heart outlines reproduces that line-art feeling
 * without shipping a bitmap.
 */
export function FingerprintHeart({
  size = 196,
  active = false,
  burstKey,
}: FingerprintHeartProps) {
  const [pulse] = useState(() => new Animated.Value(0));
  const [burst] = useState(() => new Animated.Value(0));
  const seenBurst = useRef(burstKey);

  useEffect(() => {
    if (burstKey === undefined) {
      return;
    }
    // Mounting is not a like; only a change after the first render bursts.
    if (seenBurst.current === burstKey) {
      return;
    }
    seenBurst.current = burstKey;

    burst.stopAnimation();
    burst.setValue(0);
    Animated.sequence([
      Animated.timing(burst, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(burst, {
        toValue: 0,
        duration: 780,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, [burst, burstKey]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: active ? 1400 : 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: active ? 1400 : 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active, pulse]);

  return (
    <View style={[styles.stage, { width: size, height: size }]}>
      {active ? <View style={[styles.glow, { width: size * 0.7, height: size * 0.7 }]} /> : null}

      <Animated.View
        pointerEvents="none"
        style={[
          styles.burstRing,
          {
            width: size * 0.86,
            height: size * 0.86,
            borderRadius: size * 0.43,
            opacity: burst.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.5],
            }),
            transform: [
              {
                scale: burst.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.72, 1.16],
                }),
              },
            ],
          },
        ]}
      />

      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.center,
          {
            transform: [
              {
                scale: burst.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.12],
                }),
              },
            ],
          },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.center,
            {
              opacity: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [0.28, 0.02],
              }),
              transform: [
                {
                  scale: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.94, 1.14],
                  }),
                },
              ],
            },
          ]}
        >
          <Ionicons name="heart-outline" size={size} color={colors.white} />
        </Animated.View>

        {RIDGES.map((ridge) => (
          <View
            key={ridge.scale}
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.center]}
          >
            <Ionicons
              name="heart-outline"
              size={size * ridge.scale}
              color={colors.white}
              style={{ opacity: ridge.opacity }}
            />
          </View>
        ))}

        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Ionicons name="heart" size={size * 0.15} color={colors.white} style={styles.core} />
        </View>

        <Ionicons
          name="sparkles"
          size={size * 0.11}
          color={colors.white}
          style={[styles.sparkle, { right: size * 0.12, top: size * 0.13 }]}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  burstRing: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  core: {
    opacity: 0.95,
  },
  sparkle: {
    position: 'absolute',
    opacity: 0.72,
  },
});
