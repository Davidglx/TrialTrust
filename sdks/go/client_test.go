package trialtrust

import (
	"context"
	"errors"
	"io"
	"net/http"
	"net/url"
	"reflect"
	"strings"
	"testing"
)

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(req *http.Request) (*http.Response, error) {
	return f(req)
}

func testResponse(req *http.Request, status int, mediaType, body string) *http.Response {
	return &http.Response{
		StatusCode: status,
		Header:     http.Header{"Content-Type": {mediaType}},
		Body:       io.NopCloser(strings.NewReader(body)),
		Request:    req,
	}
}

func TestClient(t *testing.T) {
	ctx := context.Background()
	var searchQueries []url.Values
	transport := roundTripFunc(func(req *http.Request) (*http.Response, error) {
		if req.Method != http.MethodGet || req.Header.Get("Accept") != "application/json" ||
			req.Header.Get("Authorization") != "Bearer fixture-token" {
			t.Fatalf("unexpected request: %s %s", req.Method, req.URL)
		}
		var body string
		switch req.URL.Path {
		case "/api/trials":
			searchQueries = append(searchQueries, req.URL.Query())
			body = `{"trials":[{"id":"ISRCTN12345678"}],"nextPageToken":"next+&="}`
		case "/api/trials/ISRCTN12345678":
			body = `{"id":"ISRCTN12345678","source":"isrctn"}`
		case "/api/runs":
			body = `{"runs":[{"id":"run-id","stage":"completed"}]}`
		case "/api/runs/run-id":
			body = `{"id":"run-id","stage":"completed","input":{"patientId":"patient-id","maxTrials":1}}`
		case "/api/runs/run-id/report":
			body = `{"report":{"version":"1","runId":"run-id","profile":{"ageYears":55.5},"future":"preserved"},"receipt":{"keyId":"test-key"}}`
		default:
			t.Fatalf("unexpected path: %s", req.URL.Path)
		}
		return testResponse(req, 200, "application/json; charset=utf-8", body), nil
	})
	client, err := NewClient(Options{
		BaseURL:    "https://example.test/api/",
		Token:      " fixture-token ",
		HTTPClient: &http.Client{Transport: transport},
	})
	if err != nil {
		t.Fatal(err)
	}

	search := TrialSearch{Condition: "diabetes & sleep", Registry: ISRCTN, Location: "United Kingdom"}
	page, err := client.SearchTrials(ctx, search)
	if err != nil || len(page.Trials) != 1 || page.NextPageToken == nil {
		t.Fatalf("search: %+v, %v", page, err)
	}
	search.PageToken, search.PageSize = *page.NextPageToken, 9
	if _, err = client.SearchTrials(ctx, search); err != nil {
		t.Fatal(err)
	}
	want := url.Values{"condition": {"diabetes & sleep"}, "registry": {"isrctn"}, "location": {"United Kingdom"}, "pageSize": {"5"}}
	if !reflect.DeepEqual(searchQueries[0], want) {
		t.Fatalf("first query: %v", searchQueries[0])
	}
	want.Set("pageToken", "next+&=")
	want.Set("pageSize", "9")
	if !reflect.DeepEqual(searchQueries[1], want) {
		t.Fatalf("next query: %v", searchQueries[1])
	}
	trial, err := client.GetTrial(ctx, page.Trials[0].ID)
	if err != nil || trial.Source != "isrctn" {
		t.Fatalf("trial: %+v, %v", trial, err)
	}
	runs, err := client.ListRuns(ctx)
	if err != nil || len(runs) != 1 || runs[0].Stage != RunCompleted {
		t.Fatalf("runs: %+v, %v", runs, err)
	}
	run, err := client.GetRun(ctx, runs[0].ID)
	if err != nil || run.Input.PatientID != "patient-id" {
		t.Fatalf("run: %+v, %v", run, err)
	}
	envelope, err := client.GetReport(ctx, run.ID)
	if err != nil || envelope.Receipt.KeyID != "test-key" || !strings.Contains(string(envelope.Report), `"future":"preserved"`) {
		t.Fatalf("report: %+v, %v", envelope, err)
	}
	report, err := envelope.DecodeReport()
	if err != nil || report.RunID != run.ID || report.Profile.AgeYears == nil || *report.Profile.AgeYears != 55.5 {
		t.Fatalf("decoded report: %+v, %v", report, err)
	}
}

func TestClientErrors(t *testing.T) {
	transport := roundTripFunc(func(req *http.Request) (*http.Response, error) {
		if err := req.Context().Err(); err != nil {
			return nil, err
		}
		switch req.URL.EscapedPath() {
		case "/api/runs/a%2Fb":
			return testResponse(req, 404, "application/json", `{"message":"Run not found"}`), nil
		case "/api/trials/redirect":
			res := testResponse(req, 302, "text/html", "")
			res.Header.Set("Location", "https://other.test/collect")
			return res, nil
		case "/api/runs":
			return testResponse(req, 200, "text/html", "<html>"), nil
		default:
			t.Fatalf("unexpected path: %s", req.URL)
			return nil, nil
		}
	})
	httpClient := &http.Client{Transport: transport}
	client, err := NewClient(Options{BaseURL: "https://example.test/api", HTTPClient: httpClient})
	if err != nil || httpClient.CheckRedirect != nil {
		t.Fatalf("client construction: %v", err)
	}
	ctx := context.Background()
	var httpError *APIError
	_, err = client.GetRun(ctx, "a/b")
	if !errors.As(err, &httpError) || httpError.StatusCode != 404 || httpError.Message != "Run not found" {
		t.Fatalf("expected API error, got %v", err)
	}
	_, err = client.GetTrial(ctx, "redirect")
	if !errors.As(err, &httpError) || httpError.StatusCode != 302 {
		t.Fatalf("expected redirect response error, got %v", err)
	}
	_, err = client.ListRuns(ctx)
	if !errors.As(err, &httpError) || httpError.StatusCode != 502 {
		t.Fatalf("expected non-JSON response error, got %v", err)
	}
	cancelled, cancel := context.WithCancel(ctx)
	cancel()
	if _, err = client.ListRuns(cancelled); !errors.Is(err, context.Canceled) {
		t.Fatalf("expected context cancellation, got %v", err)
	}
	for _, id := range []string{"", ".", ".."} {
		if _, err = client.GetReport(ctx, id); err == nil {
			t.Fatalf("expected invalid ID error for %q", id)
		}
	}
	for _, base := range []string{"/api", "file:///api", "https://user@example.test/api", "https://example.test/api?", "https://example.test/api#"} {
		if _, err = NewClient(Options{BaseURL: base}); err == nil {
			t.Fatalf("expected invalid base URL error for %q", base)
		}
	}
}
