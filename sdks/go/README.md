# TrialTrust Go SDK

Search ClinicalTrials.gov and ISRCTN, look up a trial, read screening runs, and verify signed reports from Go 1.23 or later. The SDK uses the Go standard library.

[TrialTrust overview](../../README.md) · [All SDKs](../README.md)

![SDK sketch. The client calls the shared TrialTrust HTTP API for studies, runs, and signed reports.](../../docs/assets/sdk-sketch.svg)

## Install

```sh
go get github.com/Davidglx/TrialTrust/sdks/go@main
```

For a local checkout, use a `replace` directive targeting `sdks/go` in your application's `go.mod`.

## Search and verify a report

Use your TrialTrust API URL, including the `/api` prefix. Set `TRIALTRUST_SIGNING_KEY_ID` from a trusted source when verifying a report. Use the API token only from trusted server-side code.

```go
package main

import (
	"context"
	"fmt"
	"log"
	"os"

	trialtrust "github.com/Davidglx/TrialTrust/sdks/go"
)

func main() {
	ctx := context.Background()
	client, err := trialtrust.NewClient(trialtrust.Options{
		BaseURL: "http://localhost:4180/api",
		Token:   os.Getenv("TRIALTRUST_API_TOKEN"),
	})
	if err != nil {
		log.Fatal(err)
	}

	page, err := client.SearchTrials(ctx, trialtrust.TrialSearch{
		Registry:  trialtrust.ISRCTN,
		Condition: "type 2 diabetes",
	})
	if err != nil {
		log.Fatal(err)
	}
	for _, study := range page.Trials {
		fmt.Println(study.ID, study.Title)
	}

	runs, err := client.ListRuns(ctx)
	if err != nil {
		log.Fatal(err)
	}
	for _, run := range runs {
		if run.Stage != trialtrust.RunCompleted {
			continue
		}
		envelope, err := client.GetReport(ctx, run.ID)
		if err != nil {
			log.Fatal(err)
		}
		keyID := os.Getenv("TRIALTRUST_SIGNING_KEY_ID")
		if keyID == "" || !trialtrust.VerifyReportSignature(envelope, trialtrust.VerifyReportOptions{
			ExpectedKeyID: keyID,
		}) {
			log.Fatal("TrialTrust report verification failed")
		}
		report, err := envelope.DecodeReport()
		if err != nil {
			log.Fatal(err)
		}
		fmt.Printf("%d studies in the signed report\n", len(report.Results))
		break
	}
}
```

Use `GetTrial` for an individual study and `GetRun` to poll run status. For pagination, pass the returned `NextPageToken` as `PageToken` with the original search parameters. ISRCTN returns one page. Requests support context cancellation and use a 30-second timeout. Use `errors.As` with `*trialtrust.APIError` to read HTTP status codes and messages.

`GetReport` keeps the signed report JSON intact, including fields absent from the SDK's typed model. Pass the envelope to `VerifyReportSignature` and use `DecodeReport` to read the typed fields. The verifier checks the digest, signature, signing key ID, and payment fields. An expected key ID authenticates the signer against a trusted identity. The receipt also exposes the recorded anchor status and transaction.


## Paid screening

See the [paid screening guide](https://github.com/Davidglx/TrialTrust/blob/main/sdks/paid-screening.md) to sign in with a Testnet wallet, quote and pay for selected studies, and get the run ID.

## Tests

```sh
go test ./...
```

## License

[MIT License](LICENSE).
