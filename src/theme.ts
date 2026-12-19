// Warm, friendly, trustworthy fintech-wellness design system inspired by Nemo's mint-teal identity.
export const COLORS = {
  // Surfaces
  bg: '#FAF6F0',
  surface: '#FFFCF8',
  card: '#FFFFFF',
  cardMuted: '#F5EFE7',
  border: '#E9E1D6',
  borderStrong: '#D8CFC2',

  // Primary Brand (Nemo Mint-Teal)
  teal: '#00C4B3',
  tealDark: '#00897B',
  tealDeep: '#00695F',
  tealSoft: '#DFF8F4',
  tealSoftBorder: '#B4ECE3',

  // Secondary Accents
  lavender: '#9B82FF',
  lavenderSoft: '#F1ECFF',
  coral: '#FF7A96',
  coralDark: '#E05270',
  coralSoft: '#FFF0F3',
  amber: '#FFC947',
  amberDark: '#C98A00',
  amberSoft: '#FFF7DF',
  sky: '#4DA6FF',
  skySoft: '#EBF4FF',
  emerald: '#18B778',
  emeraldSoft: '#E3F8EF',
  danger: '#E5484D',
  dangerSoft: '#FFEBEB',

  // Ink
  ink: '#1E2A30',
  inkSoft: '#4A5B63',
  inkMuted: '#788890',
  inkLight: '#A2B0B7',
  white: '#FFFFFF',
} as const;

export const RADIUS = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const FONTS = {
  regular: 'Nunito_400Regular',
  medium: 'Nunito_500Medium',
  semiBold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extraBold: 'Nunito_800ExtraBold',
} as const;

export const SHADOW = {
  card: {
    shadowColor: '#1E2A30',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 2,
  },
  soft: {
    shadowColor: '#1E2A30',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 1,
  },
  floating: {
    shadowColor: '#00695F',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 22,
    elevation: 8,
  },
} as const;
