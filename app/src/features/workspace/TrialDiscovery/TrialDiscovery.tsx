import { SelectField } from '../../../components/SelectField/SelectField';
import { useId, useState } from 'react';
import {
  Search,
  MapPin,
  ClipboardList,
  LoaderCircle,
  ExternalLink,
  ListOrdered,
  ChevronDown,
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
  Tabs,
  Row,
  PrimaryButton,
  SecondaryButton,
  QuietButton,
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
  const [showShortlist, setShowShortlist] = useState(false);
  const paymentHintId = useId();
  const shortlistId = useId();
  const selectedIds = new Set(discovery.selected.map((trial) => trial.id));
  const selectedCount = discovery.selected.length;
  const shortlistOpen = selectedCount > 0 && showShortlist;
  const paymentHint = !onPaidStart
    ? registryPaymentHint
    : selectedCount
      ? 'Checkout is next. Screening starts after the Testnet payment is verified.'
      : discovery.trials.length
        ? 'Select at least one study to continue.'
        : 'Search for studies, then select the ones you want to screen.';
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
          <p>
            Build one shortlist across ClinicalTrials.gov and ISRCTN, or screen a protocol of your
            own.
          </p>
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
              <SelectionBar $sticky={selectedCount > 0}>
                <div>
                  <strong aria-live="polite">
                    {selectedCount
                      ? `${selectedCount} trial${selectedCount === 1 ? '' : 's'} selected`
                      : 'Trial selection'}
                  </strong>
                  <p id={paymentHintId}>{paymentHint}</p>
                </div>
                <div className="shortlist-actions">
                  {selectedCount > 0 && (
                    <SecondaryButton
                      type="button"
                      aria-expanded={shortlistOpen}
                      aria-controls={shortlistId}
                      onClick={() => setShowShortlist((open) => !open)}
                    >
                      {shortlistOpen ? 'Hide shortlist' : 'View shortlist'}
                      <ChevronDown size={15} aria-hidden="true" />
                    </SecondaryButton>
                  )}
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
                <ul
                  id={shortlistId}
                  className="shortlist-studies"
                  aria-label="Selected trials"
                  hidden={!shortlistOpen}
                >
                  {discovery.selected.map((trial) => (
                    <li key={trial.id}>
                      <div>
                        <span className="shortlist-title">{trial.title}</span>
                        <span className="shortlist-source">
                          {TrialHelpers.sourceLabels[trial.source]}{' '}
                          <span aria-hidden="true">·</span> <code>{trial.id}</code>
                        </span>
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
              </SelectionBar>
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
                        <TrialCard $selected={selectedIds.has(trial.id)}>
                          <div className="trial-top">
                            <label>
                              <input
                                type="checkbox"
                                checked={selectedIds.has(trial.id)}
                                onChange={() => discovery.toggle(trial)}
                                disabled={locked || busy || paidBusy || trial.criteria.length > 80}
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
                              screening supports up to 80; review the full registry record with the
                              study team.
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
