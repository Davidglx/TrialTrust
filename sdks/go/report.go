package trialtrust

import (
	"bytes"
	"crypto/ed25519"
	"crypto/sha256"
	"crypto/x509"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"encoding/pem"
	"strings"
)

// VerifyReportOptions configures report verification. Set ExpectedKeyID to a
// signing key ID obtained from a trusted source to authenticate the signer.
type VerifyReportOptions struct {
	ExpectedKeyID string
}

// VerifyReportSignature checks the signed report and its receipt payment fields.
// Without an expected key ID it verifies integrity against the receipt's key.
func VerifyReportSignature(envelope ReportEnvelope, options VerifyReportOptions) bool {
	receipt := envelope.Receipt
	if receipt.Algorithm != "Ed25519" ||
		(options.ExpectedKeyID != "" && receipt.KeyID != options.ExpectedKeyID) {
		return false
	}

	canonicalReport, err := canonicalJSON(envelope.Report)
	if err != nil || digest(canonicalReport) != receipt.ReportDigest {
		return false
	}
	var fields map[string]json.RawMessage
	if err := json.Unmarshal(canonicalReport, &fields); err != nil || string(fields["version"]) != `"1"` {
		return false
	}

	signedPayment, err := canonicalPayment(fields["payment"])
	if err != nil {
		return false
	}
	receiptPayment, err := canonicalPayment(receipt.Payment)
	if err != nil || !bytes.Equal(signedPayment, receiptPayment) {
		return false
	}

	keyBlock, rest := pem.Decode([]byte(receipt.PublicKey))
	if keyBlock == nil || keyBlock.Type != "PUBLIC KEY" || len(bytes.TrimSpace(rest)) != 0 ||
		!strings.HasPrefix(receipt.PublicKey, "-----BEGIN PUBLIC KEY-----") {
		return false
	}
	// The key ID hashes the JSON string containing the original PEM, newlines included.
	var keyJSON strings.Builder
	writeJSONString(&keyJSON, receipt.PublicKey)
	if digest([]byte(keyJSON.String())) != receipt.KeyID {
		return false
	}
	key, err := x509.ParsePKIXPublicKey(keyBlock.Bytes)
	publicKey, ok := key.(ed25519.PublicKey)
	if err != nil || !ok {
		return false
	}
	signature, err := base64.StdEncoding.DecodeString(receipt.Signature)
	return err == nil && ed25519.Verify(publicKey, []byte(receipt.ReportDigest), signature)
}

func canonicalPayment(value json.RawMessage) ([]byte, error) {
	value = bytes.TrimSpace(value)
	if len(value) == 0 || bytes.Equal(value, []byte("null")) {
		return []byte("null"), nil
	}
	return canonicalJSON(value)
}

func digest(value []byte) string {
	sum := sha256.Sum256(value)
	return hex.EncodeToString(sum[:])
}
