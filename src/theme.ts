// Source of truth: guftgu-design/DESIGN.md. Exact values come from the HTML in guftgu-design/screens.
// Amber is the voice. Cream is only the investor card and the interruption sheet. Neither is decoration.
import { TextStyle } from 'react-native';

export const colors = {
  // The table in DESIGN.md
  bg: '#131211', // screen background
  card: '#1e1c1a', // cards and the control panel
  raised: '#2a2724', // secondary buttons, tab bar, icon tiles
  line: '#322f2b', // dividers
  track: '#35312d', // empty part of bars and rings
  text: '#f7f4ef', // main text, primary button fill
  muted: '#a8a29a', // secondary text
  amber: '#f3a860', // today's card, voice, weak points
  ink: '#1b120a', // text on amber, cream and light buttons
  cream: '#f7f1e8', // investor card and interruption sheet only

  // Shades the HTML uses that the table does not list
  amberInk: '#573310', // "Today's question" label on the amber card
  dim: '#4a443d', // waveform bars before the mic is live, and the dots after the cut
  faded: '#8d877f', // transcript text you have already said
  quote: '#b9b2a9', // the earlier part of the quote on the "moment" screen
  tabActive: '#3a3632', // the selected pill in the tab bar
  creamMuted: '#6d6258', // small text on cream
  creamBody: '#4f453b', // body text on cream
  creamInset: '#ebe1d3', // the recording strip inside the sheet
  scrim: 'rgba(10,9,8,.62)', // darkens the screen behind the sheet

  // Legacy names, only so the screens that are not rebuilt yet still compile.
  // Delete these when Home, Talk, Review and Setup are rebuilt.
  surface: '#1e1c1a',
  soft: '#cfcbc4',
  spoken: '#8d877f',
};

// The iPhone system font. Weight is set per style, so there is no font to load.
// Legacy: the old screens set fontFamily from this. Delete with the legacy colours.
export const fonts = { regular: 'System', medium: 'System', semibold: 'System' };

// Letter spacing in the HTML is in em. React Native wants points.
const em = (size: number, value: number) => Math.round(size * value * 100) / 100;

export const type = {
  // 34 to 42, bold. Used on the opening screens. Bigger text is tighter.
  opening: (size: 34 | 42 = 34): TextStyle => ({
    fontSize: size,
    fontWeight: '700',
    lineHeight: em(size, size >= 40 ? 1.05 : 1.08),
    letterSpacing: em(size, size >= 40 ? -0.04 : -0.035),
  }),
  screenTitle: { fontSize: 28, fontWeight: '700', lineHeight: 34, letterSpacing: -0.8 } as TextStyle,
  transcript: { fontSize: 25, fontWeight: '600', lineHeight: 33, letterSpacing: -0.5 } as TextStyle,
  section: { fontSize: 20, fontWeight: '600', lineHeight: 24, letterSpacing: -0.4 } as TextStyle,
  body: { fontSize: 17, fontWeight: '400', lineHeight: 24 } as TextStyle,
  bodyStrong: { fontSize: 17, fontWeight: '600', lineHeight: 24 } as TextStyle,
  button: { fontSize: 17, fontWeight: '600' } as TextStyle,
  small: { fontSize: 14, fontWeight: '400', lineHeight: 19 } as TextStyle,
  // Timers and scores. Digits keep the same width so nothing jiggles as they change.
  tabular: { fontVariant: ['tabular-nums'] } as TextStyle,
};

export const space = {
  margin: 20, // app screens
  openingMargin: 24, // opening screens
};

export const radius = {
  card: 28, // 22 to 28
  cardSmall: 22,
  panel: 32, // the control panel
  sheet: 40,
  pill: 29, // half of a 58 high button
};

export const size = {
  button: 58, // 56 to 58
  buttonSmall: 56,
  round: 44, // round icon buttons, also the minimum touch target
};

// Ease used by the pop-in on the opening screens: cubic-bezier(.2,.9,.25,1) in the HTML.
export const popEasing = [0.2, 0.9, 0.25, 1] as const;

export const motion = {
  fade: 260, // between opening screens, with a 16 point upward move
  rise: 16,
  pop: 320, // the investor card
  popRise: 26,
  sheet: 340, // the interruption sheet
  barPulse: 1100, // one breath of an idle waveform bar
};
