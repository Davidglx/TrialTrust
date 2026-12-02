use serde_json::{json, value::RawValue};
use std::{
    io::{BufRead, BufReader, Write},
    net::TcpListener,
    thread,
    time::Duration,
};
use trialtrust_sdk::{
    verify_report_signature, Client, Error, ReportEnvelope, RunStage, TrialRegistry, TrialSearch,
};

const SIGNED_REPORT: &str = include_str!("../../go/testdata/signed-report.json");

#[test]
fn verifies_the_same_backend_signed_fixture_as_go() {
    let envelope: ReportEnvelope = serde_json::from_str(SIGNED_REPORT).unwrap();
    assert!(verify_report_signature(&envelope, None));
    assert!(verify_report_signature(
        &envelope,
        Some(&envelope.receipt.key_id)
    ));
    assert!(!verify_report_signature(&envelope, Some("different-key")));

    let mut modified = envelope.clone();
    modified.report =
        RawValue::from_string(envelope.report.get().replace("Asthma", "Altered")).unwrap();
    assert!(!verify_report_signature(&modified, None));

    let mut modified = envelope.clone();
    modified.receipt.payment = None;
    assert!(!verify_report_signature(&modified, None));

    let mut modified = envelope.clone();
    modified.receipt.signature = "bad".into();
    assert!(!verify_report_signature(&modified, None));
}

#[test]
fn calls_the_api_with_the_expected_requests() {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let base = format!("http://{}/api/", listener.local_addr().unwrap());
    let trial = json!({
        "id": "ISRCTN12345678",
        "title": "Synthetic trial",
        "source": "isrctn",
        "conditions": [],
        "status": "RECRUITING",
        "eligibilityText": "",
        "criteria": [],
        "retrievedAt": "2026-12-02T00:00:00.000Z",
        "digest": "fixture-digest",
    });
    let run = json!({
        "id": "run-id",
        "stage": "completed",
        "createdAt": "2026-12-02T00:00:00.000Z",
        "updatedAt": "2026-12-02T00:00:00.000Z",
        "input": {"patientId": "synthetic-patient", "maxTrials": 1},
        "events": [],
    });
    let expected = [
        ("/api/trials?condition=diabetes+%26+sleep&pageSize=5&registry=isrctn&location=United+Kingdom&pageToken=next%2B%26%3D",
            "200 OK", json!({"trials":[trial.clone()],"nextPageToken":"another"}).to_string(), ""),
        ("/api/trials/ISRCTN12345678", "200 OK", trial.to_string(), ""),
        ("/api/runs", "200 OK", json!({"runs":[run.clone()]}).to_string(), ""),
        ("/api/runs/run-id", "200 OK", run.to_string(), ""),
        ("/api/runs/run-id/report", "200 OK", SIGNED_REPORT.into(), ""),
        ("/api/runs/a%2Fb", "404 Not Found", json!({"message":"Run not found"}).to_string(), ""),
        ("/api/trials/redirect", "302 Found", "{}".into(), "Location: /api/runs\r\n"),
    ];
    let server = thread::spawn(move || {
        for (path, status, body, extra) in expected {
            let (mut stream, _) = listener.accept().unwrap();
            stream
                .set_read_timeout(Some(Duration::from_secs(5)))
                .unwrap();
            let mut request = BufReader::new(&stream);
            let mut line = String::new();
            request.read_line(&mut line).unwrap();
            assert_eq!(line.trim_end(), format!("GET {path} HTTP/1.1"));
            let mut authorization = false;
            let mut accept = false;
            loop {
                line.clear();
                assert_ne!(request.read_line(&mut line).unwrap(), 0);
                if line == "\r\n" {
                    break;
                }
                authorization |= line.trim_end() == "authorization: Bearer fixture-token";
                accept |= line.trim_end() == "accept: application/json";
            }
            assert!(authorization && accept);
            write!(stream, "HTTP/1.1 {status}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n{extra}\r\n{body}", body.len()).unwrap();
        }
    });

    let client = Client::new(&base, Some("fixture-token")).unwrap();
    let page = client
        .search_trials(&TrialSearch {
            condition: "diabetes & sleep",
            registry: Some(TrialRegistry::Isrctn),
            location: Some("United Kingdom"),
            page_token: Some("next+&="),
            ..Default::default()
        })
        .unwrap();
    assert_eq!(page.next_page_token.as_deref(), Some("another"));
    assert_eq!(
        client.get_trial(&page.trials[0].id).unwrap().source,
        "isrctn"
    );
    let runs = client.list_runs().unwrap();
    let run = client.get_run(&runs[0].id).unwrap();
    assert_eq!(run.summary.stage, RunStage::Completed);
    assert!(verify_report_signature(
        &client.get_report(&run.summary.id).unwrap(),
        None
    ));
    assert!(
        matches!(client.get_run("a/b"), Err(Error::Api { status: 404, message }) if message == "Run not found")
    );
    assert!(matches!(
        client.get_trial("redirect"),
        Err(Error::Api { status: 302, .. })
    ));
    assert!(matches!(
        client.get_run(".."),
        Err(Error::InvalidIdentifier)
    ));
    server.join().unwrap();
}

#[test]
fn rejects_malformed_client_configuration() {
    for url in [
        "/api",
        "file:///api",
        "https://account@example.test/api",
        "https://example.test/api?token=x",
        "https://example.test/api#fragment",
    ] {
        assert!(matches!(Client::new(url, None), Err(Error::InvalidBaseUrl)));
    }
    assert!(matches!(
        Client::new("https://example.test/api", Some("invalid\nheader")),
        Err(Error::InvalidToken)
    ));
}
