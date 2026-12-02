import type { TextStyle } from 'react-native';

/**
 * Brand typeface: Arial. It is a system font on iOS and resolves on Android, so nothing is
 * bundled or loaded at startup.
 */
export const fontFamily = 'Arial' as const;

/**
 * Arial ships only regular and bold, so the type scale uses these two weights.
 */
export const fontWeight = {
  regular: '400',
  bold: '700',
} as const;

type TypeStyle = Required<
  Pick<TextStyle, 'fontFamily' | 'fontWeight' | 'fontSize' | 'lineHeight'>
> &
  Pick<TextStyle, 'letterSpacing' | 'fontVariant'>;

/**
 * The only text styles used in the apps. Components pick a variant; they never set
 * font sizes directly. Sizes follow a ~1.2 scale anchored on a 15 pt body.
 */
export const typography = {
  /** Wordmark-sized text for brand moments (splash, auth headers). */
  brand: {
    fontFamily,
    fontWeight: fontWeight.bold,
    fontSize: 44,
    lineHeight: 52,
    letterSpacing: -1.2,
  },
  display: {
    fontFamily,
    fontWeight: fontWeight.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.6,
  },
  h1: { fontFamily, fontWeight: fontWeight.bold, fontSize: 26, lineHeight: 32, letterSpacing: -0.4 },
  h2: { fontFamily, fontWeight: fontWeight.bold, fontSize: 21, lineHeight: 28, letterSpacing: -0.2 },
  h3: { fontFamily, fontWeight: fontWeight.bold, fontSize: 17, lineHeight: 24 },
  bodyLarge: { fontFamily, fontWeight: fontWeight.regular, fontSize: 16, lineHeight: 24 },
  body: { fontFamily, fontWeight: fontWeight.regular, fontSize: 15, lineHeight: 22 },
  bodySmall: { fontFamily, fontWeight: fontWeight.regular, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily, fontWeight: fontWeight.regular, fontSize: 12, lineHeight: 16 },
  label: {
    fontFamily,
    fontWeight: fontWeight.bold,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.1,
  },
  button: {
    fontFamily,
    fontWeight: fontWeight.bold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  price: {
    fontFamily,
    fontWeight: fontWeight.bold,
    fontSize: 15,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
  metadata: { fontFamily, fontWeight: fontWeight.regular, fontSize: 12, lineHeight: 16 },
} as const satisfies Record<string, TypeStyle>;

export type TypographyVariant = keyof typeof typography;

/**
 * Upper bound for Dynamic Type / font scaling. Large enough for accessibility (≈200%),
 * bounded so layouts do not break entirely.
 */
export const maxFontSizeMultiplier = 2;
