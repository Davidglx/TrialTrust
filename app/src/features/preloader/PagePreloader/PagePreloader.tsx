import { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'motion/react';
import type {
  FlaskMixerProps,
  FlaskPourProps,
  FlaskSceneHandle,
  RealisticFlaskProps,
  PagePreloaderProps,
} from '../../../types/preloader';
import { TrustMark } from '../../../components/Brand/Brand';
import { MixerRoot, SceneRoot, PreloaderRoot, QuickPreloaderRoot } from './PagePreloader.styles';
export function QuickPreloader() {
  return (
    <QuickPreloaderRoot role="status" aria-label="Opening TrialTrust">
      <div className="quick-loader-content">
        <div className="quick-loader-mark">
          <TrustMark />
        </div>
        <span className="quick-loader-name">TrialTrust</span>
        <span className="quick-loader-caption">Opening your workspace…</span>
      </div>
    </QuickPreloaderRoot>
  );
}
const beaker = 'M-24-30H24V22Q24 30 16 30H-16Q-24 30-24 22Z';
function FlaskPour({ reduced }: FlaskPourProps) {
  const id = useId();
  return (
    <g>
      <defs>
        <clipPath id={`${id}-beaker`}>
          <path d={beaker} />
        </clipPath>
      </defs>
      <g transform="translate(164 -35)">
        <motion.g
          initial={false}
          animate={reduced ? { rotate: -35 } : { rotate: [-34, -38, -34] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '0px 0px' }}
        >
          <path d={beaker} fill="#cedde9" fillOpacity=".04" />
          <g clipPath={`url(#${id}-beaker)`}>
            <motion.path
              d="M-40-46L40 8V40H-40Z"
              fill="#ffe67b"
              fillOpacity=".85"
              initial={false}
              animate={reduced ? { y: 0 } : { y: [-1, 2, -1] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
            />
            <path
              d="M-18-24V20"
              stroke="#fff"
              strokeOpacity=".22"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
          <path
            d={beaker}
            stroke="#bac5cb"
            strokeOpacity=".65"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M-28-30H28M11 3H22M11 13H22"
            stroke="#cbd4da"
            strokeOpacity=".45"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </motion.g>
      </g>
      <path
        d="M127-45C114-27 121 3 120 45"
        stroke="#ffe881"
        strokeOpacity=".25"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <motion.path
        d="M127-45C114-27 121 3 120 45"
        stroke="#ffe05a"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeDasharray="13 4"
        initial={false}
        animate={reduced ? { strokeDashoffset: 0 } : { strokeDashoffset: [0, -34] }}
        transition={{ duration: 0.42, repeat: Infinity, ease: 'linear' }}
      />
      <motion.circle
        cx="121"
        cy="-8"
        r="2.5"
        fill="#fff3a2"
        initial={false}
        animate={
          reduced ? { opacity: 0.5 } : { cy: [-35, 35], opacity: [0, 0.85, 0], scaleY: [1, 1.7, 1] }
        }
        transition={{ duration: 0.48, repeat: Infinity, ease: 'easeIn' }}
      />
    </g>
  );
}

const flask =
  'M88 24H152V38H142V99L205 216C213 230 206 244 190 244H50C34 244 27 230 35 216L98 99V38H88Z';
const inside = 'M104 39H136V101L199 219C205 230 200 238 189 238H51C40 238 35 230 41 219L104 101Z';
const waveA = 'M-80 164C-20 143 30 183 90 164S200 143 260 164S370 183 430 164V290H-80Z';
const waveB = 'M-80 164C-20 183 30 143 90 164S200 183 260 164S370 143 430 164V290H-80Z';
const ribbonA =
  'M38 200C62 170 166 173 194 198C216 222 147 240 94 225C54 213 63 188 117 185C171 182 191 213 135 219C101 222 80 210 105 202C118 197 143 202 130 210C153 207 156 197 134 193C97 186 68 203 93 215C127 231 189 219 182 202C169 179 70 181 46 204Z';
const ribbonB =
  'M38 203C69 180 153 166 193 192C213 207 171 239 107 229C60 222 51 200 105 188C159 176 196 202 148 215C115 224 82 215 98 206C112 199 133 194 131 205C148 199 154 193 132 190C99 188 75 209 102 220C140 232 192 213 179 199C158 179 75 187 46 207Z';
const spiral =
  'M54 206C54 180 184 177 184 202C184 225 69 229 69 209C69 190 169 189 169 205C169 220 84 222 84 208C84 197 152 197 152 207C152 215 101 217 101 209C101 204 137 203 137 208';
const bubbles = [
  { x: 79, y: 220, r: 2.5 },
  { x: 106, y: 228, r: 3.5 },
  { x: 146, y: 220, r: 2 },
  { x: 164, y: 225, r: 3 },
  { x: 119, y: 213, r: 2 },
  { x: 92, y: 205, r: 1.5 },
];
function FlaskMixer({ reduced }: FlaskMixerProps) {
  const id = useId();
  return (
    <MixerRoot viewBox="0 -90 240 370" fill="none" aria-hidden="true">
      <defs>
        <clipPath id={`${id}-glass`}>
          <path d={inside} />
        </clipPath>
        <clipPath id={`${id}-fluid`}>
          <motion.path
            d={waveA}
            initial={false}
            animate={{ d: reduced ? waveA : [waveA, waveB, waveA] }}
            transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
          />
        </clipPath>
        <linearGradient
          id={`${id}-liquid`}
          x1="120"
          y1="148"
          x2="120"
          y2="244"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#ffe66b" />
          <stop offset=".5" stopColor="#ffda24" />
          <stop offset="1" stopColor="#cba109" />
        </linearGradient>
        <linearGradient
          id={`${id}-edge`}
          x1="54"
          y1="55"
          x2="194"
          y2="230"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#e5edef" stopOpacity=".85" />
          <stop offset=".48" stopColor="#9daeb5" stopOpacity=".28" />
          <stop offset="1" stopColor="#e5edef" stopOpacity=".6" />
        </linearGradient>
      </defs>
      <ellipse cx="120" cy="256" rx="77" ry="6" fill="#000" opacity=".16" />
      <FlaskPour reduced={reduced} />
      <path d={flask} fill="#c8d9e6" fillOpacity=".035" />
      <g clipPath={`url(#${id}-glass)`}>
        <motion.g
          initial={false}
          animate={reduced ? { rotate: 0 } : { rotate: [-4, 4, -4] }}
          transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '120px 190px' }}
        >
          <motion.path
            d={waveA}
            fill={`url(#${id}-liquid)`}
            initial={false}
            animate={{ d: reduced ? waveA : [waveA, waveB, waveA] }}
            transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.path
            d={waveB}
            fill="#fff4b0"
            fillOpacity=".2"
            initial={false}
            animate={
              reduced ? { y: 7 } : { d: [waveB, waveA, waveB], y: [7, 11, 7], x: [-10, 10, -10] }
            }
            transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
          />
          <g clipPath={`url(#${id}-fluid)`}>
            <motion.path
              d={ribbonA}
              fill="#ba8804"
              fillOpacity=".28"
              initial={false}
              animate={
                reduced ? { d: ribbonA } : { d: [ribbonA, ribbonB, ribbonA], x: [-4, 4, -4] }
              }
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <g transform="translate(240 410) rotate(180)">
              <motion.path
                d={ribbonB}
                fill="#fff6bb"
                fillOpacity=".55"
                initial={false}
                animate={{ d: reduced ? ribbonB : [ribbonB, ribbonA, ribbonB] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
              />
            </g>
            <motion.path
              d={spiral}
              stroke="#fff8ca"
              strokeWidth="1.7"
              strokeOpacity=".65"
              strokeLinecap="round"
              strokeDasharray="30 14 12 14"
              initial={false}
              animate={
                reduced
                  ? { strokeDashoffset: 0 }
                  : { strokeDashoffset: [0, -140], x: [-3, 3, -3], scaleY: [0.92, 1, 0.92] }
              }
              style={{ transformOrigin: '120px 204px' }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }}
            />
          </g>
        </motion.g>
        <motion.path
          d="M120 39C117 80 124 112 120 143L124 174"
          stroke="#ffe786"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="15 4"
          initial={false}
          animate={reduced ? { strokeDashoffset: 0 } : { strokeDashoffset: [0, -38] }}
          transition={{ duration: 0.45, repeat: Infinity, ease: 'linear' }}
        />
        <motion.path
          d="M120 43C118 86 122 118 121 154"
          stroke="#fff7c5"
          strokeWidth="1.2"
          strokeOpacity=".7"
          strokeDasharray="8 12"
          initial={false}
          animate={reduced ? { strokeDashoffset: 0 } : { strokeDashoffset: [0, -40] }}
          transition={{ duration: 0.6, repeat: Infinity, ease: 'linear' }}
        />
        <g clipPath={`url(#${id}-fluid)`}>
          <motion.path
            d="M124 164C108 181 142 190 124 204S144 219 123 234"
            stroke="#a77b05"
            strokeWidth="11"
            strokeOpacity=".19"
            strokeLinecap="round"
            strokeDasharray="22 10"
            initial={false}
            animate={reduced ? { strokeDashoffset: 0 } : { strokeDashoffset: [0, -64] }}
            transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
          />
        </g>
        {!reduced && (
          <>
            <motion.ellipse
              cx="123"
              cy="166"
              rx="19"
              ry="4.5"
              stroke="#fff8c3"
              strokeWidth="1.7"
              initial={{ opacity: 0.8, scale: 0.2 }}
              animate={{ opacity: [0.8, 0], scale: [0.2, 1.6] }}
              style={{ transformOrigin: '123px 166px' }}
              transition={{ duration: 0.65, repeat: Infinity, ease: 'easeOut' }}
            />
            <motion.path
              d="M123 166Q112 146 103 157"
              stroke="#fff4ac"
              strokeWidth="1.7"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: [0, 1, 1], opacity: [0, 0.8, 0], y: [0, -3, -6] }}
              transition={{ duration: 0.65, repeat: Infinity, ease: 'easeOut' }}
            />
            <motion.path
              d="M124 166Q139 146 147 157"
              stroke="#fff4ac"
              strokeWidth="1.7"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: [0, 1, 1], opacity: [0, 0.8, 0], y: [0, -3, -6] }}
              transition={{ duration: 0.65, repeat: Infinity, delay: 0.3, ease: 'easeOut' }}
            />
            {[103, 146].map((x, index) => (
              <motion.circle
                key={x}
                cx={x}
                cy="157"
                r="2.2"
                fill="#ffe77d"
                initial={{ opacity: 0 }}
                animate={{
                  cy: [157, 145, 158],
                  cx: [x, x + (index ? 4 : -4), x + (index ? 7 : -7)],
                  opacity: [0, 0.9, 0],
                }}
                transition={{
                  duration: 0.65,
                  repeat: Infinity,
                  delay: index * 0.3,
                  ease: 'easeOut',
                }}
              />
            ))}
          </>
        )}
        <motion.ellipse
          cx="120"
          cy="191"
          rx="61"
          ry="11"
          stroke="#fff6c5"
          strokeWidth="1.1"
          strokeOpacity=".45"
          strokeDasharray="48 18 14 18"
          initial={false}
          animate={
            reduced
              ? { strokeDashoffset: 0 }
              : { strokeDashoffset: [0, -98], rotate: [-6, 5, -6], y: [-2, 3, -2] }
          }
          style={{ transformOrigin: '120px 191px' }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.ellipse
          cx="123"
          cy="208"
          rx="48"
          ry="8"
          stroke="#93720a"
          strokeWidth="1.2"
          strokeOpacity=".3"
          strokeDasharray="36 15 8 15"
          initial={false}
          animate={
            reduced
              ? { strokeDashoffset: 0 }
              : { strokeDashoffset: [0, 74], x: [-4, 4, -4], scaleX: [1, 0.87, 1] }
          }
          style={{ transformOrigin: '123px 208px' }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        />
        {bubbles.map((bubble, index) => (
          <motion.circle
            key={index}
            cx={bubble.x}
            cy={bubble.y}
            r={bubble.r}
            fill="#fff7cf"
            initial={false}
            animate={
              reduced
                ? { opacity: 0.35 }
                : {
                    cy: [bubble.y, bubble.y - 12, bubble.y - 28, bubble.y - 10, bubble.y],
                    cx: [
                      bubble.x,
                      bubble.x + 23,
                      120 + (120 - bubble.x) * 0.6,
                      bubble.x - 12,
                      bubble.x,
                    ],
                    opacity: [0, 0.5, 0.7, 0.5, 0],
                    scale: [0.65, 1, 0.65],
                  }
            }
            transition={{ duration: 1.35, delay: index * 0.16, repeat: Infinity, ease: 'easeOut' }}
          />
        ))}
        <path
          d="M108 45V103L49 216C46 223 46 226 49 231"
          stroke="#fff"
          strokeOpacity=".17"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M133 48V100L191 212"
          stroke="#fff"
          strokeOpacity=".07"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      <path d={flask} stroke={`url(#${id}-edge)`} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M89 31H151" stroke="#e7edef" strokeOpacity=".3" strokeWidth="1.3" />
      <path
        d="M171 178H183M180 196H194M188 214H204"
        stroke="#e6ecec"
        strokeOpacity=".3"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </MixerRoot>
  );
}

function RealisticFlask({ reduced, onComplete }: RealisticFlaskProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let disposed = false,
      scene: FlaskSceneHandle | undefined;
    const complete = () => {
      if (!disposed) onComplete?.();
    };
    const lost = (event: Event) => {
      event.preventDefault();
      if (!disposed) {
        scene?.dispose();
        scene = undefined;
        setFallback(true);
        complete();
      }
    };
    element.addEventListener('webglcontextlost', lost);
    void import('../../../helpers/preload-helpers')
      .then(({ PreloadHelpers }) => {
        if (disposed) return;
        try {
          scene = PreloadHelpers.createFlaskScene(element, reduced, complete);
        } catch {
          setFallback(true);
          complete();
        }
      })
      .catch(() => {
        if (!disposed) {
          setFallback(true);
          complete();
        }
      });
    return () => {
      disposed = true;
      element.removeEventListener('webglcontextlost', lost);
      scene?.dispose();
    };
  }, [reduced, onComplete]);
  return (
    <SceneRoot aria-hidden="true">
      <canvas ref={canvas} hidden={fallback} />
      {fallback && <FlaskMixer reduced={reduced} />}
    </SceneRoot>
  );
}

export function PagePreloader({ reduced, onComplete }: PagePreloaderProps) {
  return (
    <PreloaderRoot
      as={motion.div}
      role="status"
      aria-label="Opening TrialTrust"
      initial={false}
      animate={{ y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="preloader-stage" aria-hidden="true">
        <motion.div
          className="preloader-flask"
          initial={reduced ? false : { opacity: 0, y: 12, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: reduced ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <RealisticFlask reduced={reduced} onComplete={onComplete} />
        </motion.div>
        <div className="preloader-wordmark">
          {'TrialTrust'.split('').map((letter, index) => (
            <motion.span
              key={index}
              initial={reduced ? false : { y: '110%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{
                duration: reduced ? 0 : 0.5,
                delay: reduced ? 0 : 0.18 + index * 0.025,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {letter}
            </motion.span>
          ))}
        </div>
      </div>
      <p className="preloader-caption">
        Opening TrialTrust<span aria-hidden="true">…</span>
      </p>
    </PreloaderRoot>
  );
}
