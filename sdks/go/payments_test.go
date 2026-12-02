package trialtrust

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"os"
	"reflect"
	"testing"
)

func TestPaidScreening(t *testing.T) {
	data, err := os.ReadFile("../testdata/paid-screening-flow.json")
	if err != nil {
		t.Fatal(err)
	}
	var fixture struct {
		ID, NextID, PatientID, Account, Transaction string
		Signature                                   WalletSignature
		Steps                                       []struct {
			Path, Method, Cookie, Proof string
			Body                        json.RawMessage
			Status                      int
			Response                    json.RawMessage
			Cookies                     []string
		}
	}
	if err := json.Unmarshal(data, &fixture); err != nil {
		t.Fatal(err)
	}
	count := 0
	transport := roundTripFunc(func(req *http.Request) (*http.Response, error) {
		if count >= len(fixture.Steps) {
			t.Fatal("unexpected request")
		}
		step := fixture.Steps[count]
		count++
		if req.URL.Path != step.Path || req.Method != step.Method ||
			req.Header.Get("Authorization") != "" ||
			req.Header.Get("Cookie") != step.Cookie ||
			req.Header.Get("Payment-Signature") != step.Proof {
			t.Fatalf("unexpected request for step %d: %s %s", count, req.Method, req.URL.Path)
		}
		if req.Method == http.MethodPost && req.Header.Get("Origin") != "https://example.test" {
			t.Fatal("missing request origin")
		}
		if step.Body != nil {
			var want, actual any
			raw, readErr := io.ReadAll(req.Body)
			if readErr != nil || json.Unmarshal(raw, &actual) != nil ||
				json.Unmarshal(step.Body, &want) != nil || !reflect.DeepEqual(actual, want) {
				t.Fatalf("wrong JSON body in step %d", count)
			}
		}
		response := testResponse(req, step.Status, "application/json", string(step.Response))
		for _, cookie := range step.Cookies {
			response.Header.Add("Set-Cookie", cookie)
		}
		return response, nil
	})
	client, err := NewClient(Options{
		BaseURL:    "https://example.test/api",
		Token:      "admin-token",
		HTTPClient: &http.Client{Transport: transport},
	})
	if err != nil {
		t.Fatal(err)
	}

	ctx := context.Background()
	challenge, err := client.CreateWalletChallenge(ctx, fixture.Account)
	if err != nil {
		t.Fatal(err)
	}
	if session, err := client.VerifyWalletChallenge(ctx, challenge.ID, fixture.Signature); err != nil || session.Network != "testnet" {
		t.Fatalf("verify: %v", err)
	}
	if patient, err := client.CreateSyntheticPatient(ctx, "Synthetic case"); err != nil || patient.ID != fixture.PatientID {
		t.Fatalf("patient: %v", err)
	}
	if availability, err := client.GetPaidScreeningAvailability(ctx); err != nil || !availability.Available {
		t.Fatalf("availability: %v", err)
	}
	input := PaidScreeningInput{PatientID: fixture.PatientID, TrialIDs: []string{"NCT12345678", "ISRCTN12345678"}}
	if job, err := client.QuotePaidScreening(ctx, fixture.ID, input); err != nil || job.Quote.Accepts[0].Amount != "10000" {
		t.Fatalf("quote: %v", err)
	}
	if job, err := client.GetPaidScreening(ctx, fixture.ID); err != nil || job.Status != "quoted" {
		t.Fatalf("read quote: %v", err)
	}
	if job, err := client.RefreshPaidScreening(ctx, fixture.ID); err != nil || job.ID != fixture.NextID {
		t.Fatalf("refresh quote: %v", err)
	}
	if job, err := client.PreparePaidScreening(ctx, fixture.ID); err != nil || job.SponsoredTransaction != "wallet-fixture" {
		t.Fatalf("prepare: %v", err)
	}
	if job, err := client.ConfirmPaidScreening(ctx, fixture.ID, fixture.Transaction); err != nil || job.RunID != "" {
		t.Fatalf("pending confirmation: %v", err)
	}
	if job, err := client.ConfirmPaidScreening(ctx, fixture.ID, fixture.Transaction); err != nil || job.RunID != fixture.ID {
		t.Fatalf("confirmation: %v", err)
	}
	if job, err := client.SettlePaidScreening(ctx, fixture.NextID, "e30="); err != nil || job.Status != "pending" {
		t.Fatalf("settle: %v", err)
	}
	if job, err := client.SettlePaidScreening(ctx, fixture.NextID, ""); err != nil || job.Status != "rejected" {
		t.Fatalf("resume rejected settlement: %v", err)
	}
	var apiError *APIError
	if _, err := client.QuotePaidScreening(ctx, fixture.ID, input); !errors.As(err, &apiError) ||
		apiError.StatusCode != 402 || apiError.Message != "Unrelated error" {
		t.Fatalf("expected unrelated 402 error, got %v", err)
	}
	if _, err := client.ConfirmPaidScreening(ctx, fixture.ID, "invalid"); err == nil {
		t.Fatal("expected invalid transaction error")
	}
	if _, err := client.SettlePaidScreening(ctx, fixture.ID, "invalid\nheader"); err == nil {
		t.Fatal("expected invalid proof error")
	}
	if count != len(fixture.Steps) {
		t.Fatalf("%d of %d expected requests", count, len(fixture.Steps))
	}
}
