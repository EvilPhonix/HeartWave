import { Platform, type TextStyle } from 'react-native';

/**
 * HeartWave design system — the single source of truth for colour, type,
 * shape, motion, and elevation. Every screen and component reads from here;
 * screens should not hard-code hex values.
 *
 * Palette (rose petal, cream paper, plum ink):
 *   background  #FFF6F2   surface  #FFFFFF   primary rose   #C2255C
 *   amber       #8A5E12   text     #3B1F2B   muted text     #6B5260
 *
 * Contrast (WCAG 2.1, checked against #FFF6F2, #FFF9F7, #FFFFFF and #FBE9E4):
 *   text         #3B1F2B  ~ 12.2:1 – 14.8:1
 *   textMuted    #6B5260  ~ 5.8:1 – 7.0:1   (passes 4.5:1 for body text)
 *   primary      #C2255C  ~ 4.7:1 – 5.7:1   (passes for text and icons)
 *   primaryBright#9C1B49  ~ 6.5:1 – 7.9:1
 *   amber        #8A5E12  ~ 4.7:1 – 5.7:1
 *   onAccent     #FFF9F7  ~ 5.4:1 on #C2255C and 7.5:1 on #9C1B49
 *   success #2E6B4F / warning #7A5200 / danger #A83232 all > 5.4:1 on cream.
 */
export const colors = {
  background: '#FFF6F2',
  backgroundDeep: '#FBE4E0',
  surface: '#FFFFFF',
  surfaceRaised: '#FBE9E4',
  surfaceSoft: '#FFF9F7',
  border: 'rgba(120, 45, 70, 0.12)',
  borderStrong: 'rgba(194, 37, 92, 0.38)',

  primary: '#C2255C',
  primaryBright: '#9C1B49',
  primarySoft: 'rgba(194, 37, 92, 0.10)',
  primaryFaint: 'rgba(194, 37, 92, 0.05)',
  primaryTrack: 'rgba(194, 37, 92, 0.42)',
  glowGold: '#8A5E12',
  glowGoldSoft: 'rgba(138, 94, 18, 0.14)',
  glowGoldFaint: 'rgba(138, 94, 18, 0.05)',

  text: '#3B1F2B',
  textMuted: '#6B5260',
  /** Warm white for text and icons placed on a rose fill (5.4:1 on #C2255C). */
  onAccent: '#FFF9F7',

  success: '#2E6B4F',
  successSoft: 'rgba(46, 107, 79, 0.12)',
  successBorder: 'rgba(46, 107, 79, 0.3)',
  warning: '#7A5200',
  warningSoft: 'rgba(122, 82, 0, 0.12)',
  warningFaint: 'rgba(122, 82, 0, 0.05)',
  warningBorder: 'rgba(122, 82, 0, 0.3)',
  danger: '#A83232',
  dangerSoft: 'rgba(168, 50, 50, 0.10)',
  dangerBorder: 'rgba(168, 50, 50, 0.3)',

  /** Warm dim layer behind modals and sheets. */
  overlay: 'rgba(59, 31, 43, 0.36)',
  white: '#FFFFFF',
  black: '#000000',
} as const;

/** Soft blush-to-cream gradients; no neon and no dark surfaces. */
export const gradients = {
  screen: ['#FFF9F5', '#FFEEE9', '#FADDE2'] as const,
  hero: ['#FFFFFF', '#FFF1F2'] as const,
  coral: ['#C2255C', '#9C1B49'] as const,
  coralSoft: ['rgba(194, 37, 92, 0.14)', 'rgba(194, 37, 92, 0.03)'] as const,
  gold: ['#F0D7A4', '#D8B06A'] as const,
  goldSoft: ['rgba(216, 176, 106, 0.20)', 'rgba(216, 176, 106, 0.02)'] as const,
  card: ['#FFFFFF', '#FFF1F0'] as const,
  blush: ['#FFEFF1', '#FFDCE4'] as const,
  radar: ['#FFFFFF', '#FFF4F4', '#FADCE3'] as const,
} as const;

export const fonts = {
  display: 'PlayfairDisplay_700Bold',
  displayItalic: 'PlayfairDisplay_700Bold_Italic',
  displaySemi: 'PlayfairDisplay_600SemiBold',
  body: 'Manrope_400Regular',
  bodyMedium: 'Manrope_500Medium',
  bodySemi: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_700Bold',
} as const;

/** Scale: titles 28–34, body 16, captions 12. */
export const typography = {
  title: {
    fontFamily: fonts.display,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: fonts.bodySemi,
    fontSize: 18,
    lineHeight: 24,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
  },
  bodyStrong: {
    fontFamily: fonts.bodySemi,
    fontSize: 16,
    lineHeight: 22,
  },
  caption: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  captionStrong: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    lineHeight: 16,
  },
  kicker: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
} as const satisfies Record<string, TextStyle>;

export const radius = {
  sm: 12,
  md: 16,
  /** Cards use a 24 px radius so everything feels soft and held. */
  card: 24,
  lg: 22,
  xl: 30,
  sheet: 32,
  pill: 999,
} as const;

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 44,
} as const;

/** Minimum touch target (Android 48 dp / iOS 44 pt). Use for every control. */
export const minTapTarget = 48;

/**
 * Motion tokens. Ambient motion is slow (a full pulse is 4 s); every animated
 * component must fall back to a simple opacity fade when reduce-motion is on
 * (see `useReducedMotion`).
 */
export const motion = {
  pulse: 4000,
  ripple: 2600,
  heartbeat: 600,
  fade: 700,
  press: 120,
} as const;

/**
 * Soft warm rose-tinted shadows instead of hard dark ones. Android gets a
 * gentle elevation, and web gets a matching box-shadow so the app previews
 * the same depth everywhere.
 */
type Shadow = {
  shadowColor?: string;
  shadowOpacity?: number;
  shadowRadius?: number;
  shadowOffset?: { width: number; height: number };
  elevation?: number;
  boxShadow?: string;
};

const softShadow = (
  color: string,
  opacity: number,
  blur: number,
  elevation: number,
  webShadow: string
): Shadow =>
  Platform.select({
    ios: {
      shadowColor: color,
      shadowOpacity: opacity,
      shadowRadius: blur,
      shadowOffset: { width: 0, height: 0 },
    },
    android: { elevation },
    web: { boxShadow: webShadow },
    default: {},
  }) ?? {};

export const glow = {
  coral: softShadow(
    colors.primary,
    0.3,
    16,
    4,
    '0 8px 22px rgba(194, 37, 92, 0.28)'
  ),
  gold: softShadow('#8A5E12', 0.18, 16, 3, '0 6px 18px rgba(138, 94, 18, 0.16)'),
  card: softShadow('#8A4A5E', 0.12, 18, 2, '0 8px 24px rgba(138, 74, 94, 0.12)'),
  sheet: softShadow('#8A4A5E', 0.16, 28, 6, '0 16px 40px rgba(138, 74, 94, 0.16)'),
} as const;
