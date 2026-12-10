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
import { colors, fonts, gradients, radius, shadow } from '@/ui/theme';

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

export function Background({ children }: PropsWithChildren) {
  return (
    <View style={styles.backgroundRoot}>
      <LinearGradient
        colors={gradients.hero}
        locations={[0, 0.42, 0.72, 1]}
        start={{ x: 0.12, y: 0 }}
        end={{ x: 0.88, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.glowTop} />
      <View pointerEvents="none" style={styles.glowBottom} />
      {children}
    </View>
  );
}

interface ScreenProps extends PropsWithChildren {
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  bottomPadding?: number;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  /** Show the small LoveAlarm wordmark above the page content. */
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
            <Text style={styles.brandWordmark}>LoveAlarm</Text>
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

/**
 * The off-white sheet that holds page content below the gradient hero header.
 * Negative horizontal margins let it bleed to the screen edges inside Screen.
 */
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
          borderColor: ring ? colors.rose : colors.border,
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
          colors={masked ? ['#F7E3E8', '#EAD3DA'] : ['#FF8BA8', '#D92E63']}
          style={[
            styles.avatarFallback,
            { width: size - 4, height: size - 4, borderRadius: (size - 4) / 2 },
          ]}
        >
          {masked ? (
            <Ionicons name="lock-closed" size={size * 0.31} color={colors.roseDeep} />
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
        disabled={disabled}
        onPress={handlePress}
        style={({ pressed }) => [
          styles.buttonOuter,
          shadow.rose,
          compact && styles.buttonCompact,
          disabled && styles.disabled,
          pressed && !disabled && styles.pressed,
          style,
        ]}
      >
        <LinearGradient
          colors={gradients.rose}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.buttonGradient, compact && styles.buttonGradientCompact]}
        >
          {icon ? <Ionicons name={icon} size={compact ? 16 : 18} color={colors.white} /> : null}
          <Text style={[styles.buttonLabel, compact && styles.buttonLabelCompact, labelStyle]}>
            {label}
          </Text>
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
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
      {icon ? (
        <Ionicons
          name={icon}
          size={compact ? 16 : 18}
          color={variant === 'danger' ? colors.danger : colors.text}
        />
      ) : null}
      <Text
        style={[
          styles.buttonLabel,
          styles.secondaryLabel,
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
  size = 42,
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
      onPress={() => {
        void Haptics.selectionAsync().catch(() => undefined);
        onPress();
      }}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor:
            tone === 'rose'
              ? 'rgba(255, 92, 138, 0.1)'
              : tone === 'danger'
                ? 'rgba(211, 69, 92, 0.08)'
                : colors.surface,
          borderColor: tone === 'rose' ? colors.borderStrong : colors.border,
        },
        pressed && styles.pressed,
      ]}
    >
      <Ionicons
        name={icon}
        size={size * 0.46}
        color={
          tone === 'danger' ? colors.danger : tone === 'rose' ? colors.rose : colors.textMuted
        }
      />
    </Pressable>
  );
}

export function StatusPill({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'active' | 'warning' | 'danger';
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

  return (
    <View style={[styles.pill, toneStyle]}>
      <View style={[styles.dot, dotStyle]} />
      <Text style={[styles.pillLabel, labelStyle]}>{label}</Text>
    </View>
  );
}

export function SectionLabel({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionLabel}>{children}</Text>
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
        <Ionicons name={icon} size={19} color={colors.rose} />
      </View>
      <View style={styles.settingText}>
        <Text style={styles.settingTitle}>{title}</Text>
        {description ? <Text style={styles.settingDescription}>{description}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: '#DDE5E7', true: 'rgba(255, 92, 138, 0.5)' }}
        thumbColor={value ? colors.rose : '#FFFFFF'}
        ios_backgroundColor="#DDE5E7"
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
        <Ionicons name={icon} size={28} color={colors.rose} />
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
    backgroundColor: gradients.hero[0],
  },
  glowTop: {
    position: 'absolute',
    width: 420,
    height: 420,
    borderRadius: 210,
    top: -230,
    right: -170,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  glowBottom: {
    position: 'absolute',
    width: 380,
    height: 380,
    borderRadius: 190,
    bottom: -210,
    left: -170,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
  brandRow: {
    width: '100%',
    maxWidth: 564,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingTop: 5,
    paddingBottom: 1,
  },
  brandWordmark: {
    color: colors.white,
    fontFamily: fonts.display,
    fontSize: 17,
    letterSpacing: 0.25,
    textShadowColor: 'rgba(8, 62, 72, 0.22)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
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
    paddingTop: 24,
    paddingBottom: 22,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: 'rgba(255, 255, 255, 0.6)',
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
    color: colors.white,
    fontFamily: fonts.bodyBold,
    letterSpacing: 0.5,
  },
  buttonOuter: {
    minHeight: 54,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    overflow: 'hidden',
  },
  buttonCompact: {
    minHeight: 42,
    paddingHorizontal: 16,
  },
  buttonGradient: {
    minHeight: 54,
    width: '100%',
    paddingHorizontal: 24,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  buttonGradientCompact: {
    minHeight: 42,
    paddingHorizontal: 16,
  },
  buttonLabel: {
    color: colors.white,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    letterSpacing: 0.15,
  },
  buttonLabelCompact: {
    fontSize: 14,
  },
  secondaryButton: {
    paddingHorizontal: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  softButton: {
    backgroundColor: 'rgba(255, 92, 138, 0.09)',
    borderColor: 'rgba(255, 92, 138, 0.2)',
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
    backgroundColor: 'rgba(211, 69, 92, 0.07)',
    borderColor: 'rgba(211, 69, 92, 0.2)',
  },
  secondaryLabel: {
    color: colors.text,
  },
  dangerLabel: {
    color: colors.danger,
  },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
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
    backgroundColor: 'rgba(18, 46, 55, 0.045)',
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: 'rgba(47, 157, 108, 0.09)',
    borderColor: 'rgba(47, 157, 108, 0.2)',
  },
  pillWarning: {
    backgroundColor: 'rgba(185, 132, 40, 0.09)',
    borderColor: 'rgba(185, 132, 40, 0.2)',
  },
  pillDanger: {
    backgroundColor: 'rgba(211, 69, 92, 0.08)',
    borderColor: 'rgba(211, 69, 92, 0.2)',
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  dotNeutral: { backgroundColor: colors.textDim },
  dotActive: { backgroundColor: colors.success },
  dotWarning: { backgroundColor: colors.warning },
  dotDanger: { backgroundColor: colors.danger },
  pillLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 0.35,
    textTransform: 'uppercase',
  },
  pillLabelNeutral: { color: colors.textMuted },
  pillLabelActive: { color: colors.success },
  pillLabelWarning: { color: colors.warning },
  pillLabelDanger: { color: colors.danger },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionLabel: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    lineHeight: 23,
    letterSpacing: -0.25,
  },
  card: {
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    overflow: 'hidden',
    ...shadow.card,
  },
  cardRose: {
    backgroundColor: 'rgba(255, 92, 138, 0.055)',
    borderColor: 'rgba(255, 92, 138, 0.18)',
  },
  cardDark: {
    backgroundColor: 'rgba(18, 46, 55, 0.04)',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 13,
  },
  settingIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 92, 138, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingText: { flex: 1, gap: 3 },
  settingTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 15,
  },
  settingDescription: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 12.5,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  emptyState: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 92, 138, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  emptyTitle: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 21,
    textAlign: 'center',
  },
  emptyMessage: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 21,
    textAlign: 'center',
    maxWidth: 280,
  },
});
