use serde::Deserialize;
use serde_json::Value;
use std::{
    collections::BTreeMap,
    io::{BufRead, BufReader, Read, Write},
    net::TcpListener,
    thread,
    time::Duration,
};
use trialtrust_sdk::{Client, Error, PaidScreeningInput, PaymentStatus, WalletSignature};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Fixture {
    id: String,
    next_id: String,
    patient_id: String,
    account: String,
    transaction: String,
    signature: WalletSignature,
    steps: Vec<Step>,
}

#[derive(Deserialize)]
struct Step {
    path: String,
    method: String,
    body: Option<Value>,
    cookie: Option<String>,
    proof: Option<String>,
    status: u16,
    response: Value,
    #[serde(default)]
    cookies: Vec<String>,
}

#[test]
fn authenticates_a_wallet_and_handles_paid_screening() {
    let fixture: Fixture =
        serde_json::from_str(include_str!("../../testdata/paid-screening-flow.json")).unwrap();
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let origin = format!("http://{}", listener.local_addr().unwrap());
    let client = Client::new(&format!("{origin}/api"), Some("admin-token")).unwrap();

    let server = thread::spawn(move || {
        for step in fixture.steps {
            let (mut stream, _) = listener.accept().unwrap();
            stream
                .set_read_timeout(Some(Duration::from_secs(5)))
                .unwrap();
            let mut request = BufReader::new(&stream);
            let mut line = String::new();
            request.read_line(&mut line).unwrap();
            assert_eq!(
                line.trim_end(),
                format!("{} {} HTTP/1.1", step.method, step.path)
            );
            let mut headers = BTreeMap::new();
            loop {
                line.clear();
                assert_ne!(request.read_line(&mut line).unwrap(), 0);
                if line == "\r\n" {
                    break;
                }
                let (name, value) = line.trim_end().split_once(':').unwrap();
                headers.insert(name.to_ascii_lowercase(), value.trim().to_owned());
            }
            assert_eq!(headers.get("authorization"), None);
            assert_eq!(headers.get("cookie"), step.cookie.as_ref());
            assert_eq!(headers.get("payment-signature"), step.proof.as_ref());
            if step.method == "POST" {
                assert_eq!(headers.get("origin"), Some(&origin));
            }
            if let Some(expected) = step.body {
                let mut body = vec![0; headers["content-length"].parse().unwrap()];
                request.read_exact(&mut body).unwrap();
                assert_eq!(serde_json::from_slice::<Value>(&body).unwrap(), expected);
            }

            let body = step.response.to_string();
            write!(stream, "HTTP/1.1 {} Fixture\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n", step.status, body.len()).unwrap();
            for cookie in step.cookies {
                write!(stream, "Set-Cookie: {cookie}\r\n").unwrap();
            }
            write!(stream, "\r\n{body}").unwrap();
        }
    });

    let challenge = client.create_wallet_challenge(&fixture.account).unwrap();
    assert_eq!(
        client
            .verify_wallet_challenge(&challenge.id, &fixture.signature)
            .unwrap()
            .network,
        "testnet"
    );
    assert_eq!(
        client
            .create_synthetic_patient("Synthetic case")
            .unwrap()
            .id,
        fixture.patient_id
    );
    assert!(client.get_paid_screening_availability().unwrap().available);
    let input = PaidScreeningInput::Registry {
        patient_id: &fixture.patient_id,
        trial_ids: &["NCT12345678", "ISRCTN12345678"],
    };
    let quote = client
        .quote_paid_screening(&fixture.id, input.clone())
        .unwrap()
        .quote
        .unwrap();
    assert_eq!(quote.accepts[0].amount, "10000");
    assert_eq!(
        client.get_paid_screening(&fixture.id).unwrap().status,
        PaymentStatus::Quoted
    );
    assert_eq!(
        client.refresh_paid_screening(&fixture.id).unwrap().id,
        fixture.next_id
    );
    assert_eq!(
        client
            .prepare_paid_screening(&fixture.id)
            .unwrap()
            .sponsored_transaction
            .as_deref(),
        Some("wallet-fixture")
    );
    assert!(client
        .confirm_paid_screening(&fixture.id, &fixture.transaction)
        .unwrap()
        .run_id
        .is_none());
    assert_eq!(
        client
            .confirm_paid_screening(&fixture.id, &fixture.transaction)
            .unwrap()
            .run_id
            .as_deref(),
        Some(fixture.id.as_str())
    );
    assert_eq!(
        client
            .settle_paid_screening(&fixture.next_id, Some("e30="))
            .unwrap()
            .status,
        PaymentStatus::Pending
    );
    assert_eq!(
        client
            .settle_paid_screening(&fixture.next_id, None)
            .unwrap()
            .status,
        PaymentStatus::Rejected
    );
    assert!(
        matches!(client.quote_paid_screening(&fixture.id, input), Err(Error::Api {status: 402, message}) if message == "Unrelated error")
    );
    assert!(matches!(
        client.confirm_paid_screening(&fixture.id, "invalid"),
        Err(Error::InvalidPaymentTransaction)
    ));
    assert!(matches!(
        client.settle_paid_screening(&fixture.id, Some("invalid\nheader")),
        Err(Error::InvalidPaymentProof)
    ));
    server.join().unwrap();
}
