import type { CaseId } from '../types/workflow';
import { EvidenceBand } from '../components/EvidenceSection/EvidenceSection.styles';
import { useState } from 'react';

import { NavigationTransitions } from '../components/motion/NavigationTransitions/NavigationTransitions';
import { Header } from '../components/Header/Header';
import { Hero } from '../components/Hero/Hero';
import { WorkflowPreview } from '../features/workflow/WorkflowPreview/WorkflowPreview';
import { EvidenceSection } from '../components/EvidenceSection/EvidenceSection';
import { ApproachSection } from '../components/ApproachSection/ApproachSection';
import { DeveloperSection } from '../components/DeveloperSection/DeveloperSection';
import { FaqSection } from '../components/FaqSection/FaqSection';
import { Footer } from '../components/Footer/Footer';

export default function Website() {
  const [caseId, setCaseId] = useState<CaseId>('missing');
  return (
    <div id="top">
      <NavigationTransitions />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <Hero caseId={caseId} />
        <WorkflowPreview caseId={caseId} onCaseChange={setCaseId} />
        <EvidenceBand>
          <EvidenceSection caseId={caseId} onCaseChange={setCaseId} />
        </EvidenceBand>
        <ApproachSection />
        <DeveloperSection />
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
}
