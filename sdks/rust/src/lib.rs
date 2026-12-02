//! TrialTrust's read-only HTTP client and offline signed-report verification.

mod client;
mod report;
mod types;

pub use client::{Client, Error};
pub use report::verify_report_signature;
pub use types::*;
