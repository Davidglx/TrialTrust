import type { CaseId } from '../../types/workflow';
import { HeroRoot } from './Hero.styles';

import { WhyUnderline } from '../motion/WhyUnderline/WhyUnderline';
import { SampleLink } from '../SampleLink/SampleLink';
import { EvidenceSculpture } from '../EvidenceSculpture/EvidenceSculpture';
import { EvidenceTicker } from '../EvidenceTicker/EvidenceTicker';

export function Hero({ caseId }: { caseId: CaseId }) {
  return (
    <HeroRoot className="hero" aria-labelledby="hero-title">
      <div className="container hero-inner">
        <div className="hero-index">
          <span>Clinical trial prescreening</span>
        </div>
        <EvidenceSculpture />
        <h1 id="hero-title">
          <span className="headline-mask">
            <span>Every match</span>
          </span>
          <span className="headline-mask">
            <span>
              needs a{' '}
              <span className="why-word">
                why
                <WhyUnderline />
              </span>
            </span>
          </span>
        </h1>
        <div className="hero-baseline">
          <div className="hero-description">
            <p>
              TrialTrust compares patient records with trial criteria, shows the evidence behind
              each finding, and flags what’s missing.
            </p>
          </div>
          <div className="hero-actions">
            <SampleLink href="/workspace">Open workspace</SampleLink>
            <a className="hero-secondary" href="#approach">
              How it works
            </a>
          </div>
        </div>
      </div>
      <EvidenceTicker caseId={caseId} />
    </HeroRoot>
  );
}
