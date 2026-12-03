//! TrialTrust's HTTP client and offline signed-report verification.

mod client;
mod payments;
mod report;
mod types;

pub use client::{Client, Error};
pub use payments::*;
pub use report::verify_report_signature;
pub use types::*;
