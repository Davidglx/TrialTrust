import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { Reveal } from '../motion/Reveal/Reveal';
import { NavigationHelpers } from '../../helpers/navigation-helpers';
import { DeveloperContent } from './DeveloperSection.styles';
import { paidScreeningGuide, sdkExamples } from './sdk-examples';

function CodeBlock({ label, code, dark = false }: { label: string; code: string; dark?: boolean }) {
  const [copyStatus, setCopyStatus] = useState<'ready' | 'copied' | 'failed'>('ready');

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
  }

  return (
    <div className={dark ? 'code-block code-block-dark' : 'code-block'}>
      <div className="code-header">
        <span>{label}</span>
        <button type="button" onClick={() => void copy()} aria-label={`Copy ${label}`}>
          {copyStatus === 'copied' ? <Check size={15} /> : <Copy size={15} />}
          {copyStatus === 'copied' ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre tabIndex={0} aria-label={label}>
        <code>{code}</code>
      </pre>
      <span className="copy-status" role="status">
        {copyStatus === 'copied'
          ? `${label} copied`
          : copyStatus === 'failed'
            ? 'Select and copy the code manually.'
            : ''}
      </span>
    </div>
  );
}

export function DeveloperSection() {
  const [selectedSdk, setSelectedSdk] = useState(0);
  const sdk = sdkExamples[selectedSdk];
  const reduce = useReducedMotion();

  return (
    <DeveloperContent id="developers" className="container" aria-labelledby="developer-title">
      <Reveal className="developer-intro">
        <h2 id="developer-title">Build with TrialTrust</h2>
        <p>
          Use the TypeScript, Go, or Rust SDK to search trial registries, start Testnet screenings,
          and verify signed reports.
        </p>
      </Reveal>
      <div className="quickstart">
        <Reveal className="quickstart-intro">
          <h3>Search trial registries</h3>
          <p>
            Run this example in a local TrialTrust setup. Set <code>TRIALTRUST_API_TOKEN</code> to
            your server's API token and keep it in server-side code.
          </p>
          <a href="https://github.com/Davidglx/TrialTrust#docker">
            Local setup <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </Reveal>
        <Reveal className="sdk-examples" delay={0.08}>
          <div
            className="sdk-tabs"
            role="tablist"
            aria-label="SDK language"
            onKeyDown={NavigationHelpers.handleTabNavigation}
          >
            {sdkExamples.map(({ language }, index) => (
              <button
                type="button"
                id={`sdk-tab-${index}`}
                key={language}
                role="tab"
                aria-controls="sdk-example"
                aria-selected={index === selectedSdk}
                tabIndex={index === selectedSdk ? 0 : -1}
                onClick={() => setSelectedSdk(index)}
              >
                {index === selectedSdk && (
                  <motion.span
                    className="sdk-tab-highlight"
                    layoutId={reduce ? undefined : 'sdk-tab-highlight'}
                    transition={{ type: 'spring', stiffness: 410, damping: 35 }}
                    aria-hidden="true"
                  />
                )}
                <span className="sdk-tab-label">{language}</span>
              </button>
            ))}
          </div>
          <motion.div
            className="sdk-panel"
            id="sdk-example"
            role="tabpanel"
            aria-labelledby={`sdk-tab-${selectedSdk}`}
            key={sdk.language}
            initial={reduce ? false : { opacity: 0.62, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0 : 0.23, ease: 'easeOut' }}
          >
            <div className="sdk-meta">
              <span>{sdk.runtime}</span>
              <a href={sdk.registry}>
                {sdk.registryName} <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </div>
            <CodeBlock label="Install command" code={sdk.install} />
            <CodeBlock label={sdk.filename} code={sdk.code} dark />
            <CodeBlock label="Run command" code={sdk.run} />
            <a className="sdk-guide" href={sdk.guide}>
              {sdk.language} SDK guide <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </motion.div>
        </Reveal>
      </div>
      <Reveal className="hosted-api">
        <div>
          <h3>Connect to the hosted Testnet</h3>
          <p>
            Use <code>https://www.trialtrust.org/api</code> as the base URL. The guide walks through
            signing in with a Concordium wallet, getting a quote, submitting a sponsored payment,
            and retrieving the report.
          </p>
        </div>
        <a href={paidScreeningGuide}>
          Paid screening guide <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </Reveal>
    </DeveloperContent>
  );
}
