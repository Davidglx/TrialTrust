use crate::{client::RequestOptions, Client, Error, ProvidedTrial, RunStage, ScreeningPayment};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::collections::BTreeMap;

pub const TESTNET_GENESIS_HASH: &str =
    "4221332d34e1694168c2a0c0b3fd0f273809612cb13d000d5c2e00e85f50f796";
pub const TESTNET_PAYMENT_NETWORK: &str = "ccd:4221332d34e1694168c2a0c0b3fd0f27";

pub type WalletSignature = BTreeMap<String, BTreeMap<String, String>>;

#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WalletChallenge {
    pub id: String,
    pub message: String,
    pub expires_at: u64,
}

#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WalletSession {
    pub account: String,
    pub network: String,
    pub expires_at: u64,
}

#[derive(Clone, Debug, Deserialize)]
pub struct PaidScreeningAvailability {
    pub available: bool,
    pub reason: Option<String>,
}

#[derive(Clone, Debug, Serialize)]
#[serde(untagged, rename_all_fields = "camelCase")]
pub enum PaidScreeningInput<'a> {
    Registry {
        patient_id: &'a str,
        trial_ids: &'a [&'a str],
    },
    Provided {
        patient_id: &'a str,
        trial: &'a ProvidedTrial,
    },
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PaymentOfferExtra {
    pub fee_payer: String,
    pub expires_at: u64,
    pub memo: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PaymentOffer {
    pub scheme: String,
    pub network: String,
    pub asset: String,
    /// Amount in microCCD.
    pub amount: String,
    pub pay_to: String,
    pub max_timeout_seconds: u32,
    pub extra: PaymentOfferExtra,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PaymentResource {
    pub url: String,
    pub description: String,
    pub mime_type: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PaymentQuote {
    pub x402_version: u32,
    pub resource: PaymentResource,
    pub accepts: Vec<PaymentOffer>,
}

#[derive(Clone, Debug, Deserialize)]
pub struct ScreeningStudy {
    pub id: String,
    pub title: String,
}

#[derive(Clone, Copy, Debug, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum PaymentStatus {
    Quoted,
    Browser,
    Pending,
    Settled,
    Rejected,
}

#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PaidScreeningJob {
    pub id: String,
    pub status: PaymentStatus,
    pub expires_at: u64,
    pub quote: Option<PaymentQuote>,
    pub studies: Option<Vec<ScreeningStudy>>,
    pub sponsored_transaction: Option<String>,
    pub transaction: Option<String>,
    pub payment: Option<ScreeningPayment>,
    pub run_id: Option<String>,
    pub run_stage: Option<RunStage>,
}

#[derive(Clone, Debug, Deserialize)]
pub struct PatientSource {
    pub id: String,
    pub label: String,
    pub text: String,
}

#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyntheticPatient {
    pub id: String,
    pub provenance: String,
    pub created_at: String,
    pub sources: Vec<PatientSource>,
}

impl Client {
    /// Ask the calling wallet to sign the returned Testnet sign-in message.
    pub fn create_wallet_challenge(&self, account: &str) -> Result<WalletChallenge, Error> {
        self.request(
            self.endpoint(&["auth", "challenge"])?,
            RequestOptions {
                wallet: true,
                body: Some(serde_json::to_vec(
                    &json!({"account":account,"genesisHash":TESTNET_GENESIS_HASH}),
                )?),
                ..Default::default()
            },
        )
    }

    /// Exchange a signed challenge for a session in this client's cookie store.
    pub fn verify_wallet_challenge(
        &self,
        id: &str,
        signature: &WalletSignature,
    ) -> Result<WalletSession, Error> {
        self.request(
            self.endpoint(&["auth", "verify"])?,
            RequestOptions {
                wallet: true,
                body: Some(serde_json::to_vec(&json!({"id":id,"signature":signature}))?),
                ..Default::default()
            },
        )
    }

    pub fn create_synthetic_patient(&self, text: &str) -> Result<SyntheticPatient, Error> {
        self.request(
            self.endpoint(&["patients"])?,
            RequestOptions {
                wallet: true,
                body: Some(serde_json::to_vec(
                    &json!({"provenance":"synthetic","text":text}),
                )?),
                ..Default::default()
            },
        )
    }

    pub fn get_paid_screening_availability(&self) -> Result<PaidScreeningAvailability, Error> {
        self.request(
            self.endpoint(&["screening-payments", "browser"])?,
            RequestOptions {
                wallet: true,
                ..Default::default()
            },
        )
    }

    /// Reuse the same caller-generated UUID and input when retrying a quote.
    pub fn quote_paid_screening(
        &self,
        id: &str,
        input: PaidScreeningInput<'_>,
    ) -> Result<PaidScreeningJob, Error> {
        self.screening_payment(
            id,
            &[],
            RequestOptions {
                body: Some(serde_json::to_vec(&input)?),
                payment_job_id: Some(id),
                ..Default::default()
            },
        )
    }

    pub fn get_paid_screening(&self, id: &str) -> Result<PaidScreeningJob, Error> {
        self.screening_payment(id, &[], RequestOptions::default())
    }

    pub fn refresh_paid_screening(&self, id: &str) -> Result<PaidScreeningJob, Error> {
        self.screening_payment(
            id,
            &["refresh"],
            RequestOptions {
                post: true,
                ..Default::default()
            },
        )
    }

    /// Prepare a sponsored transfer for the calling wallet to review and approve.
    pub fn prepare_paid_screening(&self, id: &str) -> Result<PaidScreeningJob, Error> {
        self.screening_payment(
            id,
            &["browser"],
            RequestOptions {
                post: true,
                ..Default::default()
            },
        )
    }

    /// Confirm an already submitted wallet transaction. Retry with the same hash.
    pub fn confirm_paid_screening(
        &self,
        id: &str,
        transaction: &str,
    ) -> Result<PaidScreeningJob, Error> {
        if transaction.len() != 64 || !transaction.bytes().all(is_lower_hex) {
            return Err(Error::InvalidPaymentTransaction);
        }
        self.screening_payment(
            id,
            &["browser", "confirm"],
            RequestOptions {
                body: Some(serde_json::to_vec(&json!({"transaction":transaction}))?),
                ..Default::default()
            },
        )
    }

    /// Submit a caller-signed x402 proof. Pass None to resume settlement.
    pub fn settle_paid_screening(
        &self,
        id: &str,
        proof: Option<&str>,
    ) -> Result<PaidScreeningJob, Error> {
        if proof.is_some_and(|proof| {
            proof.is_empty()
                || proof.len() > 8192
                || !proof
                    .bytes()
                    .all(|byte| byte.is_ascii_alphanumeric() || b"+/=_-".contains(&byte))
        }) {
            return Err(Error::InvalidPaymentProof);
        }
        self.screening_payment(
            id,
            &["settle"],
            RequestOptions {
                post: true,
                payment_job_id: Some(id),
                proof,
                ..Default::default()
            },
        )
    }

    fn screening_payment(
        &self,
        id: &str,
        suffix: &[&str],
        mut options: RequestOptions<'_>,
    ) -> Result<PaidScreeningJob, Error> {
        if id.len() != 36
            || !id.bytes().enumerate().all(|(index, byte)| {
                if [8, 13, 18, 23].contains(&index) {
                    byte == b'-'
                } else {
                    byte.is_ascii_hexdigit()
                }
            })
        {
            return Err(Error::InvalidIdentifier);
        }
        let mut path = vec!["screening-payments", id];
        path.extend_from_slice(suffix);
        options.wallet = true;
        self.request(self.endpoint(&path)?, options)
    }
}

pub(crate) fn is_payment_job_response(body: &[u8], status: u16, id: &str) -> bool {
    if !matches!(status, 402 | 409) {
        return false;
    }
    let Ok(job) = serde_json::from_slice::<PaidScreeningJob>(body) else {
        return false;
    };
    job.id == id
        && job.expires_at > 0
        && match (status, job.status) {
            (402, PaymentStatus::Quoted) => job.quote.is_some(),
            (409, PaymentStatus::Rejected) => true,
            _ => false,
        }
}

fn is_lower_hex(byte: u8) -> bool {
    byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte)
}
