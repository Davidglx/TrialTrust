use serde::{Deserialize, Serialize};
use serde_json::value::RawValue;
use std::collections::BTreeMap;

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
pub enum TrialRegistry {
    #[serde(rename = "clinicaltrials.gov")]
    ClinicalTrialsGov,
    #[serde(rename = "isrctn")]
    Isrctn,
}

impl TrialRegistry {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::ClinicalTrialsGov => "clinicaltrials.gov",
            Self::Isrctn => "isrctn",
        }
    }
}

#[derive(Clone, Copy, Debug, Default)]
pub struct TrialSearch<'a> {
    pub condition: &'a str,
    pub registry: Option<TrialRegistry>,
    pub location: Option<&'a str>,
    pub page_size: Option<u32>,
    pub page_token: Option<&'a str>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct TrialCriterion {
    pub id: String,
    pub kind: String,
    pub text: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TrialSnapshot {
    pub id: String,
    pub title: String,
    pub conditions: Vec<String>,
    pub status: String,
    pub eligibility_text: String,
    pub criteria: Vec<TrialCriterion>,
    pub source: String,
    pub source_url: Option<String>,
    pub retrieved_at: String,
    pub last_updated: Option<String>,
    pub digest: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TrialRetrieval {
    pub mode: String,
    pub corpus_digest: String,
    pub model_revisions: BTreeMap<String, String>,
    pub scope: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TrialSearchResult {
    pub trials: Vec<TrialSnapshot>,
    pub next_page_token: Option<String>,
    pub retrieval: Option<TrialRetrieval>,
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum RunStage {
    Queued,
    Intake,
    Discovery,
    Verification,
    Screening,
    Report,
    Completed,
    Failed,
    Cancelled,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct RunError {
    pub code: String,
    pub message: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RunSummary {
    pub id: String,
    pub stage: RunStage,
    pub created_at: String,
    pub updated_at: String,
    pub error: Option<RunError>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct RunEvent {
    pub sequence: u64,
    pub stage: RunStage,
    pub message: String,
    pub at: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProvidedTrial {
    pub id: String,
    pub title: String,
    pub conditions: Vec<String>,
    pub eligibility_text: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct RunSearch {
    pub conditions: Option<Vec<String>>,
    pub location: Option<String>,
    pub registry: Option<TrialRegistry>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RunInput {
    pub patient_id: String,
    pub max_trials: u32,
    pub search: Option<RunSearch>,
    pub trial_ids: Option<Vec<String>>,
    pub trials: Option<Vec<ProvidedTrial>>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentRun {
    #[serde(flatten)]
    pub summary: RunSummary,
    pub input: RunInput,
    pub registry_snapshots: Option<Vec<TrialSnapshot>>,
    pub events: Vec<RunEvent>,
    pub payment: Option<ScreeningPayment>,
    pub report: Option<Box<RawValue>>,
    pub receipt: Option<SignedReceipt>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScreeningPayment {
    pub scheme: String,
    pub network: String,
    pub asset: String,
    pub amount: String,
    pub payer: String,
    pub pay_to: String,
    pub transaction: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EvidenceReference {
    pub source_id: String,
    pub quote: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct PatientFact {
    pub label: String,
    pub value: String,
    pub evidence: Vec<EvidenceReference>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PatientProfile {
    pub conditions: Vec<String>,
    pub age_years: Option<f64>,
    pub facts: Vec<PatientFact>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Finding {
    pub criterion_id: String,
    pub status: String,
    pub explanation: String,
    pub evidence: Vec<EvidenceReference>,
    pub missing_information: Vec<String>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScreeningResult {
    pub trial_id: String,
    pub trial_digest: String,
    pub findings: Vec<Finding>,
    pub review_status: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelUsage {
    pub input_tokens: u64,
    pub output_tokens: u64,
    pub calls: u64,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentReport {
    pub version: String,
    pub run_id: String,
    pub patient_id: String,
    pub provenance: String,
    pub created_at: String,
    pub model: String,
    pub usage: ModelUsage,
    pub profile: PatientProfile,
    pub trials: Vec<TrialSnapshot>,
    pub results: Vec<ScreeningResult>,
    pub requires_human_review: bool,
    pub payment: Option<ScreeningPayment>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct ReportAnchor {
    pub network: String,
    pub publisher: String,
    pub transaction: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SignedReceipt {
    pub algorithm: String,
    pub report_digest: String,
    pub signature: String,
    pub public_key: String,
    pub key_id: String,
    pub anchoring: String,
    pub anchor: Option<ReportAnchor>,
    pub payment: Option<Box<RawValue>>,
}

/// Retains the original report JSON, including fields newer clients may know about.
#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct ReportEnvelope {
    pub report: Box<RawValue>,
    pub receipt: SignedReceipt,
}

impl ReportEnvelope {
    pub fn decode_report(&self) -> Result<AgentReport, serde_json::Error> {
        serde_json::from_str(self.report.get())
    }
}
