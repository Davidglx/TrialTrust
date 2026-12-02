use crate::payments::is_payment_job_response;
use crate::{AgentRun, ReportEnvelope, RunSummary, TrialSearch, TrialSearchResult, TrialSnapshot};
use reqwest::{blocking, header, redirect, Method, Url};
use serde::{de::DeserializeOwned, Deserialize};
use std::{
    io::{self, Read},
    time::Duration,
};

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error(
        "base URL must be an absolute HTTP(S) API URL without credentials, query, or fragment"
    )]
    InvalidBaseUrl,
    #[error("expected a trial or run identifier")]
    InvalidIdentifier,
    #[error("expected a lowercase Testnet transaction hash")]
    InvalidPaymentTransaction,
    #[error("expected an encoded x402 payment signature")]
    InvalidPaymentProof,
    #[error("invalid API authorization token")]
    InvalidToken,
    #[error("TrialTrust HTTP {status}: {message}")]
    Api { status: u16, message: String },
    #[error("TrialTrust returned a non-JSON response")]
    UnexpectedContentType,
    #[error("TrialTrust response exceeds 32 MiB")]
    ResponseTooLarge,
    #[error("TrialTrust request failed: {0}")]
    Http(#[from] reqwest::Error),
    #[error("could not read TrialTrust response: {0}")]
    Read(#[from] io::Error),
    #[error("could not decode TrialTrust response: {0}")]
    Json(#[from] serde_json::Error),
}

#[derive(Default)]
pub(crate) struct RequestOptions<'a> {
    pub post: bool,
    pub body: Option<Vec<u8>>,
    pub wallet: bool,
    pub payment_job_id: Option<&'a str>,
    pub proof: Option<&'a str>,
}

/// A reusable blocking client. Create it outside an async runtime.
#[derive(Clone)]
pub struct Client {
    base_url: Url,
    http: blocking::Client,
    authorization: Option<header::HeaderValue>,
}

impl Client {
    /// Connect to an API base URL ending in /api. Keep administrative tokens server-side.
    pub fn new(base_url: &str, token: Option<&str>) -> Result<Self, Error> {
        let base_url = Url::parse(base_url).map_err(|_| Error::InvalidBaseUrl)?;
        if !matches!(base_url.scheme(), "http" | "https")
            || !base_url.has_host()
            || !base_url.username().is_empty()
            || base_url.password().is_some()
            || base_url.query().is_some()
            || base_url.fragment().is_some()
        {
            return Err(Error::InvalidBaseUrl);
        }
        let authorization = token
            .map(str::trim)
            .filter(|token| !token.is_empty())
            .map(|token| {
                let mut value = header::HeaderValue::from_str(&format!("Bearer {token}"))
                    .map_err(|_| Error::InvalidToken)?;
                value.set_sensitive(true);
                Ok::<_, Error>(value)
            })
            .transpose()?;
        let http = blocking::Client::builder()
            .cookie_store(true)
            .timeout(Duration::from_secs(30))
            .redirect(redirect::Policy::none())
            .build()?;
        Ok(Self {
            base_url,
            http,
            authorization,
        })
    }

    pub fn search_trials(&self, search: &TrialSearch<'_>) -> Result<TrialSearchResult, Error> {
        let mut url = self.endpoint(&["trials"])?;
        {
            let mut query = url.query_pairs_mut();
            query.append_pair("condition", search.condition);
            query.append_pair("pageSize", &search.page_size.unwrap_or(5).to_string());
            if let Some(registry) = search.registry {
                query.append_pair("registry", registry.as_str());
            }
            if let Some(location) = search.location.filter(|value| !value.is_empty()) {
                query.append_pair("location", location);
            }
            if let Some(token) = search.page_token.filter(|value| !value.is_empty()) {
                query.append_pair("pageToken", token);
            }
        }
        self.get(url)
    }

    pub fn get_trial(&self, id: &str) -> Result<TrialSnapshot, Error> {
        self.get(self.endpoint(&["trials", resource_id(id)?])?)
    }

    pub fn list_runs(&self) -> Result<Vec<RunSummary>, Error> {
        #[derive(Deserialize)]
        struct Runs {
            runs: Vec<RunSummary>,
        }
        Ok(self.get::<Runs>(self.endpoint(&["runs"])?)?.runs)
    }

    pub fn get_run(&self, id: &str) -> Result<AgentRun, Error> {
        self.get(self.endpoint(&["runs", resource_id(id)?])?)
    }

    pub fn get_report(&self, id: &str) -> Result<ReportEnvelope, Error> {
        self.get(self.endpoint(&["runs", resource_id(id)?, "report"])?)
    }

    pub(crate) fn endpoint(&self, path: &[&str]) -> Result<Url, Error> {
        let mut url = self.base_url.clone();
        url.path_segments_mut()
            .map_err(|_| Error::InvalidBaseUrl)?
            .pop_if_empty()
            .extend(path.iter().copied());
        Ok(url)
    }

    fn get<T: DeserializeOwned>(&self, url: Url) -> Result<T, Error> {
        self.request(url, RequestOptions::default())
    }

    pub(crate) fn request<T: DeserializeOwned>(
        &self,
        url: Url,
        options: RequestOptions<'_>,
    ) -> Result<T, Error> {
        let method = if options.post || options.body.is_some() {
            Method::POST
        } else {
            Method::GET
        };
        let is_post = method == Method::POST;
        let mut request = self
            .http
            .request(method, url)
            .header(header::ACCEPT, "application/json");
        if is_post {
            request = request.header(header::ORIGIN, self.base_url.origin().ascii_serialization());
        }
        if let Some(body) = options.body {
            request = request
                .header(header::CONTENT_TYPE, "application/json")
                .body(body);
        }
        if let Some(proof) = options.proof {
            let mut value =
                header::HeaderValue::from_str(proof).map_err(|_| Error::InvalidPaymentProof)?;
            value.set_sensitive(true);
            request = request.header("Payment-Signature", value);
        }
        if let Some(authorization) = self.authorization.as_ref().filter(|_| !options.wallet) {
            request = request.header(header::AUTHORIZATION, authorization);
        }
        let response = request.send()?;
        let status = response.status();
        let content_type = response
            .headers()
            .get(header::CONTENT_TYPE)
            .and_then(|value| value.to_str().ok())
            .unwrap_or_default()
            .split(';')
            .next()
            .unwrap_or_default()
            .trim()
            .to_ascii_lowercase();
        let is_json = content_type == "application/json" || content_type.ends_with("+json");
        if !status.is_success() {
            #[derive(Deserialize)]
            struct Message {
                message: String,
            }
            let mut body = Vec::new();
            if is_json {
                let _ = response.take(16 << 10).read_to_end(&mut body);
            }
            if is_json
                && options
                    .payment_job_id
                    .is_some_and(|id| is_payment_job_response(&body, status.as_u16(), id))
            {
                return Ok(serde_json::from_slice(&body)?);
            }
            let message = if is_json {
                serde_json::from_slice::<Message>(&body)
                    .ok()
                    .map(|body| body.message)
                    .filter(|message| !message.is_empty())
            } else {
                None
            };
            return Err(Error::Api {
                status: status.as_u16(),
                message: message.unwrap_or_else(|| "request failed".into()),
            });
        }
        if !is_json {
            return Err(Error::UnexpectedContentType);
        }
        const MAX_BODY: u64 = 32 << 20;
        let mut body = Vec::new();
        response.take(MAX_BODY + 1).read_to_end(&mut body)?;
        if body.len() as u64 > MAX_BODY {
            return Err(Error::ResponseTooLarge);
        }
        Ok(serde_json::from_slice(&body)?)
    }
}

fn resource_id(id: &str) -> Result<&str, Error> {
    if id.trim().is_empty() || matches!(id, "." | "..") {
        return Err(Error::InvalidIdentifier);
    }
    Ok(id)
}
