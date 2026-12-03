// Package trialtrust connects to the TrialTrust HTTP API and verifies signed screening reports.
package trialtrust

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"mime"
	"net/http"
	"net/http/cookiejar"
	"net/url"
	"strconv"
	"strings"
	"time"
)

// Options configures a TrialTrust client. BaseURL includes the /api prefix.
type Options struct {
	BaseURL    string
	Token      string
	HTTPClient *http.Client
}

// Client is safe for concurrent requests. Use one client per wallet session.
type Client struct {
	baseURL string
	origin  string
	token   string
	http    *http.Client
}

// APIError reports a failed TrialTrust HTTP response and its status code.
type APIError struct {
	StatusCode int
	Message    string
}

func (e *APIError) Error() string {
	return fmt.Sprintf("TrialTrust HTTP %d: %s", e.StatusCode, e.Message)
}

// NewClient creates a client using the supplied server-side credentials.
func NewClient(options Options) (*Client, error) {
	base, err := url.Parse(options.BaseURL)
	if err != nil || base.Hostname() == "" ||
		(base.Scheme != "http" && base.Scheme != "https") ||
		base.User != nil || base.RawQuery != "" || base.ForceQuery ||
		base.Fragment != "" || strings.Contains(options.BaseURL, "#") {
		return nil, errors.New("base URL must be an absolute HTTP(S) API URL without credentials, query, or fragment")
	}
	var transport http.Client
	if options.HTTPClient != nil {
		transport = *options.HTTPClient
	}
	if transport.Jar == nil {
		transport.Jar, err = cookiejar.New(nil)
		if err != nil {
			return nil, err
		}
	}
	transport.CheckRedirect = func(_ *http.Request, _ []*http.Request) error {
		return http.ErrUseLastResponse
	}
	return &Client{
		baseURL: strings.TrimRight(base.String(), "/"),
		origin:  base.Scheme + "://" + base.Host,
		token:   strings.TrimSpace(options.Token),
		http:    &transport,
	}, nil
}

// SearchTrials returns a registry result page and any continuation token.
func (c *Client) SearchTrials(ctx context.Context, search TrialSearch) (TrialSearchResult, error) {
	pageSize := search.PageSize
	if pageSize == 0 {
		pageSize = 5
	}
	query := url.Values{"condition": {search.Condition}, "pageSize": {strconv.Itoa(pageSize)}}
	if search.Registry != "" {
		query.Set("registry", string(search.Registry))
	}
	if search.Location != "" {
		query.Set("location", search.Location)
	}
	if search.PageToken != "" {
		query.Set("pageToken", search.PageToken)
	}
	var result TrialSearchResult
	err := c.get(ctx, "/trials?"+query.Encode(), &result)
	return result, err
}

// GetTrial fetches one ClinicalTrials.gov or ISRCTN registry record by ID.
func (c *Client) GetTrial(ctx context.Context, id string) (TrialSnapshot, error) {
	path, err := resourcePath("/trials/", id)
	if err != nil {
		return TrialSnapshot{}, err
	}
	var trial TrialSnapshot
	err = c.get(ctx, path, &trial)
	return trial, err
}

// ListRuns returns the screening runs visible to the client's credentials.
func (c *Client) ListRuns(ctx context.Context) ([]RunSummary, error) {
	var result struct {
		Runs []RunSummary `json:"runs"`
	}
	err := c.get(ctx, "/runs", &result)
	return result.Runs, err
}

// GetRun fetches the current state of a screening run.
func (c *Client) GetRun(ctx context.Context, id string) (AgentRun, error) {
	path, err := resourcePath("/runs/", id)
	if err != nil {
		return AgentRun{}, err
	}
	var run AgentRun
	err = c.get(ctx, path, &run)
	return run, err
}

// GetReport fetches the report and signing receipt for a completed run.
func (c *Client) GetReport(ctx context.Context, id string) (ReportEnvelope, error) {
	path, err := resourcePath("/runs/", id)
	if err != nil {
		return ReportEnvelope{}, err
	}
	var envelope ReportEnvelope
	err = c.get(ctx, path+"/report", &envelope)
	return envelope, err
}

func resourcePath(prefix, id string) (string, error) {
	if strings.TrimSpace(id) == "" || id == "." || id == ".." {
		return "", errors.New("expected a trial or run identifier")
	}
	return prefix + url.PathEscape(id), nil
}

type requestOptions struct {
	post         bool
	body         any
	wallet       bool
	paymentJobID string
	proof        string
}

func (c *Client) get(ctx context.Context, path string, result any) error {
	return c.request(ctx, path, requestOptions{}, result)
}

func (c *Client) request(ctx context.Context, path string, options requestOptions, result any) error {
	ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()

	method := http.MethodGet
	var body io.Reader
	if options.post || options.body != nil {
		method = http.MethodPost
	}
	if options.body != nil {
		data, err := json.Marshal(options.body)
		if err != nil {
			return err
		}
		body = bytes.NewReader(data)
	}
	req, err := http.NewRequestWithContext(ctx, method, c.baseURL+path, body)
	if err != nil {
		return err
	}
	req.Header.Set("Accept", "application/json")
	if method == http.MethodPost {
		req.Header.Set("Origin", c.origin)
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if options.proof != "" {
		req.Header.Set("Payment-Signature", options.proof)
	}
	if c.token != "" && !options.wallet {
		req.Header.Set("Authorization", "Bearer "+c.token)
	}

	res, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()

	contentType, _, _ := mime.ParseMediaType(res.Header.Get("Content-Type"))
	isJSON := contentType == "application/json" || strings.HasSuffix(contentType, "+json")
	if res.StatusCode < 200 || res.StatusCode >= 300 {
		var body struct {
			Message string `json:"message"`
		}
		if isJSON {
			data, _ := io.ReadAll(io.LimitReader(res.Body, 16<<10))
			if options.paymentJobID != "" && isPaymentJobResponse(data, res.StatusCode, options.paymentJobID) {
				return json.Unmarshal(data, result)
			}
			_ = json.Unmarshal(data, &body)
		}
		if body.Message == "" {
			body.Message = "request failed"
		}
		return &APIError{StatusCode: res.StatusCode, Message: body.Message}
	}
	if !isJSON {
		return &APIError{StatusCode: http.StatusBadGateway, Message: "expected a JSON response"}
	}
	const maxResponseBytes = 32 << 20
	data, err := io.ReadAll(io.LimitReader(res.Body, maxResponseBytes+1))
	if err != nil {
		return err
	}
	if len(data) > maxResponseBytes {
		return &APIError{StatusCode: http.StatusBadGateway, Message: "JSON response exceeds 32 MiB"}
	}
	if err := json.Unmarshal(data, result); err != nil {
		return fmt.Errorf("decode TrialTrust response: %w", err)
	}
	return nil
}
