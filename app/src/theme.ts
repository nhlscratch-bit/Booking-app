// Scratch Ink: luxury streetwear meets rebellious cartoon art.
// Black and chrome carry the luxury, lime is the ink drip: used for the one thing that matters on a screen.
export const C = {
  bg: '#050505',
  surface: '#0E0E0F',
  raised: '#161618',
  raised2: '#1F1F22',
  line: 'rgba(255,255,255,0.10)',
  lineStrong: 'rgba(255,255,255,0.22)',
  white: '#FFFFFF',
  text: '#F4F4F5',
  dim: '#A1A1AA',
  faint: '#6B6B73',
  lime: '#B6FF2E',
  limeDeep: '#8BD400',
  limeGlow: 'rgba(182,255,46,0.35)',
  black: '#000000',
  chromeHi: '#F7F7F8',
  chromeMid: '#9A9AA2',
  chromeLo: '#4A4A50',
  paper: '#FFFFFF', // the artwork's own white background: cards match it so nothing looks cut out
  danger: '#FF5A5F',
  ok: '#B6FF2E',
  warn: '#FFC53D',
};
export const CHROME = ['#FFFFFF', '#C9C9CE', '#7D7D85', '#E6E6EA', '#9C9CA4'] as const;

export const F = {
  brush: 'Dacherry', // the INK drip lettering: brand moments only
  display: 'Anton_400Regular', // condensed caps for titles and prices
  regular: 'Barlow_400Regular',
  medium: 'Barlow_500Medium',
  semibold: 'Barlow_600SemiBold',
  bold: 'Barlow_700Bold',
};
export const S = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, xxxl: 48 };
export const R = { s: 10, m: 14, l: 20, xl: 28, pill: 999 };

export const T = {
  hero: { fontFamily: F.display, fontSize: 44, lineHeight: 50, color: C.white, textTransform: 'uppercase' as const, letterSpacing: 0.5 },
  title: { fontFamily: F.display, fontSize: 30, lineHeight: 36, color: C.white, textTransform: 'uppercase' as const, letterSpacing: 0.4 },
  heading: { fontFamily: F.bold, fontSize: 19, lineHeight: 24, color: C.white },
  body: { fontFamily: F.regular, fontSize: 16, lineHeight: 23, color: C.text },
  strong: { fontFamily: F.semibold, fontSize: 16, lineHeight: 22, color: C.white },
  sub: { fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: C.dim },
  caption: { fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: C.dim },
  label: { fontFamily: F.semibold, fontSize: 13, lineHeight: 16, color: C.dim, letterSpacing: 0.3 },
  brush: { fontFamily: F.brush, color: C.lime },
};
