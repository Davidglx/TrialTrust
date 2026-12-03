import { FooterRoot } from './Footer.styles';
import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { Brand } from '../Brand/Brand';

export function Footer() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.2 });
  const reduce = useReducedMotion();
  const active = inView || !!reduce;
  const reveal = (delay: number) => ({
    duration: reduce ? 0 : 0.55,
    delay: reduce ? 0 : delay,
    ease: [0.22, 1, 0.36, 1] as const,
  });
  return (
    <FooterRoot className="site-footer" id="explore" ref={ref}>
      <div className="container">
        <div className="footer-overline">
          <span>Explore TrialTrust</span>
          <span>Evidence-led trial screening</span>
        </div>
        <div className="footer-close">
          <div className="footer-message">
            <h2>
              <span className="footer-headline-line">
                <motion.span
                  initial={false}
                  animate={{ y: active ? 0 : 16, opacity: active ? 1 : 0.6 }}
                  transition={reveal(0)}
                >
                  Every finding.
                </motion.span>
              </span>
              <span className="footer-headline-line">
                <motion.span
                  initial={false}
                  animate={{ y: active ? 0 : 16, opacity: active ? 1 : 0.6 }}
                  transition={reveal(0.1)}
                >
                  A clear source.
                </motion.span>
              </span>
            </h2>
            <motion.div
              initial={false}
              animate={{ y: active ? 0 : 8, opacity: active ? 1 : 0.65 }}
              transition={reveal(0.2)}
            >
              <p>Follow a screening run from patient evidence to a report your team can review.</p>
              <a className="footer-workspace-link" href="/workspace">
                <span>Open screening workspace</span>
                <span className="footer-cta-rule" aria-hidden="true" />
              </a>
            </motion.div>
          </div>
          <div className="footer-report">
            <div className="footer-report-label">
              <span>From record to report</span>
            </div>
            <svg viewBox="0 0 450 240" fill="none" aria-hidden="true">
              {[
                ['Patient record', 48],
                ['Trial criteria', 98],
                ['Source citations', 148],
              ].map(([label, position], i) => {
                const y = Number(position);
                const path = `M152 ${y + 17} C218 ${y + 17} 218 116 288 116`;
                return (
                  <g key={label}>
                    <motion.g
                      initial={false}
                      animate={{ opacity: active ? 1 : 0.45, x: active ? 0 : -5 }}
                      transition={reveal(i * 0.1)}
                    >
                      <rect x="10" y={y} width="142" height="34" rx="5" fill="#252c33" />
                      <circle cx="25" cy={y + 17} r="2" fill="#899da8" />
                      <text
                        x="36"
                        y={y + 21}
                        fill="#c5ced5"
                        fontSize="11.5"
                        fontFamily="Geist, sans-serif"
                      >
                        {label}
                      </text>
                    </motion.g>
                    <path d={path} stroke="#34404a" strokeWidth="1" />
                    <motion.path
                      d={path}
                      stroke="#8197a7"
                      strokeWidth="1.3"
                      initial={{ pathLength: reduce ? 1 : 0 }}
                      animate={{ pathLength: active ? 1 : 0 }}
                      transition={{
                        duration: reduce ? 0 : 0.75,
                        delay: reduce ? 0 : 0.35 + i * 0.15,
                      }}
                    />
                    {active && !reduce && (
                      <circle r="2.5" fill="#d4e2e9" opacity="0">
                        <animateMotion
                          path={path}
                          dur="1.3s"
                          begin={`${0.4 + i * 0.15}s`}
                          fill="freeze"
                        />
                        <animate
                          attributeName="opacity"
                          values="0;1;1;0"
                          keyTimes="0;0.1;0.85;1"
                          dur="1.3s"
                          begin={`${0.4 + i * 0.15}s`}
                          fill="freeze"
                        />
                      </circle>
                    )}
                  </g>
                );
              })}
              <motion.path
                d="M298 25H389L430 66V198Q430 209 419 209H299Q288 209 288 198V36Q288 25 298 25Z"
                fill="#242c33"
                stroke="#627480"
                strokeWidth="1.1"
                initial={{ pathLength: reduce ? 1 : 0 }}
                animate={{ pathLength: active ? 1 : 0 }}
                transition={{ duration: reduce ? 0 : 0.9, delay: reduce ? 0 : 0.4 }}
              />
              <path d="M389 25V56Q389 66 399 66H430" stroke="#627480" strokeWidth="1.1" />
              <text x="306" y="78" fill="#e6edf1" fontSize="12" fontFamily="Geist, sans-serif">
                Screening report
              </text>
              {[94, 115, 136].map((y, i) => (
                <motion.path
                  key={y}
                  d={`M306 ${y} H${i === 1 ? 385 : 410}`}
                  stroke={i === 0 ? '#657986' : '#8da1ad'}
                  strokeWidth={i === 0 ? 2 : 3}
                  strokeLinecap="round"
                  initial={{ pathLength: reduce ? 1 : 0 }}
                  animate={{ pathLength: active ? 1 : 0 }}
                  transition={{ duration: reduce ? 0 : 0.4, delay: reduce ? 0 : 1.05 + i * 0.18 }}
                />
              ))}
              <motion.g
                initial={false}
                animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 0.85 }}
                style={{ transformOrigin: '397px 179px' }}
                transition={reveal(1.7)}
              >
                <circle cx="397" cy="179" r="13" fill="#354a44" />
                <motion.path
                  d="M391 179L395 183L403 175"
                  stroke="#b7d0c3"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: reduce ? 1 : 0 }}
                  animate={{ pathLength: active ? 1 : 0 }}
                  transition={{ duration: reduce ? 0 : 0.3, delay: reduce ? 0 : 1.9 }}
                />
              </motion.g>
            </svg>
            <p>Sources attached. Findings ready for review.</p>
          </div>
        </div>
        <div className="footer-bottom">
          <Brand inverse />
          <a href="https://agent-registry-mcp.concordium.com/v1/badge-check/JyP9VvdgwCM9dfy6jNrE3?network=testnet" target="_blank" rel="noreferrer">
            Concordium registration
          </a>
          <a href="#faq">Questions</a>
          <a href="https://github.com/Davidglx/TrialTrust" target="_blank" rel="noreferrer">
            View source on GitHub
          </a>
          <span>© {new Date().getFullYear()}</span>
        </div>
      </div>
    </FooterRoot>
  );
}
