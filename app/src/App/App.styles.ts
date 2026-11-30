import styled, { createGlobalStyle } from 'styled-components';
import geistRegular from '@fontsource/geist/files/geist-latin-400-normal.woff2';
import geistMedium from '@fontsource/geist/files/geist-latin-500-normal.woff2';
import geistSemibold from '@fontsource/geist/files/geist-latin-600-normal.woff2';
import geistMono from '@fontsource/geist-mono/files/geist-mono-latin-400-normal.woff2';
import interTight from '@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2';
export const GlobalStyles = createGlobalStyle`
@font-face { font-family: 'Geist'; font-style: normal; font-display: swap; font-weight: 400; src: url('${geistRegular}') format('woff2'); }
@font-face { font-family: 'Geist'; font-style: normal; font-display: swap; font-weight: 500; src: url('${geistMedium}') format('woff2'); }
@font-face { font-family: 'Geist'; font-style: normal; font-display: swap; font-weight: 600; src: url('${geistSemibold}') format('woff2'); }
@font-face { font-family: 'Geist Mono'; font-style: normal; font-display: swap; font-weight: 400; src: url('${geistMono}') format('woff2'); }
@font-face { font-family: 'Inter Tight Variable'; font-style: normal; font-display: swap; font-weight: 100 900; src: url('${interTight}') format('woff2'); }
:root {
  font-family: 'Geist', sans-serif;
  color: #202226;
  background: #fafaf9;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  --ink: #202226;
  --muted: #76787b;
  --paper: #fafaf9;
  --line: #d5d7da;
  --accent: #ffda24;
  --mono: 'Geist Mono', monospace;
  --display: 'Inter Tight Variable', sans-serif;
}
* {
  box-sizing: border-box;
}
html {
  scroll-behavior: smooth;
  scroll-padding-top: 40px;
}
body {
  margin: 0;
  min-width: 320px;
}
button,
input {
  font: inherit;
}
button,
a {
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
button {
  color: inherit;
  cursor: pointer;
}
button:disabled {
  cursor: wait;
}
a {
  color: inherit;
  text-decoration: none;
}
button,
a,
summary {
  outline-offset: 6px;
}
:focus-visible {
  outline: 2px solid var(--accent);
}
::selection {
  color: #202226;
  background: var(--accent);
}
p,
h1,
h2,
h3,
h4 {
  margin: 0;
}
svg {
  flex-shrink: 0;
}
.container {
  width: min(1280px, calc(100% - 112px));
  margin-inline: auto;
}
.skip-link {
  position: fixed;
  top: -100px;
  left: 16px;
  z-index: 100;
  background: var(--ink);
  color: white;
  padding: 12px 18px;
}
.skip-link:focus {
  top: 14px;
}
.section-index {
  font-family: 'Geist', sans-serif;
  font-size: 13px;
  letter-spacing: 0;
  color: #858b92;
}
.section-index > span:last-child {
  display: flex;
  gap: 15px;
  align-items: center;
}
.spin {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes route-flow {
  to {
    background-position: 16px 0;
  }
}
@media (max-width: 1150px) {
  .container {
    width: calc(100% - 80px);
  }
}
@media (max-width: 900px) {
  .container {
    width: calc(100% - 64px);
  }
}
@media (max-width: 600px) {
  html {
    scroll-padding-top: 24px;
  }
}
@media (max-width: 600px) {
  .container {
    width: calc(100% - 40px);
  }
}
@media (max-width: 600px) {
  .section-index {
    font-family: 'Geist', sans-serif;
    font-size: 13px;
    letter-spacing: 0;
    color: #858b92;
  }
}
@media (max-width: 600px) {
  .section-index > span:last-child {
    max-width: 135px;
    text-align: right;
    gap: 8px;
  }
}
@media (max-width: 600px) {
  .desktop-break {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }
}
@media (prefers-reduced-motion: reduce) {
  *,
*::before,
*::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}html {
  scroll-behavior: auto;
}
section[tabindex='-1']:focus,
#top[tabindex='-1']:focus {
  outline: none;
}
`;

export const AppLoading = styled.div`
  min-height: 100vh;
  display: grid;
  place-items: center;
  font-size: 14px;
  color: #6b7e8d;
  background: #f3f5f6;
`;
