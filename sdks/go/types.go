package trialtrust

import "encoding/json"

// TrialRegistry is a public study registry supported by TrialTrust.
type TrialRegistry string

const (
	ClinicalTrialsGov TrialRegistry = "clinicaltrials.gov"
	ISRCTN            TrialRegistry = "isrctn"
)

type TrialSearch struct {
	Condition string
	Registry  TrialRegistry
	Location  string
	PageSize  int
	PageToken string
}

type TrialCriterion struct {
	ID   string `json:"id"`
	Kind string `json:"kind"`
	Text string `json:"text"`
}

type TrialSnapshot struct {
	ID              string           `json:"id"`
	Title           string           `json:"title"`
	Conditions      []string         `json:"conditions"`
	Status          string           `json:"status"`
	EligibilityText string           `json:"eligibilityText"`
	Criteria        []TrialCriterion `json:"criteria"`
	Source          string           `json:"source"`
	SourceURL       *string          `json:"sourceUrl"`
	RetrievedAt     string           `json:"retrievedAt"`
	LastUpdated     *string          `json:"lastUpdated"`
	Digest          string           `json:"digest"`
}

type TrialRetrieval struct {
	Mode           string            `json:"mode"`
	CorpusDigest   string            `json:"corpusDigest"`
	ModelRevisions map[string]string `json:"modelRevisions"`
	Scope          string            `json:"scope"`
}

type TrialSearchResult struct {
	Trials        []TrialSnapshot `json:"trials"`
	NextPageToken *string         `json:"nextPageToken"`
	Retrieval     *TrialRetrieval `json:"retrieval,omitempty"`
}

type ProvidedTrial struct {
	ID              string   `json:"id"`
	Title           string   `json:"title"`
	Conditions      []string `json:"conditions"`
	EligibilityText string   `json:"eligibilityText"`
}

type RunStage string

const (
	RunCompleted RunStage = "completed"
	RunFailed    RunStage = "failed"
	RunCancelled RunStage = "cancelled"
)

type RunSearch struct {
	Conditions []string      `json:"conditions,omitempty"`
	Location   string        `json:"location,omitempty"`
	Registry   TrialRegistry `json:"registry,omitempty"`
}

type RunInput struct {
	PatientID string          `json:"patientId"`
	MaxTrials int             `json:"maxTrials"`
	Search    *RunSearch      `json:"search,omitempty"`
	TrialIDs  []string        `json:"trialIds,omitempty"`
	Trials    []ProvidedTrial `json:"trials,omitempty"`
}

type RunEvent struct {
	Sequence int      `json:"sequence"`
	Stage    RunStage `json:"stage"`
	Message  string   `json:"message"`
	At       string   `json:"at"`
}

type RunError struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

type RunSummary struct {
	ID        string    `json:"id"`
	Stage     RunStage  `json:"stage"`
	CreatedAt string    `json:"createdAt"`
	UpdatedAt string    `json:"updatedAt"`
	Error     *RunError `json:"error"`
}

type AgentRun struct {
	RunSummary
	Input             RunInput          `json:"input"`
	RegistrySnapshots []TrialSnapshot   `json:"registrySnapshots,omitempty"`
	Events            []RunEvent        `json:"events"`
	Payment           *ScreeningPayment `json:"payment,omitempty"`
	Report            json.RawMessage   `json:"report"`
	Receipt           *SignedReceipt    `json:"receipt"`
}

type ScreeningPayment struct {
	Scheme      string `json:"scheme"`
	Network     string `json:"network"`
	Asset       string `json:"asset"`
	Amount      string `json:"amount"`
	Payer       string `json:"payer"`
	PayTo       string `json:"payTo"`
	Transaction string `json:"transaction"`
}

type EvidenceReference struct {
	SourceID string `json:"sourceId"`
	Quote    string `json:"quote"`
}

type PatientFact struct {
	Label    string              `json:"label"`
	Value    string              `json:"value"`
	Evidence []EvidenceReference `json:"evidence"`
}

type PatientProfile struct {
	Conditions []string      `json:"conditions"`
	AgeYears   *float64      `json:"ageYears"`
	Facts      []PatientFact `json:"facts"`
}

type Finding struct {
	CriterionID        string              `json:"criterionId"`
	Status             string              `json:"status"`
	Explanation        string              `json:"explanation"`
	Evidence           []EvidenceReference `json:"evidence"`
	MissingInformation []string            `json:"missingInformation"`
}

type ScreeningResult struct {
	TrialID      string    `json:"trialId"`
	TrialDigest  string    `json:"trialDigest"`
	Findings     []Finding `json:"findings"`
	ReviewStatus string    `json:"reviewStatus"`
}

type ModelUsage struct {
	InputTokens  int `json:"inputTokens"`
	OutputTokens int `json:"outputTokens"`
	Calls        int `json:"calls"`
}

type AgentReport struct {
	Version             string            `json:"version"`
	RunID               string            `json:"runId"`
	PatientID           string            `json:"patientId"`
	Provenance          string            `json:"provenance"`
	CreatedAt           string            `json:"createdAt"`
	Model               string            `json:"model"`
	Usage               ModelUsage        `json:"usage"`
	Profile             PatientProfile    `json:"profile"`
	Trials              []TrialSnapshot   `json:"trials"`
	Results             []ScreeningResult `json:"results"`
	RequiresHumanReview bool              `json:"requiresHumanReview"`
	Payment             *ScreeningPayment `json:"payment,omitempty"`
}

type ReportAnchor struct {
	Network     string `json:"network"`
	Publisher   string `json:"publisher"`
	Transaction string `json:"transaction"`
}

type SignedReceipt struct {
	Algorithm    string          `json:"algorithm"`
	ReportDigest string          `json:"reportDigest"`
	Signature    string          `json:"signature"`
	PublicKey    string          `json:"publicKey"`
	KeyID        string          `json:"keyId"`
	Anchoring    string          `json:"anchoring"`
	Anchor       *ReportAnchor   `json:"anchor,omitempty"`
	Payment      json.RawMessage `json:"payment"`
}

// ReportEnvelope preserves the signed JSON, including any fields added by the server.
type ReportEnvelope struct {
	Report  json.RawMessage `json:"report"`
	Receipt SignedReceipt   `json:"receipt"`
}

// DecodeReport reads the typed report while leaving the signed JSON intact.
func (e ReportEnvelope) DecodeReport() (AgentReport, error) {
	var report AgentReport
	err := json.Unmarshal(e.Report, &report)
	return report, err
}
