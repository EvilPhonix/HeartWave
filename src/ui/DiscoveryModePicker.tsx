import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { DiscoveryMode } from '@/core/types';
import { colors, fonts, radius } from '@/ui/theme';

interface ModeOption {
  id: DiscoveryMode;
  label: string;
  badge: string;
  tagline: string;
  description: string;
  icon: ComponentProps<typeof Ionicons>['name'];
}

const MODES: ModeOption[] = [
  {
    id: 'crush',
    label: 'Crush mode',
    badge: 'Default',
    tagline: 'Names and photos withheld before a mutual like.',
    description:
      'One-sided likes are masked in the app. Bluetooth messages are not encrypted.',
    icon: 'heart',
  },
  {
    id: 'open',
    label: 'Open mode',
    badge: 'Discoverable',
    tagline: 'More people can find you.',
    description:
      'Nearby people see a small discovery card with your first name and photo. Your full profile unlocks only after you match.',
    icon: 'people',
  },
];

interface DiscoveryModePickerProps {
  value: DiscoveryMode;
  onChange: (mode: DiscoveryMode) => void;
}

/** Selectable Crush / Open discovery mode cards used in onboarding and Settings. */
export function DiscoveryModePicker({ value, onChange }: DiscoveryModePickerProps) {
  return (
    <View style={styles.wrap}>
      {MODES.map((mode) => {
        const selected = mode.id === value;
        return (
          <Pressable
            key={mode.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={`${mode.label}. ${mode.tagline} ${mode.description}`}
            onPress={() => {
              if (!selected) {
                void Haptics.selectionAsync().catch(() => undefined);
              }
              onChange(mode.id);
            }}
            style={({ pressed }) => [
              styles.card,
              selected && styles.cardSelected,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.icon, selected && styles.iconSelected]}>
              <Ionicons
                name={mode.icon}
                size={21}
                color={selected ? colors.primaryBright : colors.textMuted}
              />
            </View>

            <View style={styles.copy}>
              <View style={styles.titleRow}>
                <Text style={styles.label}>{mode.label}</Text>
                <View style={[styles.badge, selected && styles.badgeSelected]}>
                  <Text style={[styles.badgeLabel, selected && styles.badgeLabelSelected]}>
                    {mode.badge}
                  </Text>
                </View>
              </View>
              <Text style={styles.tagline}>{mode.tagline}</Text>
              <Text style={styles.description}>{mode.description}</Text>
            </View>

            <View style={[styles.radio, selected && styles.radioSelected]}>
              {selected ? <View style={styles.radioDot} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardSelected: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.primaryFaint,
  },
  pressed: {
    opacity: 0.85,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconSelected: {
    backgroundColor: colors.primarySoft,
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  label: {
    color: colors.text,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
  },
  badge: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeSelected: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.primarySoft,
  },
  badgeLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  badgeLabelSelected: {
    color: colors.primaryBright,
  },
  tagline: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    lineHeight: 18,
  },
  description: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  radioSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  radioDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.onAccent,
  },
});
