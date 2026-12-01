import { Document, Page, View, Text, Svg, Rect, Path, Circle, Link } from '@react-pdf/renderer';
import type { ReportDocumentProps } from '../../../types/report-document';
import type { FindingStatus } from '../../../types/api-run';
import { ReportHelpers } from '../../../helpers/report-helpers';
import { reportStyles as s } from './ScreeningReportPdf.styles';
const labels: Record<FindingStatus, string> = {
  met: 'Supported',
  not_met: 'Potential conflict',
  unknown: 'Needs information',
};
const tones: Record<
  FindingStatus,
  {
    backgroundColor: string;
    color: string;
  }
> = {
  met: { backgroundColor: '#eaf3ed', color: '#346249' },
  not_met: { backgroundColor: '#f8ece8', color: '#994c3b' },
  unknown: { backgroundColor: '#f4f0df', color: '#7a652b' },
};
function BrandMark() {
  return (
    <Svg width={30} height={30} viewBox="0 0 44 44">
      <Rect width={44} height={44} rx={8} fill="#ffda24" />
      <Path d="M15 6h14v5h-3v8l9 14c2 3 .4 5-3 5H12c-3.4 0-5-2-3-5l9-14v-8h-3V6Z" fill="#202226" />
      <Circle cx={16} cy={28} r={2.2} fill="#ffda24" />
      <Circle cx={22} cy={25} r={2.2} fill="#ffda24" />
      <Circle cx={28} cy={28} r={2.2} fill="#ffda24" />
      <Path
        d="M12.5 35v-1a3.5 3.5 0 0 1 7 0v1h-7Zm6-3v-1a3.5 3.5 0 0 1 7 0v1h-7Zm6 3v-1a3.5 3.5 0 0 1 7 0v1h-7Z"
        fill="#ffda24"
      />
    </Svg>
  );
}
function ReportHeader() {
  return (
    <View style={s.header} fixed>
      <BrandMark />
      <Text style={s.wordmark}>TrialTrust</Text>
      <Text style={s.headerLabel}>Clinical trial prescreening</Text>
    </View>
  );
}
function ReportFooter() {
  return (
    <Text
      style={s.footer}
      fixed
      render={({ pageNumber, totalPages }) =>
        `Private · Prepared for study-team review                                                ${pageNumber} / ${totalPages}`
      }
    />
  );
}
export function ScreeningReportPdf({
  envelope: { report, receipt },
  patient,
  verified,
}: ReportDocumentProps) {
  const citations = ReportHelpers.reportCitations(report, patient);
  const findings = report.results.flatMap((result) => result.findings);
  const outstanding = [...new Set(findings.flatMap((finding) => finding.missingInformation))];
  const sources = patient?.id === report.patientId ? patient.sources : [];
  const date = new Date(report.createdAt).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  });
  return (
    <Document
      title="TrialTrust · Screening report"
      author="TrialTrust"
      subject="Clinical trial prescreening findings and source evidence"
      creator="TrialTrust"
      language="en"
    >
      <Page size="A4" style={s.page}>
        <ReportHeader />
        <ReportFooter />
        <Text style={s.eyebrow}>SCREENING REPORT</Text>
        <Text style={s.title}>Clinical trial screening</Text>
        <Text style={s.subtitle}>
          Patient evidence, study requirements, and the questions still to resolve. Final
          eligibility and enrollment decisions remain with the study team.
        </Text>
        <View style={s.metadata} wrap={false}>
          <View>
            <Text style={s.label}>PREPARED</Text>
            <Text style={s.value}>{date} UTC</Text>
          </View>
          <View>
            <Text style={s.label}>RECORD TYPE</Text>
            <Text style={s.value}>
              {report.provenance === 'synthetic' ? 'Synthetic demonstration' : 'Patient record'}
            </Text>
          </View>
          <View>
            <Text style={s.label}>STUDIES REVIEWED</Text>
            <Text style={s.value}>{report.trials.length}</Text>
          </View>
        </View>
        <View style={s.metrics} wrap={false}>
          {(['met', 'unknown', 'not_met'] as const).map((status) => (
            <View style={s.metric} key={status}>
              <Text style={s.metricNumber}>
                {findings.filter((f) => f.status === status).length}
              </Text>
              <Text style={s.metricLabel}>{labels[status]}</Text>
            </View>
          ))}
        </View>
        <Text style={s.section} minPresenceAhead={70}>
          Patient overview
        </Text>
        <View style={s.fact}>
          <Text style={s.factLabel}>Age</Text>
          <Text>
            {report.profile.ageYears === null
              ? 'Not documented'
              : `${report.profile.ageYears} years`}
          </Text>
        </View>
        <View style={s.fact}>
          <Text style={s.factLabel}>Documented conditions</Text>
          <Text>
            {report.profile.conditions.join('; ') || 'No conditions extracted from the record.'}
          </Text>
        </View>
        {report.profile.facts.map((fact, n) => (
          <View style={s.fact} key={n}>
            <Text style={s.factLabel}>{fact.label}</Text>
            <Text>{fact.value}</Text>
          </View>
        ))}
        <Text style={s.section} minPresenceAhead={60}>
          Questions to resolve
        </Text>
        {outstanding.length ? (
          outstanding.map((question, n) => (
            <View style={s.nextStep} key={n}>
              <Text style={s.bullet}>•</Text>
              <Text style={{ flex: 1 }}>
                {ReportHelpers.formatEvidenceText(question, citations)}
              </Text>
            </View>
          ))
        ) : (
          <Text style={s.paragraph}>
            No missing-information requests were recorded. Review all findings and the full study
            protocol before making an eligibility decision.
          </Text>
        )}
        {findings.some((f) => f.status === 'not_met') && (
          <Text style={s.paragraph}>
            Potential conflicts are present. Review the relevant criteria and their supporting
            evidence in the findings section.
          </Text>
        )}
      </Page>
      {report.results.map((result) => {
        const trial = report.trials.find((item) => item.id === result.trialId);
        return (
          <Page key={result.trialId} size="A4" style={s.page}>
            <ReportHeader />
            <ReportFooter />
            <Text style={s.eyebrow}>
              CRITERION FINDINGS ·{' '}
              {trial?.source === 'provided' ? 'PROVIDED PROTOCOL' : result.trialId}
            </Text>
            <Text style={[s.title, { fontSize: 23 }]}>{trial?.title ?? result.trialId}</Text>
            <Text style={s.subtitle}>
              {result.findings.length} criteria reviewed ·{' '}
              {trial?.source === 'provided'
                ? 'Study requirements supplied with the screening request.'
                : `Study record retrieved ${trial?.retrievedAt ? new Date(trial.retrievedAt).toLocaleDateString('en-GB', { timeZone: 'UTC' }) : 'date unavailable'}.`}
            </Text>
            {result.findings.map((finding) => {
              const criterion = trial?.criteria.find((item) => item.id === finding.criterionId);
              return (
                <View key={finding.criterionId} style={s.finding}>
                  <View style={s.findingHeading} minPresenceAhead={45}>
                    <Text style={s.criterion}>
                      {ReportHelpers.formatEvidenceText(criterion?.text ?? finding.criterionId)}
                    </Text>
                    <Text style={[s.status, tones[finding.status]]}>{labels[finding.status]}</Text>
                  </View>
                  <Text style={s.paragraph}>
                    {ReportHelpers.formatEvidenceText(finding.explanation, citations)}
                  </Text>
                  {finding.evidence.map((reference, n) => (
                    <View style={s.evidence} key={n}>
                      <Text style={s.quote}>“{reference.quote}”</Text>
                      <Text style={s.citation}>
                        {`[${citations.find((item) => item.sourceId === reference.sourceId)!.number}] ${citations.find((item) => item.sourceId === reference.sourceId)!.label}`}
                      </Text>
                    </View>
                  ))}
                  {finding.missingInformation.length > 0 && (
                    <View style={s.missing}>
                      <Text style={s.missingTitle}>Still needed</Text>
                      {finding.missingInformation.map((question, n) => (
                        <Text key={n} style={s.paragraph}>
                          • {ReportHelpers.formatEvidenceText(question, citations)}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </Page>
        );
      })}
      <Page size="A4" style={s.page}>
        <ReportHeader />
        <ReportFooter />
        <Text style={s.eyebrow}>REPORT NOTES</Text>
        <Text style={s.title}>Sources & review record</Text>
        <Text style={s.section} minPresenceAhead={60}>
          How to use this report
        </Text>
        <Text style={s.paragraph}>
          This report organizes a prescreening review of the supplied patient record against the
          study requirements available at the time of screening. Supported findings describe the
          evidence recorded for a criterion; they do not establish final eligibility. Missing
          information and potential conflicts require study-team review.
        </Text>
        {report.provenance === 'synthetic' && (
          <Text style={s.paragraph}>
            The patient information in this report is synthetic and is intended for demonstration
            and testing.
          </Text>
        )}
        <Text style={s.section} minPresenceAhead={60}>
          Study sources
        </Text>
        {report.trials.map((trial) => (
          <View style={s.study} key={trial.id}>
            <Text style={s.studyTitle}>{trial.title}</Text>
            <Text>
              {trial.source === 'provided'
                ? 'Protocol supplied by the user.'
                : `ClinicalTrials.gov · ${trial.id}`}
            </Text>
            {trial.sourceUrl && (
              <Link src={trial.sourceUrl} style={s.link}>
                {trial.sourceUrl}
              </Link>
            )}
            <Text style={s.reference}>Retrieved: {trial.retrievedAt}</Text>
          </View>
        ))}
        <Text style={s.section} minPresenceAhead={60}>
          Patient source references
        </Text>
        {sources.length ? (
          sources.map((source) => (
            <Text key={source.id} style={s.paragraph}>
              {citations.some((item) => item.sourceId === source.id)
                ? `[${citations.find((item) => item.sourceId === source.id)!.number}] ${source.label}`
                : source.label}
            </Text>
          ))
        ) : (
          <Text style={s.paragraph}>
            The original source labels were unavailable when this PDF was exported. Numbered
            references accompany the quoted evidence.
          </Text>
        )}
        <Text style={s.section} minPresenceAhead={90}>
          Document reference
        </Text>
        <Text style={s.paragraph}>
          {verified
            ? 'The source report’s local signature was verified before export.'
            : 'The source report’s local signature could not be verified before export.'}{' '}
          This PDF is a readable export of the source report; the PDF itself is not digitally
          signed.
        </Text>
        <Text style={s.reference}>Screening reference: {report.runId}</Text>
        <Text style={s.reference}>Patient reference: {report.patientId}</Text>
        <Text style={s.reference}>Source report fingerprint: {receipt.reportDigest}</Text>
      </Page>
    </Document>
  );
}
