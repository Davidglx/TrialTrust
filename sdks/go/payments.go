package trialtrust

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"regexp"
)

const (
	TestnetGenesisHash    = "4221332d34e1694168c2a0c0b3fd0f273809612cb13d000d5c2e00e85f50f796"
	TestnetPaymentNetwork = "ccd:4221332d34e1694168c2a0c0b3fd0f27"
)

var (
	paymentJobIDPattern = regexp.MustCompile(`(?i)^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$`)
	transactionPattern  = regexp.MustCompile(`^[0-9a-f]{64}$`)
	proofPattern        = regexp.MustCompile(`^[A-Za-z0-9+/=_-]+$`)
)

type WalletSignature map[string]map[string]string

type WalletChallenge struct {
	ID        string `json:"id"`
	Message   string `json:"message"`
	ExpiresAt int64  `json:"expiresAt"`
}

type WalletSession struct {
	Account   string `json:"account"`
	Network   string `json:"network"`
	ExpiresAt int64  `json:"expiresAt"`
}

type PaidScreeningAvailability struct {
	Available bool   `json:"available"`
	Reason    string `json:"reason,omitempty"`
}

// PaidScreeningInput requires either the selected registry IDs or a provided trial.
type PaidScreeningInput struct {
	PatientID string         `json:"patientId"`
	TrialIDs  []string       `json:"trialIds,omitempty"`
	Trial     *ProvidedTrial `json:"trial,omitempty"`
}

type PaymentOffer struct {
	Scheme            string `json:"scheme"`
	Network           string `json:"network"`
	Asset             string `json:"asset"`
	Amount            string `json:"amount"` // microCCD
	PayTo             string `json:"payTo"`
	MaxTimeoutSeconds int    `json:"maxTimeoutSeconds"`
	Extra             struct {
		FeePayer  string `json:"feePayer"`
		ExpiresAt int64  `json:"expiresAt"`
		Memo      string `json:"memo"`
	} `json:"extra"`
}

type PaymentQuote struct {
	X402Version int `json:"x402Version"`
	Resource    struct {
		URL         string `json:"url"`
		Description string `json:"description"`
		MimeType    string `json:"mimeType"`
	} `json:"resource"`
	Accepts []PaymentOffer `json:"accepts"`
}

type ScreeningStudy struct {
	ID    string `json:"id"`
	Title string `json:"title"`
}

type PaidScreeningJob struct {
	ID                   string            `json:"id"`
	Status               string            `json:"status"`
	ExpiresAt            int64             `json:"expiresAt"`
	Quote                *PaymentQuote     `json:"quote,omitempty"`
	Studies              []ScreeningStudy  `json:"studies,omitempty"`
	SponsoredTransaction string            `json:"sponsoredTransaction,omitempty"`
	Transaction          string            `json:"transaction,omitempty"`
	Payment              *ScreeningPayment `json:"payment,omitempty"`
	RunID                string            `json:"runId,omitempty"`
	RunStage             RunStage          `json:"runStage,omitempty"`
}

type SyntheticPatient struct {
	ID         string `json:"id"`
	Provenance string `json:"provenance"`
	CreatedAt  string `json:"createdAt"`
	Sources    []struct {
		ID    string `json:"id"`
		Label string `json:"label"`
		Text  string `json:"text"`
	} `json:"sources"`
}

// CreateWalletChallenge requests a Testnet sign-in message for the calling wallet.
func (c *Client) CreateWalletChallenge(ctx context.Context, account string) (WalletChallenge, error) {
	var result WalletChallenge
	err := c.request(ctx, "/auth/challenge", requestOptions{
		wallet: true, body: map[string]string{"account": account, "genesisHash": TestnetGenesisHash},
	}, &result)
	return result, err
}

// VerifyWalletChallenge exchanges a wallet signature for a session in this client's cookie jar.
func (c *Client) VerifyWalletChallenge(ctx context.Context, id string, signature WalletSignature) (WalletSession, error) {
	var result WalletSession
	err := c.request(ctx, "/auth/verify", requestOptions{wallet: true, body: struct {
		ID        string          `json:"id"`
		Signature WalletSignature `json:"signature"`
	}{id, signature}}, &result)
	return result, err
}

func (c *Client) CreateSyntheticPatient(ctx context.Context, text string) (SyntheticPatient, error) {
	var result SyntheticPatient
	err := c.request(ctx, "/patients", requestOptions{
		wallet: true, body: map[string]string{"provenance": "synthetic", "text": text},
	}, &result)
	return result, err
}

func (c *Client) GetPaidScreeningAvailability(ctx context.Context) (PaidScreeningAvailability, error) {
	var result PaidScreeningAvailability
	err := c.request(ctx, "/screening-payments/browser", requestOptions{wallet: true}, &result)
	return result, err
}

// QuotePaidScreening uses a caller-generated UUID. Retry with the same UUID and input.
func (c *Client) QuotePaidScreening(ctx context.Context, id string, input PaidScreeningInput) (PaidScreeningJob, error) {
	return c.screeningPayment(ctx, id, "", requestOptions{body: input, paymentJobID: id})
}

func (c *Client) GetPaidScreening(ctx context.Context, id string) (PaidScreeningJob, error) {
	return c.screeningPayment(ctx, id, "", requestOptions{})
}

func (c *Client) RefreshPaidScreening(ctx context.Context, id string) (PaidScreeningJob, error) {
	return c.screeningPayment(ctx, id, "/refresh", requestOptions{post: true})
}

// PreparePaidScreening obtains a sponsored transfer for the calling wallet to review.
func (c *Client) PreparePaidScreening(ctx context.Context, id string) (PaidScreeningJob, error) {
	return c.screeningPayment(ctx, id, "/browser", requestOptions{post: true})
}

// ConfirmPaidScreening verifies an already submitted transfer and starts the run when finalized.
func (c *Client) ConfirmPaidScreening(ctx context.Context, id, transaction string) (PaidScreeningJob, error) {
	if !transactionPattern.MatchString(transaction) {
		return PaidScreeningJob{}, errors.New("expected a lowercase Testnet transaction hash")
	}
	return c.screeningPayment(ctx, id, "/browser/confirm", requestOptions{body: map[string]string{"transaction": transaction}})
}

// SettlePaidScreening submits a caller-signed x402 proof. Pass an empty proof to resume settlement.
func (c *Client) SettlePaidScreening(ctx context.Context, id, proof string) (PaidScreeningJob, error) {
	if proof != "" && (len(proof) > 8192 || !proofPattern.MatchString(proof)) {
		return PaidScreeningJob{}, errors.New("expected an encoded x402 payment signature")
	}
	return c.screeningPayment(ctx, id, "/settle", requestOptions{post: true, paymentJobID: id, proof: proof})
}

func (c *Client) screeningPayment(ctx context.Context, id, suffix string, options requestOptions) (PaidScreeningJob, error) {
	if !paymentJobIDPattern.MatchString(id) {
		return PaidScreeningJob{}, errors.New("expected a payment job UUID")
	}
	options.wallet = true
	var job PaidScreeningJob
	err := c.request(ctx, "/screening-payments/"+id+suffix, options, &job)
	return job, err
}

func isPaymentJobResponse(data []byte, status int, id string) bool {
	if status != http.StatusPaymentRequired && status != http.StatusConflict {
		return false
	}
	var job PaidScreeningJob
	if err := json.Unmarshal(data, &job); err != nil || job.ID != id || job.ExpiresAt <= 0 {
		return false
	}
	return (status == http.StatusPaymentRequired && job.Status == "quoted" && job.Quote != nil) ||
		(status == http.StatusConflict && job.Status == "rejected")
}
