import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { FilePenLine, LayoutDashboard, Wallet } from 'lucide-react';
import { WalletHelpers } from '../../../helpers/wallet-helpers';
import { WalkthroughRoot } from './WalletWalkthrough.styles';
const stepIcons = [Wallet, FilePenLine, LayoutDashboard];
export function WalletWalkthrough({ suspended = false }: { suspended?: boolean }) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [finished, setFinished] = useState(false);
  const [visible, setVisible] = useState(document.visibilityState !== 'hidden');
  const playing = !reduced && !suspended && visible && !finished;
  const shownStep = reduced ? 2 : step;
  useEffect(() => {
    const changed = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', changed);
    return () => document.removeEventListener('visibilitychange', changed);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (step < 2) setStep(step + 1);
      else setFinished(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, [playing, step]);
  return (
    <WalkthroughRoot aria-label="Wallet sign-in walkthrough">
      <h2>How sign-in works</h2>
      <p className="guide-context">Connect in your wallet. Continue here.</p>
      <svg viewBox="0 0 360 116" className="guide-diagram" aria-hidden="true">
        <path d="M88 54H136M224 54H272" fill="none" stroke="#e2e7eb" strokeWidth="1.5" />
        <motion.path
          d="M88 54H136"
          fill="none"
          stroke="#b9a035"
          strokeWidth="1.5"
          initial={false}
          animate={{ pathLength: shownStep >= 1 ? 1 : 0 }}
          transition={{ duration: reduced ? 0 : 0.6 }}
        />
        <motion.path
          d="M224 54H272"
          fill="none"
          stroke="#b9a035"
          strokeWidth="1.5"
          initial={false}
          animate={{ pathLength: shownStep >= 2 ? 1 : 0 }}
          transition={{ duration: reduced ? 0 : 0.6 }}
        />
        {stepIcons.map((Icon, index) => {
          const x = index * 136;
          const reached = index <= shownStep;
          return (
            <g key={index} transform={`translate(${x}, 0)`}>
              <motion.rect
                x="0.75"
                y="14.75"
                width="86.5"
                height="78.5"
                rx="12"
                initial={false}
                animate={{
                  fill: reached ? '#fffdf3' : '#f9fafb',
                  stroke: reached ? '#e5d58e' : '#e5e9ec',
                }}
                transition={{ duration: reduced ? 0 : 0.4 }}
              />
              <Icon
                x={31}
                y={40}
                width={26}
                height={26}
                stroke={reached ? '#625520' : '#a0a9b1'}
                strokeWidth={1.3}
              />
              {index === 1 && (
                <motion.path
                  d="M24 78C29 73 30 83 35 76C39 69 37 83 43 77C49 72 49 79 56 75H64"
                  stroke="#8d792b"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  fill="none"
                  initial={false}
                  animate={{ pathLength: reached ? 1 : 0, opacity: reached ? 1 : 0 }}
                  transition={{ duration: reduced ? 0 : 0.7 }}
                />
              )}
              {index === 2 && (
                <>
                  <motion.circle
                    cx="71"
                    cy="79"
                    r="10"
                    fill="#ecf4ed"
                    stroke="#b9d2c0"
                    initial={false}
                    animate={{ opacity: reached ? 1 : 0 }}
                    transition={{ duration: reduced ? 0 : 0.3 }}
                  />
                  <motion.path
                    d="M66.5 79L69.5 82L75 76"
                    stroke="#5a8065"
                    strokeWidth="1.6"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={false}
                    animate={{ pathLength: reached ? 1 : 0, opacity: reached ? 1 : 0 }}
                    transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : 0.15 }}
                  />
                </>
              )}
            </g>
          );
        })}
      </svg>
      <ol aria-label="Sign-in steps">
        {WalletHelpers.walletWalkthroughSteps.map((item, index) => (
          <li
            key={item.title}
            aria-current={shownStep === index ? 'step' : undefined}
            data-reached={index <= shownStep}
          >
            <span className="guide-step-number">{index + 1}</span>
            <div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </WalkthroughRoot>
  );
}
