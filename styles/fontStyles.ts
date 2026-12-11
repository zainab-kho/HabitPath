// @/styles/fontStyles.ts
// the app's text styles, used on almost every page. the fonts are loaded in app/_layout.tsx:
// apercu_med and apercu_reg are apercu medium and regular, label is inter medium.
import { OPACITY } from '@/colors';
import { StyleSheet } from 'react-native';

export const fontStyles = StyleSheet.create({
  // one big number that a card is about, like the time left on a countdown
  display: {
    color: '#000',
    fontSize: 40,
    lineHeight: 44,
    fontFamily: 'apercu_med',
  },
  // page titles
  h1: {
    color: '#000',
    fontSize: 22,
    fontFamily: 'apercu_med'
  },
  // headings inside a page, like modal titles
  h2: {
    color: '#000',
    fontSize: 19,
    fontFamily: 'apercu_med'
  },
  // smaller headings, like a card's title
  h3: {
    color: '#000',
    fontSize: 17,
    fontFamily: 'apercu_med',
  },
  // the normal text size
  body: {
    color: '#000',
    fontSize: 15,
    fontFamily: 'apercu_med',
  },
  // body in bold, for the few spots that need weight, like dates on journal entries
  bold: {
    color: '#000',
    fontSize: 15,
    fontFamily: 'apercu_bold',
  },
  // a bit smaller than body, for tighter spots like chips and toggles
  bodySmall: {
    color: '#000',
    fontSize: 14,
    fontFamily: 'apercu_med',
  },
  // same size as body, but in the regular (lighter) weight, for descriptions and notes
  bodyLight: {
    color: '#000',
    fontSize: 15,
    fontFamily: 'apercu_reg',
  },
  // the light weight at bodySmall's size, like the search boxes
  bodyLightSmall: {
    color: '#000',
    fontSize: 14,
    fontFamily: 'apercu_reg',
  },
  // the smallest light text, for hints and notes under things, like the password checklist
  caption: {
    color: '#000',
    fontSize: 13,
    fontFamily: 'apercu_reg',
  },
  // the small faded text above fields, like "DATE" or "CARD COLOR"
  label: {
    fontSize: 12,
    fontFamily: 'label',
    color: '#000',
    opacity: OPACITY.Secondary,
  },
});
