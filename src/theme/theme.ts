/** Design tokens: calm navy + mint (healthy) / amber (watch) / coral (needs attention). */
export const colors = {
  bg: '#0B1426',
  surface: '#14213D',
  surfaceAlt: '#1B2B4B',
  border: '#2A3C63',
  text: '#F4F7FB',
  textDim: '#A9B6CE',
  mint: '#3DDBA4',
  amber: '#FFC857',
  coral: '#FF6B6B',
  accent: '#6C8CFF',
  onAccent: '#08111F',
};

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { md: 14, lg: 22, pill: 999 };

/** Minimum tap target for accessibility (Android 48dp). */
export const TAP = 48;

export const font = {
  h1: { fontSize: 28, fontWeight: '700' as const },
  h2: { fontSize: 20, fontWeight: '700' as const },
  body: { fontSize: 16, fontWeight: '400' as const },
  small: { fontSize: 13, fontWeight: '400' as const },
  big: { fontSize: 40, fontWeight: '800' as const },
};

export type Health = 'good' | 'watch' | 'low';
export const healthColor = (h: Health): string => (h === 'good' ? colors.mint : h === 'watch' ? colors.amber : colors.coral);
