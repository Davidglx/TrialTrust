import { FileText, Quote } from 'lucide-react';
import type { EvidenceReference } from '../../../types/api-patient';
import type { ReportCitation } from '../../../types/report-evidence';
import { CitationRoot } from './EvidenceCitation.styles';
export function EvidenceCitation({
  reference,
  citation,
  onOpen,
}: {
  reference: EvidenceReference;
  citation: ReportCitation;
  onOpen: () => void;
}) {
  return (
    <CitationRoot>
      <Quote size={16} className="quote-symbol" aria-hidden="true" />
      <blockquote>{reference.quote}</blockquote>
      <footer>
        <button
          disabled={!citation.source}
          onClick={onOpen}
          aria-label={`Open reference ${citation.number}: ${citation.label}`}
        >
          <span className="reference-number">[{citation.number}]</span>
          <FileText size={13} />
          <span>{citation.label}</span>
          <span className="reference-action">Inspect source</span>
        </button>
      </footer>
    </CitationRoot>
  );
}
