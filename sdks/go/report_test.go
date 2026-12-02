package trialtrust

import (
	"bytes"
	"encoding/json"
	"os"
	"testing"
)

func TestVerifyReportSignature(t *testing.T) {
	data, err := os.ReadFile("testdata/signed-report.json")
	if err != nil {
		t.Fatal(err)
	}
	var envelope ReportEnvelope
	if err := json.Unmarshal(data, &envelope); err != nil {
		t.Fatal(err)
	}
	options := VerifyReportOptions{ExpectedKeyID: envelope.Receipt.KeyID}
	if !VerifyReportSignature(envelope, options) || !VerifyReportSignature(envelope, VerifyReportOptions{}) {
		t.Fatal("failed to verify the backend-generated signature")
	}
	if VerifyReportSignature(envelope, VerifyReportOptions{ExpectedKeyID: "other-key"}) {
		t.Fatal("accepted a different signing key")
	}

	tests := []struct {
		name   string
		change func(*ReportEnvelope)
	}{
		{"report", func(e *ReportEnvelope) { e.Report = bytes.Replace(e.Report, []byte("Asthma"), []byte("Changed"), 1) }},
		{"unknown field", func(e *ReportEnvelope) {
			e.Report = bytes.Replace(e.Report, []byte("futureFields"), []byte("otherField"), 1)
		}},
		{"receipt payment", func(e *ReportEnvelope) { e.Receipt.Payment = json.RawMessage("null") }},
		{"signature", func(e *ReportEnvelope) { e.Receipt.Signature = "bad" }},
		{"public key", func(e *ReportEnvelope) { e.Receipt.PublicKey += "\n" }},
		{"algorithm", func(e *ReportEnvelope) { e.Receipt.Algorithm = "other" }},
		{"invalid Unicode", func(e *ReportEnvelope) { e.Report = json.RawMessage(`{"version":"1","value":"\ud800"}`) }},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			modified := envelope
			tc.change(&modified)
			if VerifyReportSignature(modified, VerifyReportOptions{}) {
				t.Fatal("accepted tampered report envelope")
			}
		})
	}
}

func TestCanonicalJSON(t *testing.T) {
	for _, input := range []string{`{"t":"\ud800x"}`, `{"t":"\udc00"}`, `{"t":"\ud800\u0000"}`} {
		if _, err := canonicalJSON([]byte(input)); err == nil {
			t.Fatalf("accepted %s", input)
		}
	}
	canonical, err := canonicalJSON([]byte(`{"zero":-0,"text":"\\ud800","pair":"\ud83e\uddea"}`))
	if err != nil || string(canonical) != `{"pair":"🧪","text":"\\ud800","zero":0}` {
		t.Fatalf("canonical JSON: %s, %v", canonical, err)
	}
}
