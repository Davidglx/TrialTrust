import type { EvidenceKind } from '../../../types/evidence';
import { motion, useReducedMotion } from 'motion/react';

export function EvidenceIllustration({ kind }: { kind: EvidenceKind }) {
  const reduce = useReducedMotion();
  const draw = reduce ? { pathLength: 1 } : { pathLength: [0, 1, 1] };
  const transition = {
    duration: 4,
    times: [0, 0.28, 1],
    repeat: reduce ? 0 : Infinity,
    repeatDelay: 1.5,
  };
  return (
    <svg
      className={`finding-illustration illustration-${kind}`}
      viewBox="0 0 96 88"
      fill="none"
      aria-hidden="true"
    >
      {kind === 'age' && (
        <>
          <path d="M12 68H84" stroke="currentColor" strokeWidth="2" />
          {[24, 32, 50, 42, 30].map((height, index) => (
            <motion.rect
              key={index}
              x={17 + index * 13}
              y={68 - height}
              width="8"
              height={height}
              rx="2"
              fill={index === 2 ? '#ffda24' : '#b7c1cb'}
              initial={reduce ? false : { scaleY: 0.2 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: index * 0.1 }}
              style={{ transformOrigin: 'center bottom', transformBox: 'fill-box' }}
            />
          ))}
          <motion.path
            d="M15 31 33 21 48 15 66 27 82 34"
            stroke="#202226"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={draw}
            transition={transition}
          />
          <circle cx="48" cy="15" r="4" fill="#fff1a3" stroke="#202226" strokeWidth="2" />
        </>
      )}
      {kind === 'diagnosis' && (
        <>
          <rect
            x="27"
            y="14"
            width="48"
            height="61"
            rx="5"
            fill="#eef1f4"
            stroke="#202226"
            strokeWidth="2"
            transform="rotate(8 51 44)"
          />
          <rect
            x="17"
            y="11"
            width="48"
            height="61"
            rx="5"
            fill="#ffffff"
            stroke="#202226"
            strokeWidth="2"
          />
          <path
            d="M27 24H48M27 32H54M27 40H41"
            stroke="#a7a491"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="53" cy="59" r="16" fill="#fff1a3" stroke="#202226" strokeWidth="2" />
          <motion.path
            d="m45 59 5 5 11-12"
            stroke="#202226"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={draw}
            transition={{ ...transition, delay: 0.25 }}
          />
        </>
      )}
      {kind === 'laboratory' && (
        <>
          <path
            d="M33 12H63M38 13V34L21 65a7 7 0 0 0 6 10h42a7 7 0 0 0 6-10L58 34V13"
            fill="#ffffff"
            stroke="#202226"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M30 61H66" stroke="#c0bca8" strokeWidth="2" strokeDasharray="3 4" />
          <motion.g
            animate={reduce ? {} : { y: [0, -4, 0] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <circle cx="67" cy="42" r="16" fill="#fff1a3" stroke="#202226" strokeWidth="2" />
            <path
              d="M63 38c0-6 9-6 9 0 0 3-5 3-5 7M67 49v1"
              stroke="#202226"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </motion.g>
        </>
      )}
    </svg>
  );
}
