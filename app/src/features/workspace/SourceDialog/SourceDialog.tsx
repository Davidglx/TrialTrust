import { useId } from 'react';
import { useModalDialog } from '../../../hooks/dialog-hooks';
import { X, FileText } from 'lucide-react';
import type { EvidenceReference, PatientSource } from '../../../types/api-patient';
import { QuietButton, Tag } from '../WorkspaceUI/WorkspaceUI.styles';
import { SourceDialogRoot } from './SourceDialog.styles';
export function SourceDialog({
  source,
  reference,
  onClose,
  citationNumber,
}: {
  source: PatientSource;
  reference: EvidenceReference;
  onClose: () => void;
  citationNumber?: number;
}) {
  const ref = useModalDialog();
  const id = useId();

  const index = reference.quote ? source.text.indexOf(reference.quote) : -1;
  return (
    <SourceDialogRoot
      ref={ref}
      aria-labelledby={id}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="source-dialog-head">
        <div>
          <Tag>
            <FileText size={12} />
            {citationNumber ? `Reference [${citationNumber}]` : 'Patient source'}
          </Tag>
          <h2 id={id}>{source.label}</h2>
        </div>
        <QuietButton aria-label="Close source" onClick={onClose}>
          <X size={20} />
        </QuietButton>
      </div>
      <div className="source-quote">
        <span>VERBATIM EXTRACT</span>
        <blockquote>{reference.quote}</blockquote>
      </div>
      <div className="source-body">
        <h3>Full source</h3>
        {index < 0 && (
          <div className="quote-not-found" role="status">
            This quote could not be located verbatim in the stored source. Review the original text
            below.
          </div>
        )}
        <p>
          {index < 0 ? (
            source.text
          ) : (
            <>
              {source.text.slice(0, index)}
              <mark>{reference.quote}</mark>
              {source.text.slice(index + reference.quote.length)}
            </>
          )}
        </p>
      </div>
    </SourceDialogRoot>
  );
}
