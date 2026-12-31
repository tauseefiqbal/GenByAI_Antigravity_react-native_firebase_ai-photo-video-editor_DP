export const COLORS = {
  background: '#0B0D14',
  surface: '#131724',
  surfaceElevated: '#1C2234',
  surfaceHover: '#242B42',
  border: '#262E45',
  borderSubtle: '#1B2133',

  primary: '#7C5CFF',
  primaryLight: '#9D84FF',
  primaryDark: '#5B3CE0',
  accent: '#00D4FF',
  accentWarm: '#FF7A59',

  textPrimary: '#F8FAFC',
  textSecondary: '#A3B1CC',
  textMuted: '#687694',

  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',

  overlayDark: 'rgba(6, 8, 14, 0.78)',
  glassSurface: 'rgba(24, 30, 48, 0.85)',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const TYPOGRAPHY = {
  hero: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5 },
  h1: { fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.4 },
  h2: { fontSize: 19, fontWeight: '600' as const, letterSpacing: -0.2 },
  h3: { fontSize: 16, fontWeight: '600' as const },
  body: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  bodyMedium: { fontSize: 14, fontWeight: '500' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '500' as const },
  micro: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.3 },
} as const;
