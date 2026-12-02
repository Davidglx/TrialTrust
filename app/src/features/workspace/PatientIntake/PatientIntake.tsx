import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { WorkspaceReveal } from '../WorkspaceReveal/WorkspaceReveal';
import { Check, FileJson, FileText, LoaderCircle, Upload, X, FlaskConical } from 'lucide-react';
import type { IntakeMode, SyntheticCase } from '../../../types/workspace';
import type { PatientInput, PatientProvenance, PatientRecord } from '../../../types/api-patient';
import { PatientHelpers } from '../../../helpers/patient-helpers';
import { NavigationHelpers } from '../../../helpers/navigation-helpers';
import {
  Panel,
  PanelTitle,
  Field,
  Tabs,
  Row,
  PrimaryButton,
  SecondaryButton,
  ErrorMessage,
  Tag,
  BottomBar,
} from '../WorkspaceUI/WorkspaceUI.styles';
import { IntakeLayout, DropArea, CaseShelf, SavedSources } from './PatientIntake.styles';
export function PatientIntake({
  patient,
  busy,
  error,
  onSave,
  onContinue,
  onReplace,
  onSample,
  locked,
}: {
  patient: PatientRecord | null;
  busy: boolean;
  error: string;
  onSave: (
    input:
      | PatientInput
      | {
          file: File;
          provenance: PatientProvenance;
        },
  ) => Promise<void>;
  onContinue: () => void;
  onReplace: () => void;
  onSample: (sample: SyntheticCase) => void;
  locked: boolean;
}) {
  const [mode, setMode] = useState<IntakeMode>('summary');
  const [text, setText] = useState('');
  const [json, setJson] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [provenance, setProvenance] = useState<PatientProvenance>('synthetic');
  const [localError, setLocalError] = useState('');
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  function chooseFile(next: File | undefined) {
    if (!next) return;
    const problem = PatientHelpers.validatePatientFile(next);
    setLocalError(problem ?? '');
    if (!problem) setFile(next);
    if (inputRef.current) inputRef.current.value = '';
  }
  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (!busy) chooseFile(event.dataTransfer.files[0]);
  }
  function sample(value: SyntheticCase) {
    setText(value.text);
    setMode('summary');
    setProvenance('synthetic');
    setLocalError('');
    onSample(value);
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    setLocalError('');
    try {
      if (mode === 'upload') {
        if (!file) throw new Error('Choose a patient file first.');
        await onSave({ file, provenance });
      } else
        await onSave(
          PatientHelpers.buildPatientInput(mode, mode === 'json' ? json : text, provenance),
        );
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : 'Check the patient input.';
      setLocalError(message);
      toast.error(message, { toastId: `patient-validation-${message}` });
    }
  }
  return (
    <IntakeLayout>
      <Panel>
        <PanelTitle>
          <Row>
            <FileText size={20} />
            <h2>Patient record</h2>
            {patient && (
              <Tag $tone="success">
                <Check size={12} />
                Saved
              </Tag>
            )}
          </Row>
          <p>Add a summary or upload the documents you want to review.</p>
        </PanelTitle>
        {patient ? (
          <>
            <Row>
              <Tag>
                {patient.provenance === 'synthetic' ? 'Synthetic record' : 'Real patient record'}
              </Tag>
              <span className="source-count">
                {patient.sources.length} source{patient.sources.length !== 1 ? 's' : ''} attached
              </span>
            </Row>
            <SavedSources>
              {patient.sources.slice(0, 8).map((source) => (
                <div key={source.id}>
                  <small>{source.label}</small>
                  <p>{source.text}</p>
                </div>
              ))}
              {patient.sources.length > 8 && (
                <small>
                  {patient.sources.length - 8} more sources available in the report viewer.
                </small>
              )}
            </SavedSources>
            <BottomBar>
              <SecondaryButton onClick={onReplace} disabled={locked}>
                Replace record
              </SecondaryButton>
              <PrimaryButton onClick={onContinue}>Continue to trials</PrimaryButton>
            </BottomBar>
          </>
        ) : (
          <form onSubmit={submit}>
            <Tabs
              onKeyDown={NavigationHelpers.handleTabNavigation}
              role="tablist"
              aria-label="Patient input method"
            >
              {(
                [
                  { id: 'summary', label: 'Write summary' },
                  { id: 'upload', label: 'Upload file' },
                  { id: 'json', label: 'Structured data' },
                ] as const
              ).map((tab) => (
                <button
                  type="button"
                  key={tab.id}
                  role="tab"
                  tabIndex={mode === tab.id ? 0 : -1}
                  aria-selected={mode === tab.id}
                  aria-controls="patient-input-panel"
                  id={`input-${tab.id}`}
                  onClick={() => {
                    setMode(tab.id);
                    setLocalError('');
                  }}
                  disabled={busy}
                >
                  {tab.label}
                </button>
              ))}
            </Tabs>
            <div role="tabpanel" id="patient-input-panel" aria-labelledby={`input-${mode}`}>
              {mode === 'upload' ? (
                <>
                  <DropArea
                    $dragging={dragging}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={drop}
                  >
                    <input
                      ref={inputRef}
                      type="file"
                      accept=".pdf,.txt,.json"
                      aria-label="Patient file"
                      onChange={(event) => chooseFile(event.target.files?.[0])}
                      disabled={busy}
                    />
                    <div className="upload-icon">
                      <Upload size={24} />
                    </div>
                    <h3>{file ? file.name : 'Drop a patient record here'}</h3>
                    <p>
                      {file
                        ? `${(file.size / 1024).toFixed(1)} KB · ready to save`
                        : 'PDF, TXT, or JSON · up to 5 MiB'}
                    </p>
                    <SecondaryButton
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      disabled={busy}
                    >
                      {file ? 'Choose another file' : 'Browse files'}
                    </SecondaryButton>
                  </DropArea>
                  {file && (
                    <button className="remove-file" type="button" onClick={() => setFile(null)}>
                      <X size={13} />
                      Remove selected file
                    </button>
                  )}
                  <p className="input-note">
                    PDFs need selectable text. Scanned documents will need OCR.
                  </p>
                </>
              ) : (
                <Field>
                  {mode === 'json' ? (
                    <span>
                      <FileJson size={15} /> JSON patient record
                    </span>
                  ) : (
                    <span>Patient summary</span>
                  )}
                  <textarea
                    aria-label={mode === 'json' ? 'JSON patient record' : 'Patient summary'}
                    value={mode === 'json' ? json : text}
                    onChange={(event) =>
                      mode === 'json' ? setJson(event.target.value) : setText(event.target.value)
                    }
                    placeholder={
                      mode === 'json'
                        ? 'Paste a patient JSON object or FHIR bundle…'
                        : 'Include age, documented conditions, medications, recent results, and any relevant history…'
                    }
                    maxLength={60001}
                    disabled={busy}
                    spellCheck={mode !== 'json'}
                  />
                  <small>
                    {(mode === 'json' ? json : text).length.toLocaleString()} / 60,000 characters
                  </small>
                </Field>
              )}
            </div>
            <div className="provenance">
              <span>Record source</span>
              <Row>
                {(['synthetic', 'real'] as const).map((value) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name="provenance"
                      checked={provenance === value}
                      onChange={() => setProvenance(value)}
                      disabled={busy}
                    />
                    {value === 'synthetic' ? 'Synthetic record' : 'Real patient record'}
                  </label>
                ))}
              </Row>
            </div>
            {(localError || error) && (
              <ErrorMessage role="alert">{localError || error}</ErrorMessage>
            )}
            <BottomBar>
              <small>Your original sources stay attached to the screening.</small>
              <PrimaryButton type="submit" disabled={busy}>
                {busy ? (
                  <>
                    <LoaderCircle size={16} className="spin" />
                    Saving record
                  </>
                ) : (
                  <>
                    Save patient record
                    <Check size={15} />
                  </>
                )}
              </PrimaryButton>
            </BottomBar>
          </form>
        )}
      </Panel>
      <WorkspaceReveal delay={0.08}>
        <CaseShelf>
          <div className="shelf-heading">
            <FlaskConical size={19} />
            <span>TRY A SYNTHETIC CASE</span>
          </div>
          <h2>Try a sample record</h2>
          <p>Explore screening with a fictional patient. No patient information needed.</p>
          <div className="sample-list">
            {PatientHelpers.syntheticCases.map((value) => (
              <button
                key={value.id}
                onClick={() => sample(value)}
                disabled={Boolean(patient) || busy}
                type="button"
              >
                <span>{value.label}</span>
                <small>{value.description}</small>
                <span className="sample-action">Use this case</span>
              </button>
            ))}
          </div>
          <div className="shelf-footnote">
            Samples use the same screening workflow as uploaded records.
          </div>
        </CaseShelf>
      </WorkspaceReveal>
    </IntakeLayout>
  );
}
