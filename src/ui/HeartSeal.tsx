import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/ui/theme';

const TICKS = Array.from({ length: 16 }, (_, index) => index * (360 / 16));

/** A small line-art seal with a coral heart at its center. */
export function HeartSeal({ size = 74 }: { size?: number }) {
  return (
    <View
      style={[
        styles.stage,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}
    >
      <View
        style={[
          styles.outerRing,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
          },
        ]}
      />
      <View
        style={[
          styles.innerRing,
          {
            width: size * 0.74,
            height: size * 0.74,
            borderRadius: size / 2,
          },
        ]}
      />
      {TICKS.map((angle) => (
        <View
          key={angle}
          style={[
            styles.tick,
            {
              transform: [{ rotate: `${angle}deg` }, { translateY: -size * 0.37 }],
            },
          ]}
        />
      ))}
      <View
        style={[
          styles.heartPlate,
          {
            width: size * 0.48,
            height: size * 0.48,
            borderRadius: size * 0.24,
          },
        ]}
      >
        <Ionicons name="heart" size={size * 0.27} color={colors.onAccent} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
  },
  outerRing: {
    position: 'absolute',
    borderWidth: 1.4,
    borderColor: colors.borderStrong,
  },
  innerRing: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: colors.border,
  },
  tick: {
    position: 'absolute',
    width: 1.4,
    height: 6,
    borderRadius: 1,
    backgroundColor: colors.textMuted,
    top: '50%',
    left: '50%',
    marginTop: -3,
    marginLeft: -0.7,
  },
  heartPlate: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.primaryBright,
  },
});
