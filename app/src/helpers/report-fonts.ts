import regular from '@fontsource/geist/files/geist-latin-400-normal.woff?url';
import semibold from '@fontsource/geist/files/geist-latin-600-normal.woff?url';
import math from '@fontsource/noto-sans-math/files/noto-sans-math-latin-400-normal.woff?url';
export const mathFonts = [
  { src: math, fontWeight: 400 as const },
  { src: math, fontWeight: 600 as const },
];
export const reportFonts = [
  { src: regular, fontWeight: 400 as const },
  { src: semibold, fontWeight: 600 as const },
];
