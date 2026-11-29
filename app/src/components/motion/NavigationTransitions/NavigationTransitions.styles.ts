import { createGlobalStyle } from 'styled-components';

export const NavigationStyles = createGlobalStyle`

::view-transition-group(root) {
  animation-duration: 650ms;
}
::view-transition-old(root),
::view-transition-new(root) {
  mix-blend-mode: normal;
  backface-visibility: hidden;
}
::view-transition-old(root) {
  animation: record-leave 500ms cubic-bezier(0.4, 0, 0.2, 1) both;
}
::view-transition-new(root) {
  animation: record-enter 650ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes record-leave {
  to {
    opacity: 0.2;
    transform: translateY(-5vh) scale(0.96);
  }
}
@keyframes record-enter {
  from {
    clip-path: inset(100% 0 0);
    transform: translateY(7vh);
  }
  to {
    clip-path: inset(0 0 0);
    transform: translateY(0);
  }
}
html[data-page-direction='back']::view-transition-old(root) {
  animation-name: record-leave-back;
}
html[data-page-direction='back']::view-transition-new(root) {
  animation-name: record-enter-back;
}
@keyframes record-leave-back {
  to {
    opacity: 0.2;
    transform: translateY(5vh) scale(0.96);
  }
}
@keyframes record-enter-back {
  from {
    clip-path: inset(0 0 100%);
    transform: translateY(-7vh);
  }
  to {
    clip-path: inset(0 0 0);
    transform: translateY(0);
  }
}
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(root),
::view-transition-old(root),
::view-transition-new(root) {
    animation: none;
  }
}
`;
