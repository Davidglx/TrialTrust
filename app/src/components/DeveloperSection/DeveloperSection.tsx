import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Check, ChevronDown, Copy } from 'lucide-react';
import { NavigationHelpers } from '../../helpers/navigation-helpers';
import { DeveloperContent } from './DeveloperSection.styles';
import { sdkExamples } from './sdk-examples';

const ease = [0.22, 1, 0.36, 1] as const;

function CopyButton({ label, value }: { label: string; value: string }) {
  const [status, setStatus] = useState<'ready' | 'copied' | 'failed'>('ready');

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }

  return (
    <span className="copy-control">
      <button type="button" onClick={() => void copy()} aria-label={`Copy ${label}`}>
        {status === 'copied' ? <Check size={15} /> : <Copy size={15} />}
        {status === 'copied' ? 'Copied' : 'Copy'}
      </button>
      <span className="copy-status" role="status">
        {status === 'copied'
          ? `${label} copied`
          : status === 'failed'
            ? 'Clipboard unavailable.'
            : ''}
      </span>
    </span>
  );
}

function ExampleCode({
  code,
  label,
  animated,
}: {
  code: string;
  label: string;
  animated: boolean;
}) {
  return (
    <pre tabIndex={0} aria-label={label}>
      <code>
        {code.split('\n').map((line, index) => (
          <motion.span
            key={index}
            className="code-line"
            initial={animated ? { opacity: 0, y: 9 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: Math.min(index, 10) * 0.031, ease }}
          >
            {line}
            {'\n'}
          </motion.span>
        ))}
      </code>
    </pre>
  );
}

export function DeveloperSection() {
  const [selectedSdk, setSelectedSdk] = useState(0);
  const [setup, setSetup] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [entered, setEntered] = useState(false);
  const sdk = sdkExamples[selectedSdk];
  const reduce = useReducedMotion();
  const excerpt = expanded ? undefined : sdk.excerpt;

  function selectSdk(index: number) {
    setSelectedSdk(index);
    setExpanded(false);
  }

  return (
    <DeveloperContent id="developers" className="container" aria-labelledby="developer-title">
      <motion.div
        className="developer-intro"
        initial={false}
        whileInView={reduce ? undefined : { opacity: [0.45, 1], y: [26, 0] }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.72, ease }}
      >
        <h2 id="developer-title">Build with TrialTrust</h2>
        <p>Search trial registries, start screenings, and verify signed reports from your app.</p>
        <a href="https://github.com/Davidglx/TrialTrust#docker">
          Local setup <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </motion.div>

      <motion.div
        className="sdk-console"
        initial={false}
        whileInView={reduce ? undefined : { opacity: [0.6, 1], y: [28, 0], scale: [0.98, 1] }}
        onViewportEnter={() => setEntered(true)}
        viewport={{ once: true, amount: 0.16 }}
        transition={{ duration: 0.65, ease }}
      >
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
              onClick={() => selectSdk(index)}
            >
              {index === selectedSdk && (
                <motion.span
                  className="sdk-tab-highlight"
                  layoutId={reduce ? undefined : 'sdk-tab-highlight'}
                  transition={{ type: 'spring', stiffness: 350, damping: 29 }}
                  aria-hidden="true"
                />
              )}
              <span>{language}</span>
            </button>
          ))}
        </div>

        <div id="sdk-example" role="tabpanel" aria-labelledby={`sdk-tab-${selectedSdk}`}>
          <div className="console-toolbar">
            <span className="console-filename">{setup ? 'Local quickstart' : sdk.filename}</span>
            <button type="button" aria-pressed={setup} onClick={() => setSetup(!setup)}>
              {setup ? 'View code' : 'Install & run'}
            </button>
            {!setup && <CopyButton key={sdk.filename} label={sdk.filename} value={sdk.code} />}
          </div>

          {setup ? (
            <motion.div
              key={sdk.language}
              className="console-setup"
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduce ? 0 : 0.32, ease }}
            >
              <p>
                {sdk.runtime}. In your shell, set <code>TRIALTRUST_API_TOKEN</code> to your local
                server’s API token.
              </p>
              <div className="console-command">
                <span>Install</span>
                <code>{sdk.install}</code>
                <CopyButton label="install command" value={sdk.install} />
              </div>
              <div className="console-command">
                <span>
                  Save as <code>{sdk.filename}</code>, then run
                </span>
                <code>{sdk.run}</code>
                <CopyButton label="run command" value={sdk.run} />
              </div>
            </motion.div>
          ) : (
            <div className="console-editor" data-expanded={expanded}>
              <ExampleCode
                key={`${sdk.language}-${entered}-${Boolean(excerpt)}`}
                code={excerpt ?? sdk.code}
                label={excerpt ? `${sdk.filename} excerpt` : sdk.filename}
                animated={entered && !reduce}
              />
            </div>
          )}

          <div className="console-footer">
            {sdk.excerpt && !setup && (
              <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                {expanded ? 'Show excerpt' : 'Show full file'}
                <ChevronDown size={15} aria-hidden="true" />
              </button>
            )}
            <a href={sdk.registry}>
              {sdk.registryName} <ArrowUpRight size={15} aria-hidden="true" />
            </a>
            <a href={sdk.guide}>
              SDK guide <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        </div>
      </motion.div>
    </DeveloperContent>
  );
}
