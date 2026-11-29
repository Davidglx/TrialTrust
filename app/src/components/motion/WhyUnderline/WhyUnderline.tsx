import { motion, useReducedMotion } from 'motion/react';

const strokes = ['M3 23C77 9 203 4 304 13', 'M9 30C87 19 181 15 268 20'];

export function WhyUnderline() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 310 34" preserveAspectRatio="none" aria-hidden="true">
      {strokes.map((stroke, index) => (
        <motion.path
          key={stroke}
          d={stroke}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0, opacity: 0 }}
          animate={
            reduce
              ? { pathLength: 1, opacity: 1 }
              : {
                  pathLength: [0, 0, 1, 1, 0, 0],
                  opacity: [0, 1, 1, 1, 0, 0],
                }
          }
          transition={
            reduce
              ? { duration: 0 }
              : {
                  duration: 6.4,
                  delay: 1.1,
                  repeat: Infinity,
                  times: [0, index === 0 ? 0.01 : 0.07, index === 0 ? 0.17 : 0.23, 0.76, 0.9, 1],
                  ease: 'easeInOut',
                }
          }
        />
      ))}
    </svg>
  );
}
