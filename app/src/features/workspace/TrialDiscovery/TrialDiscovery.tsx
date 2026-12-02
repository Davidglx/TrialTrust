import { SelectField } from '../../../components/SelectField/SelectField';
import { useState } from 'react';
import {
  Search,
  MapPin,
  ClipboardList,
  LoaderCircle,
  ExternalLink,
  Check,
  ListOrdered,
} from 'lucide-react';
import type { RunInput } from '../../../types/api-run';
import type { PatientRecord } from '../../../types/api-patient';
import type { useTrialDiscovery } from '../../../hooks/workspace-hooks';
import { NavigationHelpers } from '../../../helpers/navigation-helpers';
import { TrialCountSelect } from '../TrialCountSelect/TrialCountSelect';
import { WorkspaceReveal } from '../WorkspaceReveal/WorkspaceReveal';
import { Disclosure } from '../Disclosure/Disclosure';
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
  EmptyState,
} from '../WorkspaceUI/WorkspaceUI.styles';
import { DiscoveryRoot, SearchFields, TrialCard, SelectionBar } from './TrialDiscovery.styles';
export function TrialDiscovery({
  patient,
  discovery,
  busy,
  locked,
  onStart,
  onPaidStart,
  paidBusy = false,
}: {
  patient: PatientRecord;
  discovery: ReturnType<typeof useTrialDiscovery>;
  busy: boolean;
  locked: boolean;
  onStart: (input: RunInput) => void;
  onPaidStart?: (input: RunInput) => void;
  paidBusy?: boolean;
}) {
  const [mode, setMode] = useState<'registry' | 'protocol'>('registry');
  const [title, setTitle] = useState('');
  const [protocol, setProtocol] = useState('');
  const [problem, setProblem] = useState('');
  const [limit, setLimit] = useState(3);
  function submitProtocol(start: (input: RunInput) => void) {
    setProblem('');
    if (!title.trim() || !protocol.trim()) {
      setProblem('Add a protocol title and eligibility criteria.');
      return;
    }
    if (protocol.length > 30000) {
      setProblem('Protocol text must be under 30,000 characters.');
      return;
    }
    start({
      patientId: patient.id,
      maxTrials: 1,
      trials: [
        {
          id: 'provided-protocol',
          title: title.trim(),
          conditions: discovery.condition.trim() ? [discovery.condition.trim()] : [],
          eligibilityText: protocol.trim(),
        },
      ],
    });
  }
  function autoDiscover() {
    onStart({
      patientId: patient.id,
      maxTrials: limit,
      search: {
        ...(discovery.registry === 'isrctn' ? { registry: discovery.registry } : {}),
        ...(discovery.condition.trim() ? { conditions: [discovery.condition.trim()] } : {}),
        ...(discovery.location.trim() ? { location: discovery.location.trim() } : {}),
      },
    });
  }
  return (
    <DiscoveryRoot>
      <Panel>
        <PanelTitle>
          <Row>
            <Search size={20} />
            <h2>Find the right trials to review</h2>
          </Row>
          <p>Search ClinicalTrials.gov or ISRCTN, or bring a study protocol of your own.</p>
        </PanelTitle>
        <Tabs
          onKeyDown={NavigationHelpers.handleTabNavigation}
          role="tablist"
          aria-label="Trial source"
        >
          <button
            role="tab"
            tabIndex={mode === 'registry' ? 0 : -1}
            aria-selected={mode === 'registry'}
            aria-controls="trial-source-panel"
            id="registry-tab"
            onClick={() => setMode('registry')}
          >
            Registry search
          </button>
          <button
            role="tab"
            tabIndex={mode === 'protocol' ? 0 : -1}
            aria-selected={mode === 'protocol'}
            aria-controls="trial-source-panel"
            id="protocol-tab"
            onClick={() => setMode('protocol')}
          >
            Provided protocol
          </button>
        </Tabs>
        <div
          role="tabpanel"
          id="trial-source-panel"
          aria-labelledby={mode === 'registry' ? 'registry-tab' : 'protocol-tab'}
        >
          {mode === 'registry' ? (
            <>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void discovery.search();
                }}
              >
                <div style={{ maxWidth: 260, marginBottom: 18 }}>
                  <SelectField
                    label="Study registry"
                    value={discovery.registry}
                    onChange={discovery.setRegistry}
                    disabled={discovery.busy}
                    options={[
                      { value: 'clinicaltrials.gov', label: 'ClinicalTrials.gov' },
                      { value: 'isrctn', label: 'ISRCTN' },
                    ]}
                  />
                </div>
                <SearchFields>
                  <Field>
                    Condition
                    <input
                      aria-label="Trial condition"
                      placeholder="e.g. asthma, breast cancer…"
                      value={discovery.condition}
                      onChange={(event) => discovery.setCondition(event.target.value)}
                      maxLength={200}
                    />
                  </Field>
                  <Field>
                    <span>
                      <MapPin size={13} />
                      {discovery.registry === 'isrctn' ? 'Recruitment country' : 'Location'}
                    </span>
                    <input
                      aria-label="Trial location"
                      placeholder={
                        discovery.registry === 'isrctn' ? 'e.g. United Kingdom' : 'Any location'
                      }
                      value={discovery.location}
                      onChange={(event) => discovery.setLocation(event.target.value)}
                      maxLength={200}
                    />
                  </Field>
                  <PrimaryButton disabled={discovery.busy} type="submit">
                    {discovery.busy ? (
                      <LoaderCircle size={16} className="spin" />
                    ) : (
                      <Search size={16} />
                    )}
                    Search trials
                  </PrimaryButton>
                </SearchFields>
              </form>
              {discovery.registry === 'isrctn' && (
                <p className="registry-note">
                  Searches recent ISRCTN records with open or upcoming recruitment. Refine the
                  condition or country if needed.
                </p>
              )}
              {discovery.error && <ErrorMessage role="alert">{discovery.error}</ErrorMessage>}
              {discovery.trials.length > 0 ? (
                <>
                  <div className="results-heading">
                    <span>{discovery.trials.length} candidate trials</span>
                    {discovery.relevanceRanked ? (
                      <small className="ranking-label">
                        <ListOrdered size={14} aria-hidden="true" />
                        Relevance-ranked
                      </small>
                    ) : (
                      <small>Recruiting and not yet recruiting</small>
                    )}
                  </div>
                  {discovery.relevanceRanked && (
                    <p className="ranking-note">
                      Each result page is ordered by relevance to your search. Review the criteria
                      before screening.
                    </p>
                  )}
                  <div className="trial-list">
                    {discovery.trials.map((trial) => (
                      <WorkspaceReveal key={trial.id}>
                        <TrialCard $selected={discovery.selected.includes(trial.id)}>
                          <div className="trial-top">
                            <label>
                              <input
                                type="checkbox"
                                checked={discovery.selected.includes(trial.id)}
                                onChange={() => discovery.toggle(trial.id)}
                                disabled={locked || busy || trial.criteria.length > 80}
                                aria-label={`Select ${trial.id}`}
                              />
                              <span className="trial-id">{trial.id}</span>
                              <span>
                                {trial.source === 'isrctn' ? 'ISRCTN' : 'ClinicalTrials.gov'}
                              </span>
                            </label>
                            <Tag $tone={trial.status === 'RECRUITING' ? 'success' : 'neutral'}>
                              {trial.status === 'RECRUITING'
                                ? 'Recruiting'
                                : trial.status === 'NOT_YET_RECRUITING'
                                  ? 'Not yet recruiting'
                                  : trial.status.replace(/_/g, ' ').toLowerCase()}
                            </Tag>
                          </div>
                          <h3>{trial.title}</h3>
                          {trial.criteria.length > 80 && (
                            <p className="screening-limit">
                              Long protocol: {trial.criteria.length} criterion blocks. Automatic
                              screening supports up to 80; review the full registry record with the
                              study team.
                            </p>
                          )}
                          <p>{trial.conditions.join(' · ')}</p>
                          <Row>
                            {trial.sourceUrl && (
                              <a href={trial.sourceUrl} target="_blank" rel="noreferrer">
                                View registry record
                                <ExternalLink size={12} />
                              </a>
                            )}
                            <span className="criterion-count">
                              {trial.criteria.length} criterion blocks
                            </span>
                          </Row>
                          <Disclosure label="Review eligibility criteria">
                            {trial.eligibilityText}
                          </Disclosure>
                        </TrialCard>
                      </WorkspaceReveal>
                    ))}
                  </div>
                  {discovery.nextPage && (
                    <SecondaryButton
                      disabled={discovery.busy}
                      onClick={() => void discovery.search(true)}
                    >
                      {discovery.busy ? 'Loading trials…' : 'Load more trials'}
                    </SecondaryButton>
                  )}
                </>
              ) : (
                <EmptyState>
                  <ClipboardList size={32} />
                  <h3>
                    {discovery.searched
                      ? 'No trials found for this search'
                      : 'A protocol for every finding.'}
                  </h3>
                  <p>
                    {discovery.searched
                      ? 'Try a broader condition or a different location.'
                      : 'Search a condition to choose trials, or let the coordinator discover candidates from the saved patient record.'}
                  </p>
                </EmptyState>
              )}
              <SelectionBar>
                <div>
                  <strong>
                    {discovery.selected.length
                      ? `${discovery.selected.length} trial${discovery.selected.length === 1 ? '' : 's'} selected`
                      : 'Let the coordinator find candidates'}
                  </strong>
                  <p>
                    {discovery.selected.length
                      ? 'Each trial will be screened against the saved record.'
                      : 'Use the condition above, or the diagnoses documented in the record.'}
                  </p>
                </div>
                {discovery.selected.length ? (
                  <PrimaryButton
                    disabled={busy || locked}
                    onClick={() =>
                      onStart({
                        patientId: patient.id,
                        trialIds: discovery.selected,
                        maxTrials: discovery.selected.length,
                      })
                    }
                  >
                    {busy ? <LoaderCircle className="spin" size={15} /> : <Check size={15} />}Screen
                    selected trials
                  </PrimaryButton>
                ) : (
                  <Row>
                    <TrialCountSelect value={limit} onChange={setLimit} disabled={busy || locked} />
                    <PrimaryButton disabled={busy || locked} onClick={autoDiscover}>
                      {busy ? <LoaderCircle size={15} className="spin" /> : <Search size={15} />}
                      Find and screen
                    </PrimaryButton>
                  </Row>
                )}
              </SelectionBar>
            </>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                submitProtocol(onStart);
              }}
            >
              <div className="protocol-fields">
                <Field>
                  Protocol title
                  <input
                    aria-label="Protocol title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Name of the study protocol"
                    maxLength={500}
                    disabled={busy || locked}
                  />
                </Field>
                <Field>
                  Eligibility criteria
                  <textarea
                    aria-label="Eligibility criteria"
                    value={protocol}
                    onChange={(event) => setProtocol(event.target.value)}
                    placeholder={'Inclusion criteria:\n…\n\nExclusion criteria:\n…'}
                    maxLength={30001}
                    disabled={busy || locked}
                  />
                  <small>
                    Keep inclusion and exclusion headings. Every nonempty criterion block will be
                    reviewed.
                  </small>
                </Field>
              </div>
              {problem && <ErrorMessage role="alert">{problem}</ErrorMessage>}
              <BottomBar>
                <small>This protocol will be labeled as provided.</small>
                <Row>
                  {onPaidStart && (
                    <SecondaryButton
                      type="button"
                      disabled={paidBusy || busy || locked}
                      onClick={() => submitProtocol(onPaidStart)}
                    >
                      Start paid screening
                    </SecondaryButton>
                  )}
                  <PrimaryButton type="submit" disabled={paidBusy || busy || locked}>
                    {busy ? (
                      <LoaderCircle size={15} className="spin" />
                    ) : (
                      <ClipboardList size={15} />
                    )}
                    Screen this protocol
                  </PrimaryButton>
                </Row>
              </BottomBar>
            </form>
          )}
        </div>
      </Panel>
    </DiscoveryRoot>
  );
}
