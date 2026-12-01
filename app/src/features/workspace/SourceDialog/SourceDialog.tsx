import { useId } from 'react';
import { useModalDialog } from '../../../hooks/dialog-hooks';
import { X, FileText } from 'lucide-react';
import type { SourceDialogProps } from '../../../types/report-evidence';
import { QuietButton, Tag } from '../WorkspaceUI/WorkspaceUI.styles';
import { PatientHelpers } from '../../../helpers/patient-helpers';
import { SourceDialogRoot } from './SourceDialog.styles';
export function SourceDialog({
  source,
  reference,
  onClose,
  citationNumber,
  patient,
}: SourceDialogProps) {
  const ref = useModalDialog();
  const id = useId();

  const index = reference.quote ? source.text.indexOf(reference.quote) : -1;
  const context = PatientHelpers.sourceContext(source, patient?.sources);
  const duplicate = source.text.trim() === reference.quote.trim();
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
      {patient && (
        <div className="source-record-meta">
          <span>{patient.provenance === 'synthetic' ? 'Synthetic record' : 'Patient record'}</span>
          <span>Saved {new Date(patient.createdAt).toLocaleDateString()}</span>
        </div>
      )}
      {!duplicate && (
        <div className="source-quote">
          <span>VERBATIM EXTRACT</span>
          <blockquote>{reference.quote}</blockquote>
        </div>
      )}
      <div className="source-body">
        <h3>Full source</h3>
        {index < 0 && (
          <div className="quote-not-found" role="status">
            This quote could not be located verbatim in the stored source. Review the original text
            below.
          </div>
        )}
        <div className="source-context-note">
          {context.length > 1
            ? 'The cited source is highlighted within the surrounding record. Other lines provide context.'
            : 'The stored source is shown below. No additional surrounding text was supplied.'}
        </div>
        <div className="source-context">
          {context.map((item) => {
            const selected = item.id === source.id;
            return (
              <section key={item.id} className={selected ? 'source-line cited' : 'source-line'}>
                <span>
                  {item.label}
                  {selected ? ' · Cited source' : ''}
                </span>
                <p>
                  {!selected || index < 0 ? (
                    item.text
                  ) : (
                    <>
                      {item.text.slice(0, index)}
                      <mark>{reference.quote}</mark>
                      {item.text.slice(index + reference.quote.length)}
                    </>
                  )}
                </p>
              </section>
            );
          })}
        </div>
      </div>
    </SourceDialogRoot>
  );
}
