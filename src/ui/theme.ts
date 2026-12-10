import { Platform } from 'react-native';

/**
 * LoveAlarm visual language: a bright cyan-to-blush gradient over a soft,
 * near-white app canvas, with white line art and a single rose accent.
 */
export const colors = {
  background: '#FFF7F9',
  backgroundDeep: '#F4FBFC',
  surface: '#FFFFFF',
  surfaceRaised: '#F7EDF0',
  surfaceSoft: '#FDF3F6',
  border: 'rgba(18, 46, 55, 0.08)',
  borderStrong: 'rgba(255, 92, 138, 0.28)',
  rose: '#FF5C8A',
  roseBright: '#FF7C9F',
  roseDeep: '#D92E63',
  blush: '#FFE3EA',
  teal: '#00C8DB',
  tealDeep: '#0B8593',
  tealSoft: 'rgba(0, 200, 219, 0.12)',
  text: '#122F38',
  textMuted: '#526B73',
  textDim: '#879AA0',
  success: '#2F9D6C',
  warning: '#B98428',
  danger: '#D3455C',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const gradients = {
  screen: ['#FFF8FA', '#F4FCFD', '#FFF2F5'] as const,
  /** The full-bleed LoveAlarm home gradient, sampled from the reference. */
  hero: ['#00D2E3', '#43CAD7', '#8FCBD3', '#E8C8CF'] as const,
  rose: ['#FF7C9F', '#E33A70'] as const,
  roseSoft: ['rgba(255, 92, 138, 0.13)', 'rgba(255, 92, 138, 0.015)'] as const,
  teal: ['#00D2E3', '#0FA3B4'] as const,
  tealSoft: ['rgba(0, 200, 219, 0.16)', 'rgba(0, 200, 219, 0.02)'] as const,
  card: ['rgba(255, 255, 255, 0.94)', 'rgba(255, 255, 255, 0.7)'] as const,
  gold: ['#F7DCA1', '#D9A557'] as const,
} as const;

export const fonts = {
  display: 'DMSans_700Bold',
  displayItalic: 'DMSans_700Bold',
  displaySemi: 'DMSans_600SemiBold',
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodySemi: 'DMSans_600SemiBold',
  bodyBold: 'DMSans_700Bold',
} as const;

export const radius = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 32,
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

export const shadow = {
  rose: Platform.select({
    ios: {
      shadowColor: colors.roseDeep,
      shadowOpacity: 0.28,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 10 },
    },
    android: { elevation: 8 },
    default: {},
  }),
  card: Platform.select({
    ios: {
      shadowColor: '#7A2A3C',
      shadowOpacity: 0.1,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
    },
    android: { elevation: 3 },
    default: {},
  }),
  seal: Platform.select({
    ios: {
      shadowColor: '#7A2A3C',
      shadowOpacity: 0.22,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
    },
    android: { elevation: 6 },
    default: {},
  }),
} as const;
