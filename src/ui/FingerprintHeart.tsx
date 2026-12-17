import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { useReducedMotion } from '@/hooks/useReducedMotion';
import { colors, motion } from '@/ui/theme';

interface FingerprintHeartProps {
  size?: number;
  active?: boolean;
  /**
   * Bump this value when a like arrives. The heart swells, releases one
   * burst with three tiny hearts, then settles back into its heartbeat.
   */
  burstKey?: number;
}

const RIDGES = [
  { scale: 1, opacity: 1, color: '#C2255C' },
  { scale: 0.86, opacity: 0.94, color: '#D54874' },
  { scale: 0.72, opacity: 0.9, color: '#E46D92' },
  { scale: 0.58, opacity: 0.88, color: '#EF94AF' },
  { scale: 0.44, opacity: 0.92, color: '#F7B6C8' },
];

/**
 * The radar heart: a soft rose-filled heart wrapped in fingerprint ridges,
 * with a tiny gold heart at its centre. Idle motion is a gentle double
 * heartbeat. When the system asks for reduced motion, scales and offsets are
 * dropped and only soft opacity changes remain.
 */
export function FingerprintHeart({
  size = 196,
  active = false,
  burstKey,
}: FingerprintHeartProps) {
  const reduceMotion = useReducedMotion();
  const [pulse] = useState(() => new Animated.Value(0));
  const [beat] = useState(() => new Animated.Value(0));
  const [burst] = useState(() => new Animated.Value(0));
  const [spark] = useState(() => new Animated.Value(0));
  const seenBurst = useRef(burstKey);
  const useNativeDriver = Platform.OS !== 'web';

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
    spark.stopAnimation();
    spark.setValue(0);
    Animated.sequence([
      Animated.timing(burst, {
        toValue: 1,
        duration: reduceMotion ? motion.fade : 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }),
      Animated.timing(burst, {
        toValue: 0,
        duration: reduceMotion ? motion.fade : 760,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }),
    ]).start();

    if (!reduceMotion) {
      Animated.timing(spark, {
        toValue: 1,
        duration: 820,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }).start();
    }
  }, [burst, burstKey, reduceMotion, spark, useNativeDriver]);

  useEffect(() => {
    if (reduceMotion) {
      beat.stopAnimation();
      beat.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(beat, {
          toValue: 1,
          duration: 150,
          easing: Easing.out(Easing.quad),
          useNativeDriver,
        }),
        Animated.timing(beat, {
          toValue: 0,
          duration: 190,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver,
        }),
        Animated.timing(beat, {
          toValue: 0.72,
          duration: 135,
          easing: Easing.out(Easing.quad),
          useNativeDriver,
        }),
        Animated.timing(beat, {
          toValue: 0,
          duration: 230,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver,
        }),
        Animated.delay(1250),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [beat, reduceMotion, useNativeDriver]);

  useEffect(() => {
    const half = motion.pulse / 2;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: half,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: half,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, useNativeDriver]);

  return (
    <View style={[styles.stage, { width: size, height: size }]}>
      {active ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.halo,
            {
              width: size * 0.86,
              height: size * 0.86,
              borderRadius: size * 0.43,
              opacity: reduceMotion
                ? 0.65
                : pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0.95] }),
              transform: reduceMotion
                ? undefined
                : [
                    {
                      scale: pulse.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.94, 1.04],
                      }),
                    },
                  ],
            },
          ]}
        />
      ) : null}

      {/* Slow echo outline behind the heart. */}
      {!reduceMotion ? (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.center,
            {
              opacity: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [0.22, 0.04],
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
          <Ionicons name="heart-outline" size={size} color={colors.primary} />
        </Animated.View>
      ) : null}

      <Animated.View
        pointerEvents="none"
        style={[
          styles.burstRing,
          {
            width: size * 0.94,
            height: size * 0.94,
            borderRadius: size * 0.47,
            opacity: burst.interpolate({
              inputRange: [0, 1],
              outputRange: [0, reduceMotion ? 0.35 : 0.55],
            }),
            transform: reduceMotion
              ? undefined
              : [
                  {
                    scale: burst.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.78, 1.2],
                    }),
                  },
                ],
          },
        ]}
      />

      {/* Tiny hearts that pop out on the arrival burst. */}
      {!reduceMotion ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.spark,
              {
                left: size * 0.2,
                top: size * 0.2,
                opacity: spark.interpolate({
                  inputRange: [0, 0.12, 0.7, 1],
                  outputRange: [0, 1, 0.8, 0],
                }),
                transform: [
                  { translateX: spark.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.1] }) },
                  { translateY: spark.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.12] }) },
                  { scale: spark.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0.3, 1.1, 0.8] }) },
                  { rotate: '-16deg' },
                ],
              },
            ]}
          >
            <Ionicons name="heart" size={size * 0.11} color="#E46D92" />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.spark,
              {
                right: size * 0.18,
                top: size * 0.18,
                opacity: spark.interpolate({
                  inputRange: [0, 0.14, 0.72, 1],
                  outputRange: [0, 1, 0.78, 0],
                }),
                transform: [
                  { translateX: spark.interpolate({ inputRange: [0, 1], outputRange: [0, size * 0.11] }) },
                  { translateY: spark.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.11] }) },
                  { scale: spark.interpolate({ inputRange: [0, 0.28, 1], outputRange: [0.3, 1.05, 0.8] }) },
                  { rotate: '18deg' },
                ],
              },
            ]}
          >
            <Ionicons name="heart" size={size * 0.09} color={colors.primary} />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.spark,
              {
                left: size * 0.44,
                top: size * 0.06,
                opacity: spark.interpolate({
                  inputRange: [0, 0.1, 0.68, 1],
                  outputRange: [0, 1, 0.75, 0],
                }),
                transform: [
                  { translateY: spark.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.09] }) },
                  { scale: spark.interpolate({ inputRange: [0, 0.24, 1], outputRange: [0.3, 1, 0.75] }) },
                ],
              },
            ]}
          >
            <Ionicons name="heart" size={size * 0.075} color="#E8B04A" />
          </Animated.View>
        </>
      ) : null}

      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.center,
          !reduceMotion && {
            transform: [
              {
                scale: burst.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.14],
                }),
              },
            ],
          },
        ]}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.center,
            !reduceMotion && {
              transform: [
                {
                  scale: beat.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.06],
                  }),
                },
              ],
            },
          ]}
        >
          {/* Soft pink body under the fingerprint ridges. */}
          <Ionicons
            name="heart"
            size={size * 0.82}
            color="#FFD9E4"
            style={styles.fillHeart}
          />

          {RIDGES.map((ridge) => (
            <View
              key={ridge.scale}
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, styles.center]}
            >
              <Ionicons
                name="heart-outline"
                size={size * ridge.scale}
                color={ridge.color}
                style={{ opacity: ridge.opacity }}
              />
            </View>
          ))}

          <View style={[StyleSheet.absoluteFill, styles.center]}>
            <Ionicons
              name="heart"
              size={size * 0.15}
              color={colors.glowGold}
              style={styles.core}
            />
          </View>
        </Animated.View>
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
  halo: {
    position: 'absolute',
    backgroundColor: 'rgba(194, 37, 92, 0.12)',
  },
  burstRing: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  spark: {
    position: 'absolute',
  },
  fillHeart: {
    opacity: 0.92,
  },
  core: {
    opacity: 0.94,
  },
});
