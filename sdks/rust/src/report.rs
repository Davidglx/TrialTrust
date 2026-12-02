use crate::ReportEnvelope;
use base64::{engine::general_purpose::STANDARD, Engine as _};
use ed25519_dalek::{pkcs8::DecodePublicKey, Signature, VerifyingKey};
use serde_json::Value;
use sha2::{Digest, Sha256};

/// Verify the backend's Ed25519 report digest and receipt payment fields.
/// Pass a key ID from a trusted source to authenticate the signer.
pub fn verify_report_signature(envelope: &ReportEnvelope, expected_key_id: Option<&str>) -> bool {
    let receipt = &envelope.receipt;
    if receipt.algorithm != "Ed25519" || expected_key_id.is_some_and(|key| receipt.key_id != key) {
        return false;
    }

    let Ok(report) = serde_json::from_str::<Value>(envelope.report.get()) else {
        return false;
    };
    if report.get("version").and_then(Value::as_str) != Some("1") {
        return false;
    }
    let payment = match &receipt.payment {
        Some(payment) => match serde_json::from_str(payment.get()) {
            Ok(payment) => payment,
            Err(_) => return false,
        },
        None => Value::Null,
    };
    let Ok(report_payment) =
        serde_json_canonicalizer::to_vec(report.get("payment").unwrap_or(&Value::Null))
    else {
        return false;
    };
    let Ok(receipt_payment) = serde_json_canonicalizer::to_vec(&payment) else {
        return false;
    };
    if report_payment != receipt_payment {
        return false;
    }
    let Ok(report_bytes) = serde_json_canonicalizer::to_vec(&report) else {
        return false;
    };
    let Ok(key_bytes) = serde_json_canonicalizer::to_vec(&receipt.public_key) else {
        return false;
    };
    if receipt.report_digest != digest(&report_bytes) || receipt.key_id != digest(&key_bytes) {
        return false;
    }
    let Ok(key) = VerifyingKey::from_public_key_pem(&receipt.public_key) else {
        return false;
    };
    let Ok(bytes) = STANDARD.decode(&receipt.signature) else {
        return false;
    };
    let Ok(signature) = Signature::from_slice(&bytes) else {
        return false;
    };
    key.verify_strict(receipt.report_digest.as_bytes(), &signature)
        .is_ok()
}

fn digest(bytes: &[u8]) -> String {
    format!("{:x}", Sha256::digest(bytes))
}
