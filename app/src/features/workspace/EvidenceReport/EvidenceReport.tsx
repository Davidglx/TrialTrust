import type { EvidenceReportProps } from '../../../types/report-evidence';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { Check, CircleAlert, Download, FileCheck2, ShieldCheck, ExternalLink } from 'lucide-react';
import type { FindingStatus, AgentReport, SignedReceipt } from '../../../types/api-run';
import type { EvidenceReference } from '../../../types/api-patient';
import { ReportHelpers } from '../../../helpers/report-helpers';
import { EvidenceCitation } from '../EvidenceCitation/EvidenceCitation';
import { EvidenceFlowGraph } from '../EvidenceFlowGraph/EvidenceFlowGraph';
import { EvidenceChart } from '../EvidenceChart/EvidenceChart';
import { WorkspaceReveal } from '../WorkspaceReveal/WorkspaceReveal';
import { motion } from 'motion/react';
import { AgentHelpers } from '../../../helpers/agent-helpers';
import { SourceDialog } from '../SourceDialog/SourceDialog';
import { Disclosure } from '../Disclosure/Disclosure';
import {
  Panel,
  Row,
  PrimaryButton,
  SecondaryButton,
  Tag,
  EmptyState,
} from '../WorkspaceUI/WorkspaceUI.styles';
import { ReportRoot, FindingRow } from './EvidenceReport.styles';
const statusLabels: Record<FindingStatus, string> = {
  met: 'Supported',
  not_met: 'Potential conflict',
  unknown: 'More information',
};
export function EvidenceReport({
  run,
  patient,
  onNewCase,
  onFindTrials,
  registryPaymentHint,
  onReviewRegistry,
  onAnchorReport,
  onReadAnchor,
}: EvidenceReportProps) {
  const [checkedSignature, setCheckedSignature] = useState<{
    report: AgentReport;
    receipt: SignedReceipt;
    valid: boolean;
  }>();
  const [filter, setFilter] = useState<'all' | FindingStatus>('all');
  const [source, setSource] = useState<EvidenceReference | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const [anchoring, setAnchoring] = useState(false);
  const [anchorError, setAnchorError] = useState('');
  const anchorRequest = useRef<AbortController | null>(null);
  const report = run.report;
  const receipt = run.receipt;
  const verification =
    checkedSignature && checkedSignature.report === report && checkedSignature.receipt === receipt
      ? checkedSignature.valid
        ? 'valid'
        : 'invalid'
      : 'checking';
  const anchorStatus = receipt?.anchoring;
  const anchorInProgress = anchorStatus === 'queued' || anchorStatus === 'pending';
  useEffect(() => () => anchorRequest.current?.abort(), [run.id]);
  useEffect(() => {
    if (!onReadAnchor || !anchorInProgress) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        await onReadAnchor?.(run.id, controller.signal);
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(check, 2500);
      }
    }
    function check() {
      void refresh().catch(() => {});
    }
    timer = setTimeout(check, 1000);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [anchorInProgress, onReadAnchor, run.id]);
  useEffect(() => {
    let mounted = true;
    if (report && receipt)
      void ReportHelpers.verifyReportSignature({ report, receipt }).then((valid) => {
        if (mounted) setCheckedSignature({ report, receipt, valid });
      });
    return () => {
      mounted = false;
    };
  }, [report, receipt]);
  if (!report || !receipt)
    return (
      <Panel>
        <EmptyState>
          <FileCheck2 size={30} />
          <h3>No completed report yet</h3>
          <p>A signed report will appear after the agent run completes.</p>
        </EmptyState>
      </Panel>
    );
  const payment = report.payment;
  const transaction =
    verification === 'valid' &&
    payment?.network === 'ccd:4221332d34e1694168c2a0c0b3fd0f27' &&
    /^[a-f0-9]{64}$/.test(payment.transaction)
      ? payment.transaction
      : null;
  const anchorUrl = ReportHelpers.reportAnchorUrl(receipt, verification === 'valid');
  const citations = ReportHelpers.reportCitations(report, patient);
  async function anchorReport() {
    if (!onAnchorReport || anchoring) return;
    const controller = new AbortController();
    anchorRequest.current = controller;
    setAnchoring(true);
    setAnchorError('');
    try {
      await onAnchorReport(run.id, controller.signal);
      if (!controller.signal.aborted)
        toast.info('Report anchor requested.', { toastId: `report-anchor-request-${run.id}` });
    } catch (error) {
      if (!controller.signal.aborted) {
        toast.error('Couldn’t request the report anchor.', { toastId: 'report-anchor-error' });
        setAnchorError(
          error instanceof Error ? error.message : 'Could not check report anchoring.',
        );
      }
    } finally {
      if (!controller.signal.aborted) setAnchoring(false);
    }
  }
  async function download() {
    if (downloading) return;
    setDownloading(true);
    setDownloadError('');
    try {
      await ReportHelpers.downloadAgentReport({ report: report!, receipt: receipt! }, patient);
      toast.success('Report PDF download started.', { toastId: 'report-pdf-downloaded' });
    } catch {
      toast.error('Report download failed.', { toastId: 'report-pdf-error' });
      setDownloadError('The PDF could not be prepared. Please try again.');
    } finally {
      setDownloading(false);
    }
  }
  const selectedSource =
    source && patient?.id === report.patientId
      ? patient.sources.find((item) => item.id === source.sourceId)
      : null;
  return (
    <ReportRoot>
      <div className="report-header">
        <div>
          <h2>Screening summary</h2>
          <p>
            {AgentHelpers.formatRunTime(report.createdAt)} · {report.trials.length} trial
            {report.trials.length !== 1 ? 's' : ''} ·{' '}
            {report.provenance === 'synthetic' ? 'Synthetic record' : 'Real patient record'}
          </p>
        </div>
        <Row>
          <SecondaryButton onClick={onNewCase}>New case</SecondaryButton>
          {onFindTrials && (
            <SecondaryButton onClick={() => onFindTrials('isrctn')}>
              Search ISRCTN studies
            </SecondaryButton>
          )}
          <PrimaryButton
            onClick={() => void download()}
            disabled={downloading}
            aria-busy={downloading}
          >
            <Download size={16} />
            {downloading ? 'Preparing PDF…' : 'Download PDF'}
          </PrimaryButton>
        </Row>
      </div>
      <section className="report-transactions" aria-label="Concordium Testnet">
        <header className="report-transactions-header">
          <span className="report-network-mark">
            <img src="/concordium-mark.svg" alt="" width="17" height="17" />
          </span>
          <h3>Concordium Testnet</h3>
        </header>
        <div className="report-transaction-actions">
          {transaction ? (
            <a
              className="report-transaction-link"
              href={`https://ccdexplorer.io/testnet/transaction/${transaction}`}
              target="_blank"
              rel="noreferrer"
              aria-label="View payment transaction"
            >
              Payment transaction <ExternalLink size={13} aria-hidden="true" />
            </a>
          ) : (
            <div className="report-transaction-status">
              {payment ? (
                <p role="status">
                  {verification === 'invalid'
                    ? 'Report verification failed'
                    : 'Checking signed payment'}
                </p>
              ) : (
                <>
                  <strong>Free screening</strong>
                  {registryPaymentHint && <p>{registryPaymentHint}</p>}
                  {onReviewRegistry && (
                    <SecondaryButton onClick={onReviewRegistry}>
                      Open registry screening
                    </SecondaryButton>
                  )}
                </>
              )}
            </div>
          )}
          {(onAnchorReport ||
            anchorInProgress ||
            anchorStatus === 'anchored' ||
            anchorStatus === 'failed') &&
            (anchorUrl ? (
              <a
                className="report-transaction-link"
                href={anchorUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="View report anchor"
              >
                Report anchor <ExternalLink size={13} aria-hidden="true" />
              </a>
            ) : (
              <div className="report-transaction-status">
                <p role="status">
                  {anchorStatus === 'queued'
                    ? 'TrialTrust is preparing the anchor for Testnet.'
                    : anchorStatus === 'pending'
                      ? 'The transaction is awaiting Testnet finality.'
                      : anchorStatus === 'failed'
                        ? 'TrialTrust couldn’t anchor this report.'
                        : anchorStatus === 'anchored'
                          ? verification === 'invalid'
                            ? 'Report verification failed.'
                            : verification === 'checking'
                              ? 'Checking the signed report anchor.'
                              : 'The saved anchor transaction is unavailable.'
                          : 'Publish the signed digest for this saved report.'}
                </p>
                {onAnchorReport &&
                  (anchorStatus === 'not_anchored' || anchorStatus === 'failed') && (
                    <SecondaryButton
                      onClick={() => void anchorReport()}
                      disabled={anchoring || verification !== 'valid'}
                    >
                      {anchoring
                        ? 'Queueing report anchor…'
                        : anchorStatus === 'failed'
                          ? 'Retry anchor'
                          : 'Anchor saved report'}
                    </SecondaryButton>
                  )}
                {anchorError && <p role="alert">{anchorError}</p>}
              </div>
            ))}
        </div>
      </section>
      <div className="report-registry-summary">
        <strong>Registries in this report</strong>
        <span>
          {[
            ...new Set(
              report.trials.map((trial) =>
                trial.source === 'isrctn'
                  ? 'ISRCTN'
                  : trial.source === 'provided'
                    ? 'Provided protocol'
                    : 'ClinicalTrials.gov',
              ),
            ),
          ].join(' · ')}
        </span>
        <p>
          This saved report includes only the studies screened in this run. Open another registry's
          search form to review additional studies with the same patient.
        </p>
      </div>
      <EvidenceFlowGraph report={report} patient={patient} />
      <WorkspaceReveal>
        <EvidenceChart report={report} filter={filter} onFilter={setFilter} />
      </WorkspaceReveal>
      {downloadError && (
        <div role="alert" className="report-message">
          {downloadError}
        </div>
      )}
      <div className="report-toolbar">
        <h3>Criterion findings</h3>
        <div className="finding-filters" role="group" aria-label="Filter findings">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'unknown', label: 'Needs information' },
              { id: 'not_met', label: 'Conflicts' },
              { id: 'met', label: 'Supported' },
            ] as const
          ).map((value) => (
            <button
              key={value.id}
              aria-pressed={filter === value.id}
              onClick={() => setFilter(value.id)}
            >
              {value.label}
            </button>
          ))}
        </div>
      </div>
      {filter !== 'all' &&
        !report.results.some((result) =>
          result.findings.some((finding) => finding.status === filter),
        ) && (
          <Panel>
            <EmptyState>
              <FileCheck2 size={28} />
              <h3>No findings match this filter</h3>
              <p>Choose All to review every criterion in this report.</p>
              <SecondaryButton onClick={() => setFilter('all')}>Show all findings</SecondaryButton>
            </EmptyState>
          </Panel>
        )}
      {report.results
        .filter(
          (result) =>
            filter === 'all' || result.findings.some((finding) => finding.status === filter),
        )
        .map((result) => {
          const trial = report.trials.find((item) => item.id === result.trialId);
          const findings = result.findings.filter((f) => filter === 'all' || f.status === filter);
          return (
            <WorkspaceReveal key={result.trialId}>
              <Panel className="trial-report">
                <div className="trial-report-head">
                  <Row>
                    <Tag>{trial?.source === 'provided' ? 'Provided protocol' : result.trialId}</Tag>
                    {trial?.sourceUrl && (
                      <a href={trial.sourceUrl} target="_blank" rel="noreferrer">
                        Registry record
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </Row>
                  <h3>{ReportHelpers.formatEvidenceText(trial?.title ?? result.trialId)}</h3>
                  <span>
                    {findings.length} of {result.findings.length} findings shown
                  </span>
                </div>
                {findings.length ? (
                  findings.map((finding) => {
                    const criterion = trial?.criteria.find(
                      (item) => item.id === finding.criterionId,
                    );
                    return (
                      <FindingRow
                        as={motion.article}
                        layout="position"
                        key={finding.criterionId}
                        $status={finding.status}
                        initial={false}
                        whileInView={{ opacity: [0.6, 1], y: [18, 0] }}
                        viewport={{ once: true, amount: 0.08 }}
                        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <div className="finding-main">
                          <span className="finding-symbol">
                            {finding.status === 'met' ? (
                              <Check size={16} />
                            ) : (
                              <CircleAlert size={16} />
                            )}
                          </span>
                          <div>
                            <div className="criterion-kind">
                              {criterion?.kind === 'exclusion'
                                ? 'EXCLUSION REQUIREMENT'
                                : criterion?.kind === 'inclusion'
                                  ? 'INCLUSION REQUIREMENT'
                                  : 'TRIAL REQUIREMENT'}
                            </div>
                            <h4>
                              {ReportHelpers.formatEvidenceText(
                                criterion?.text ?? finding.criterionId,
                              )}
                            </h4>
                            <p>
                              {ReportHelpers.formatEvidenceText(finding.explanation, citations)}
                            </p>
                          </div>
                          <Tag
                            $tone={
                              finding.status === 'met'
                                ? 'success'
                                : finding.status === 'unknown'
                                  ? 'warning'
                                  : 'neutral'
                            }
                          >
                            {statusLabels[finding.status]}
                          </Tag>
                        </div>
                        <div className="finding-evidence">
                          {finding.evidence.map((reference, n) => {
                            const citation = citations.find(
                              (item) => item.sourceId === reference.sourceId,
                            )!;
                            return (
                              <EvidenceCitation
                                key={`${reference.sourceId}-${n}`}
                                reference={reference}
                                citation={citation}
                                onOpen={() => setSource(reference)}
                              />
                            );
                          })}
                          {finding.missingInformation.length > 0 && (
                            <div className="missing-information">
                              <strong>Still needed</strong>
                              <ul>
                                {finding.missingInformation.map((question, n) => (
                                  <li key={n}>
                                    {ReportHelpers.formatEvidenceText(question, citations)}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </FindingRow>
                    );
                  })
                ) : (
                  <p className="no-findings">No findings match this filter for this trial.</p>
                )}
                {trial && (
                  <Disclosure label="Full protocol criteria">
                    {ReportHelpers.formatEvidenceText(trial.eligibilityText)}
                  </Disclosure>
                )}
              </Panel>
            </WorkspaceReveal>
          );
        })}
      {onFindTrials && (
        <Panel className="more-studies-panel">
          <div>
            <h3>Explore more studies</h3>
            <p>
              Choose ClinicalTrials.gov or ISRCTN, review the search condition, then search for
              additional studies. Your current report stays available in Run history.
            </p>
          </div>
          <Row>
            <SecondaryButton onClick={() => onFindTrials('clinicaltrials.gov')}>
              Search ClinicalTrials.gov
            </SecondaryButton>
            <PrimaryButton onClick={() => onFindTrials('isrctn')}>
              Search ISRCTN studies
            </PrimaryButton>
          </Row>
        </Panel>
      )}
      <Panel className="receipt-panel">
        <div className="receipt-heading">
          <ShieldCheck size={20} />
          <div>
            <h3>Report verification</h3>
            <p>
              {verification === 'checking'
                ? 'Checking the source report…'
                : verification === 'valid'
                  ? 'The source report is intact and ready to review.'
                  : 'We could not confirm the source report’s integrity.'}
            </p>
          </div>
          <Tag
            $tone={
              verification === 'valid'
                ? 'success'
                : verification === 'invalid'
                  ? 'warning'
                  : 'neutral'
            }
          >
            {verification === 'valid'
              ? 'Verified'
              : verification === 'invalid'
                ? 'Not verified'
                : 'Checking'}
          </Tag>
        </div>
        {transaction && (
          <p className="payment-record">Testnet payment recorded in the signed report.</p>
        )}
      </Panel>
      {source && selectedSource && (
        <SourceDialog
          source={selectedSource}
          patient={patient}
          reference={source}
          citationNumber={citations.find((item) => item.sourceId === source.sourceId)?.number}
          onClose={() => setSource(null)}
        />
      )}
    </ReportRoot>
  );
}
