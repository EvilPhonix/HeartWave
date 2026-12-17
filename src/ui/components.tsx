import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import type { ComponentProps, PropsWithChildren, ReactNode } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  type ImageStyle,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { initialsFor } from '@/core/ids';
import {
  colors,
  fonts,
  glow,
  gradients,
  minTapTarget,
  radius,
  spacing,
  typography,
} from '@/ui/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

export function photoDataUri(
  photoBase64: string | null | undefined,
  photoMime: string | null | undefined
): string | null {
  if (!photoBase64) {
    return null;
  }
  return `data:${photoMime ?? 'image/jpeg'};base64,${photoBase64}`;
}

/**
 * Ambient background: a soft blush-paper wash with two oversized heart
 * watermarks tucked into the corners. Decorative only — no glow pools.
 */
export function Background({ children }: PropsWithChildren) {
  return (
    <View style={styles.backgroundRoot}>
      <LinearGradient
        colors={gradients.screen}
        locations={[0, 0.55, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={styles.watermarkLayer}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Ionicons
          name="heart-outline"
          size={252}
          color={colors.primary}
          style={styles.watermarkTop}
        />
        <Ionicons
          name="heart"
          size={168}
          color={colors.primary}
          style={styles.watermarkBottom}
        />
      </View>
      {children}
    </View>
  );
}

interface ScreenProps extends PropsWithChildren {
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  bottomPadding?: number;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  /** Show the small HeartWave wordmark above the page content. */
  brand?: boolean;
}

export function Screen({
  children,
  scroll = true,
  contentStyle,
  bottomPadding = 32,
  edges = ['top', 'bottom'],
  brand = true,
}: ScreenProps) {
  return (
    <Background>
      <SafeAreaView style={styles.safeArea} edges={edges}>
        {brand ? (
          <View style={styles.brandRow}>
            <View style={styles.brandLockup}>
              <Ionicons name="heart" size={12} color={colors.primary} />
              <Text style={styles.brandWordmark} accessibilityRole="header">
                HeartWave
              </Text>
            </View>
          </View>
        ) : null}
        {scroll ? (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.screenContent,
              { paddingBottom: bottomPadding },
              contentStyle,
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.screenContent, styles.flex, contentStyle]}>{children}</View>
        )}
      </SafeAreaView>
    </Background>
  );
}

/** A rounded surface panel that holds page content below the page header. */
export function Sheet({
  children,
  style,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.sheet, style]}>{children}</View>;
}

interface AvatarProps {
  name: string;
  photoBase64?: string | null;
  photoMime?: string | null;
  size?: number;
  masked?: boolean;
  ring?: boolean;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
}

export function Avatar({
  name,
  photoBase64,
  photoMime,
  size = 56,
  masked = false,
  ring = false,
  style,
  imageStyle,
}: AvatarProps) {
  const uri = masked ? null : photoDataUri(photoBase64, photoMime);
  const initial = masked ? null : initialsFor(name);

  return (
    <View
      style={[
        styles.avatarWrap,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: ring ? colors.primary : colors.border,
          borderWidth: ring ? 2 : 1,
        },
        style,
      ]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={[
            styles.avatarImage,
            { width: size - 4, height: size - 4, borderRadius: (size - 4) / 2 },
            imageStyle,
          ]}
        />
      ) : (
        <LinearGradient
          colors={masked ? [colors.surfaceRaised, colors.surfaceSoft] : gradients.coral}
          style={[
            styles.avatarFallback,
            { width: size - 4, height: size - 4, borderRadius: (size - 4) / 2 },
          ]}
        >
          {masked ? (
            <Ionicons
              name="lock-closed"
              size={size * 0.31}
              color={colors.textMuted}
              accessibilityLabel="Hidden until you match"
            />
          ) : (
            <Text style={[styles.avatarInitial, { fontSize: size * 0.3 }]}>{initial}</Text>
          )}
        </LinearGradient>
      )}
    </View>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'soft' | 'outline' | 'ghost' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  compact?: boolean;
}

export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled = false,
  style,
  labelStyle,
  compact = false,
}: ButtonProps) {
  const handlePress = () => {
    void Haptics.selectionAsync().catch(() => undefined);
    onPress();
  };

  if (variant === 'primary') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={handlePress}
        style={({ pressed }) => [
          styles.buttonOuter,
          styles.primaryButton,
          glow.coral,
          compact && styles.buttonCompact,
          disabled && styles.disabled,
          pressed && !disabled && styles.pressed,
          style,
        ]}
      >
        <LinearGradient
          colors={gradients.coral}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          pointerEvents="none"
          style={styles.primaryFill}
        />
        {icon ? (
          <Ionicons name={icon} size={compact ? 18 : 20} color={colors.onAccent} />
        ) : null}
        <Text
          style={[
            styles.buttonLabel,
            styles.primaryLabel,
            compact && styles.buttonLabelCompact,
            labelStyle,
          ]}
        >
          {label}
        </Text>
      </Pressable>
    );
  }

  const iconColor =
    variant === 'danger'
      ? colors.danger
      : variant === 'soft'
        ? colors.primaryBright
        : colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.buttonOuter,
        styles.secondaryButton,
        variant === 'soft' && styles.softButton,
        variant === 'outline' && styles.outlineButton,
        variant === 'ghost' && styles.ghostButton,
        variant === 'danger' && styles.dangerButton,
        compact && styles.buttonCompact,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={compact ? 18 : 20} color={iconColor} /> : null}
      <Text
        style={[
          styles.buttonLabel,
          styles.secondaryLabel,
          variant === 'soft' && styles.softLabel,
          variant === 'danger' && styles.dangerLabel,
          compact && styles.buttonLabelCompact,
          labelStyle,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  size = minTapTarget,
  tone = 'default',
}: {
  icon: IconName;
  onPress: () => void;
  label: string;
  size?: number;
  tone?: 'default' | 'rose' | 'danger';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={size < minTapTarget ? (minTapTarget - size) / 2 : undefined}
      onPress={() => {
        void Haptics.selectionAsync().catch(() => undefined);
        onPress();
      }}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: Math.max(size, minTapTarget),
          height: Math.max(size, minTapTarget),
          borderRadius: Math.max(size, minTapTarget) / 2,
          backgroundColor:
            tone === 'rose'
              ? colors.primary
              : tone === 'danger'
                ? colors.dangerSoft
                : colors.surfaceRaised,
          borderColor: tone === 'rose' ? colors.primaryBright : colors.border,
          ...(tone === 'rose' ? glow.coral : {}),
        },
        pressed && styles.pressed,
      ]}
    >
      <Ionicons
        name={icon}
        size={Math.max(size, minTapTarget) * 0.42}
        color={
          tone === 'danger'
            ? colors.danger
            : tone === 'rose'
              ? colors.onAccent
              : colors.textMuted
        }
      />
    </Pressable>
  );
}

export function StatusPill({
  label,
  tone = 'neutral',
  onPress,
  hint,
}: {
  label: string;
  tone?: 'neutral' | 'active' | 'warning' | 'danger';
  /** When set, the pill becomes a button (e.g. to open nearby hearts). */
  onPress?: () => void;
  hint?: string;
}) {
  const toneStyle =
    tone === 'active'
      ? styles.pillActive
      : tone === 'warning'
        ? styles.pillWarning
        : tone === 'danger'
          ? styles.pillDanger
          : styles.pillNeutral;
  const dotStyle =
    tone === 'active'
      ? styles.dotActive
      : tone === 'warning'
        ? styles.dotWarning
        : tone === 'danger'
          ? styles.dotDanger
          : styles.dotNeutral;
  const labelStyle =
    tone === 'active'
      ? styles.pillLabelActive
      : tone === 'warning'
        ? styles.pillLabelWarning
        : tone === 'danger'
          ? styles.pillLabelDanger
          : styles.pillLabelNeutral;

  // The label always spells the state out; the dot is decoration only.
  const content = (
    <>
      <View style={[styles.dot, dotStyle]} />
      <Text style={[styles.pillLabel, labelStyle]}>{label}</Text>
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Status: ${label}`}
        accessibilityHint={hint}
        onPress={onPress}
        style={({ pressed }) => [styles.pill, toneStyle, styles.pillPressable, pressed && styles.pressed]}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View style={[styles.pill, toneStyle]} accessibilityLabel={`Status: ${label}`}>
      {content}
    </View>
  );
}

export function SectionLabel({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <View style={styles.sectionTitleRow}>
        <Ionicons name="heart" size={11} color={colors.primary} />
        <Text style={styles.sectionLabel} accessibilityRole="header">
          {children}
        </Text>
      </View>
      {action}
    </View>
  );
}

export function Card({
  children,
  style,
  tone = 'default',
}: PropsWithChildren<{ style?: StyleProp<ViewStyle>; tone?: 'default' | 'rose' | 'dark' }>) {
  return (
    <View
      style={[
        styles.card,
        tone === 'rose' && styles.cardRose,
        tone === 'dark' && styles.cardDark,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SettingRow({
  icon,
  title,
  description,
  value,
  onChange,
  disabled = false,
}: {
  icon: IconName;
  title: string;
  description?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingIcon}>
        <Ionicons name={icon} size={20} color={colors.primaryBright} />
      </View>
      <View style={styles.settingText}>
        <Text style={styles.settingTitle}>{title}</Text>
        {description ? <Text style={styles.settingDescription}>{description}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        accessibilityLabel={title}
        accessibilityRole="switch"
        accessibilityState={{ checked: value, disabled }}
        trackColor={{ false: colors.surfaceRaised, true: colors.primary }}
        thumbColor={value ? colors.onAccent : colors.surface}
        ios_backgroundColor={colors.surfaceRaised}
      />
    </View>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon: IconName;
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={28} color={colors.primaryBright} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backgroundRoot: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  watermarkLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  watermarkTop: {
    position: 'absolute',
    top: -64,
    right: -82,
    opacity: 0.07,
    transform: [{ rotate: '14deg' }],
  },
  watermarkBottom: {
    position: 'absolute',
    bottom: 18,
    left: -58,
    opacity: 0.05,
    transform: [{ rotate: '-18deg' }],
  },
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
  brandRow: {
    width: '100%',
    maxWidth: 564,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 2,
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandWordmark: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 21,
    letterSpacing: -0.2,
  },
  screenContent: {
    width: '100%',
    maxWidth: 564,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingTop: 10,
    flexGrow: 1,
  },
  sheet: {
    flexGrow: 1,
    minHeight: 320,
    marginHorizontal: -22,
    marginTop: 20,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 22,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  avatarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
  },
  avatarImage: {
    resizeMode: 'cover',
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: colors.onAccent,
    fontFamily: fonts.bodyBold,
    letterSpacing: 0.5,
  },
  buttonOuter: {
    minHeight: 54,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 9,
    paddingHorizontal: 24,
  },
  primaryButton: {
    backgroundColor: colors.primary,
  },
  primaryFill: {
    borderRadius: radius.pill,
  },
  buttonCompact: {
    minHeight: minTapTarget,
    paddingHorizontal: 18,
  },
  buttonLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: typography.body.fontSize,
    letterSpacing: 0.1,
  },
  primaryLabel: {
    color: colors.onAccent,
  },
  buttonLabelCompact: {
    fontSize: 14,
  },
  secondaryButton: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  softButton: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.borderStrong,
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderColor: colors.borderStrong,
  },
  ghostButton: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  dangerButton: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerBorder,
  },
  secondaryLabel: {
    color: colors.text,
  },
  softLabel: {
    color: colors.primaryBright,
  },
  dangerLabel: {
    color: colors.danger,
  },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  pillNeutral: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successBorder,
  },
  pillWarning: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warningBorder,
  },
  pillDanger: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerBorder,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  dotNeutral: { backgroundColor: colors.textMuted },
  dotActive: { backgroundColor: colors.success },
  dotWarning: { backgroundColor: colors.warning },
  dotDanger: { backgroundColor: colors.danger },
  pillLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: typography.caption.fontSize,
    letterSpacing: 0.3,
  },
  pillLabelNeutral: { color: colors.textMuted },
  pillLabelActive: { color: colors.success },
  pillLabelWarning: { color: colors.warning },
  pillLabelDanger: { color: colors.danger },
  pillPressable: {
    minHeight: 44,
    paddingHorizontal: 14,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: spacing.xs,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 1,
  },
  sectionLabel: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.2,
  },
  card: {
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    overflow: 'hidden',
    ...glow.card,
  },
  cardRose: {
    backgroundColor: colors.primaryFaint,
    borderColor: colors.borderStrong,
  },
  cardDark: {
    backgroundColor: colors.surfaceSoft,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 13,
    minHeight: minTapTarget,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingText: { flex: 1, gap: 3 },
  settingTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: typography.body.fontSize,
    lineHeight: 21,
  },
  settingDescription: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 2,
  },
  emptyState: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  emptyTitle: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 22,
    textAlign: 'center',
  },
  emptyMessage: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: typography.caption.fontSize,
    lineHeight: 18,
    textAlign: 'center',
    maxWidth: 280,
  },
});
