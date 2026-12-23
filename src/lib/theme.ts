// The same palette as the website, so the app and the shop feel like one thing.
export const colors = {
  brand: '#23533A',
  brandHover: '#1A3F2C',
  brandSoft: '#46735B',
  sand: '#F2E4D0',
  sandDeep: '#EFE3D2',
  cream: '#FAF6F0',
  ink: '#18221D',
  muted: '#5C6660',
  line: '#E5DDD0',
  lineStrong: '#D6CCBE',
  white: '#FFFFFF',
  danger: '#9B1C1C',
  dangerBg: '#FEF2F2',
  dangerLine: '#FCA5A5',
} as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
} as const;

export const TAP = 48; // minimum height of anything you press
