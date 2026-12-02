import { useId, useState } from 'react';
import {
  Search,
  MapPin,
  ClipboardList,
  LoaderCircle,
  ExternalLink,
  ListOrdered,
  ListChecks,
  X,
} from 'lucide-react';
import type { RunInput } from '../../../types/api-run';
import type { TrialSnapshot } from '../../../types/api-trial';
import type { PatientRecord } from '../../../types/api-patient';
import type { useTrialDiscovery } from '../../../hooks/workspace-hooks';
import { NavigationHelpers } from '../../../helpers/navigation-helpers';
import { TrialHelpers } from '../../../helpers/trial-helpers';
import { WorkspaceReveal } from '../WorkspaceReveal/WorkspaceReveal';
import { Disclosure } from '../Disclosure/Disclosure';
import {
  Panel,
  PanelTitle,
  Field,
  Row,
  PrimaryButton,
  SecondaryButton,
  QuietButton,
  ErrorMessage,
  Tag,
  BottomBar,
  EmptyState,
} from '../WorkspaceUI/WorkspaceUI.styles';
import {
  DiscoveryRoot,
  SourceTabs,
  SearchFields,
  ResultsLayout,
  TrialCard,
  ScreeningShortlist,
} from './TrialDiscovery.styles';

const trialSources = ['clinicaltrials.gov', 'isrctn', 'provided'] as const;

export function TrialDiscovery({
  patient,
  discovery,
  busy,
  locked,
  onStart,
  onPaidStart,
  onResumePayment,
  onStartSampleCase,
  paidBusy = false,
  registryPaymentHint,
}: {
  patient: PatientRecord;
  discovery: ReturnType<typeof useTrialDiscovery>;
  busy: boolean;
  locked: boolean;
  onStart: (input: RunInput) => void;
  onPaidStart?: (input: RunInput) => void;
  onResumePayment?: () => void;
  onStartSampleCase?: () => void;
  paidBusy?: boolean;
  registryPaymentHint: string;
}) {
  const [mode, setMode] = useState<'registry' | 'protocol'>('registry');
  const [title, setTitle] = useState('');
  const [protocol, setProtocol] = useState('');
  const [problem, setProblem] = useState('');
  const paymentHintId = useId();
  const shortlistHeadingId = useId();
  const selectedIds = new Set(discovery.selected.map((trial) => trial.id));
  const selectedCount = discovery.selected.length;
  const activeSource = mode === 'protocol' ? 'provided' : discovery.registry;
  const paymentHint = !onPaidStart
    ? registryPaymentHint
    : selectedCount
      ? 'Review and pay in Testnet checkout.'
      : discovery.trials.length
        ? 'Select studies to add them here.'
        : 'Search either registry to add studies here.';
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
  return (
    <DiscoveryRoot>
      <Panel>
        <PanelTitle>
          <Row>
            <Search size={20} />
            <h2>Find the right trials to review</h2>
          </Row>
          <p>Keep studies from both registries in one shortlist, then screen them together.</p>
        </PanelTitle>
        <SourceTabs
          onKeyDown={NavigationHelpers.handleTabNavigation}
          role="tablist"
          aria-label="Trial source"
        >
          {trialSources.map((source) => (
            <button
              key={source}
              type="button"
              role="tab"
              tabIndex={source === activeSource ? 0 : -1}
              aria-selected={source === activeSource}
              aria-controls="trial-source-panel"
              id={`trial-source-${source}`}
              onClick={() => {
                if (source === 'provided') {
                  setMode('protocol');
                } else {
                  if (source !== discovery.registry) discovery.setRegistry(source);
                  setMode('registry');
                }
              }}
            >
              {TrialHelpers.sourceLabels[source]}
            </button>
          ))}
        </SourceTabs>
        <div
          role="tabpanel"
          id="trial-source-panel"
          aria-labelledby={`trial-source-${activeSource}`}
        >
          {mode === 'registry' ? (
            <>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void discovery.search();
                }}
              >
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
              <ResultsLayout>
                <ScreeningShortlist aria-labelledby={shortlistHeadingId}>
                  <header className="shortlist-header">
                    <span className="shortlist-icon">
                      <ListChecks size={18} aria-hidden="true" />
                    </span>
                    <h3 id={shortlistHeadingId}>Shortlist</h3>
                    <span className="shortlist-count" aria-live="polite">
                      {selectedCount} selected
                    </span>
                  </header>
                  {selectedCount > 0 && (
                    <ul className="shortlist-studies" aria-label="Selected trials">
                      {discovery.selected.map((trial) => (
                        <li key={trial.id}>
                          <div>
                            <span className="shortlist-source">
                              {TrialHelpers.sourceLabels[trial.source]}{' '}
                              <span aria-hidden="true">·</span> <code>{trial.id}</code>
                            </span>
                            <span className="shortlist-title">{trial.title}</span>
                          </div>
                          <QuietButton
                            type="button"
                            disabled={locked || busy || paidBusy}
                            aria-label={`Remove ${trial.id} from shortlist`}
                            onClick={() => discovery.toggle(trial)}
                          >
                            <X size={16} aria-hidden="true" />
                          </QuietButton>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="shortlist-footer">
                    <p id={paymentHintId}>{paymentHint}</p>
                    {onStartSampleCase ? (
                      <PrimaryButton
                        aria-describedby={paymentHintId}
                        disabled={busy || locked}
                        onClick={onStartSampleCase}
                      >
                        Start a sample case
                      </PrimaryButton>
                    ) : (
                      <PrimaryButton
                        disabled={
                          (!onResumePayment && (!selectedCount || !onPaidStart)) ||
                          paidBusy ||
                          discovery.busy ||
                          busy ||
                          locked
                        }
                        aria-describedby={paymentHintId}
                        onClick={
                          onResumePayment ??
                          (() =>
                            onPaidStart?.({
                              patientId: patient.id,
                              trialIds: [...selectedIds],
                              maxTrials: selectedCount,
                            }))
                        }
                      >
                        {paidBusy && <LoaderCircle className="spin" size={15} />}
                        {onResumePayment
                          ? 'Continue checkout'
                          : paidBusy
                            ? 'Opening checkout…'
                            : 'Run screening'}
                      </PrimaryButton>
                    )}
                  </div>
                </ScreeningShortlist>
                <div className="registry-results">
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
                          Each result page is ordered by relevance to your search. Review the
                          criteria before screening.
                        </p>
                      )}
                      <div className="trial-list">
                        {discovery.trials.map((trial) => (
                          <WorkspaceReveal key={trial.id}>
                            <TrialCard $selected={selectedIds.has(trial.id)}>
                              <div className="trial-top">
                                <label>
                                  <input
                                    type="checkbox"
                                    checked={selectedIds.has(trial.id)}
                                    onChange={() => discovery.toggle(trial)}
                                    disabled={
                                      locked || busy || paidBusy || trial.criteria.length > 80
                                    }
                                    aria-label={`Select ${trial.id}`}
                                  />
                                  <span className="trial-id">{trial.id}</span>
                                  <span>{TrialHelpers.sourceLabels[trial.source]}</span>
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
                                  screening supports up to 80; review the full registry record with
                                  the study team.
                                </p>
                              )}
                              <p>{trial.conditions.join(' · ')}</p>
                              <TrialSearchMatches
                                trial={trial}
                                condition={discovery.resultsCondition}
                              />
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
                          : 'Search the trial registry'}
                      </h3>
                      <p>
                        {discovery.searched
                          ? 'Try a broader condition or a different location.'
                          : 'Enter a condition above to find studies.'}
                      </p>
                    </EmptyState>
                  )}
                </div>
              </ResultsLayout>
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

function TrialSearchMatches({ trial, condition }: { trial: TrialSnapshot; condition: string }) {
  const matches = TrialHelpers.searchMatches(trial, condition);
  if (!matches.length) return null;

  return (
    <div className="search-matches">
      <h4>What matched</h4>
      {matches.map(({ label, before, text, after }) => (
        <blockquote key={label}>
          <span>{label}</span>
          <q>
            {before}
            <mark>{text}</mark>
            {after}
          </q>
        </blockquote>
      ))}
    </div>
  );
}
