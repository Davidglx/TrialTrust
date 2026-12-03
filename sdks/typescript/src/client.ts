import {
  TESTNET_GENESIS_HASH,
  type PaidScreeningAvailability,
  type PaidScreeningInput,
  type PaidScreeningJob,
  type SyntheticPatient,
  type WalletChallenge,
  type WalletSession,
  type WalletSignature,
} from "./payments.js";
import type {
  AgentRun,
  ReportEnvelope,
  RunSummary,
  TrialSearch,
  TrialSearchResult,
  TrialSnapshot,
} from "./types.js";

export interface TrialTrustClientOptions {
  /** API base, including the /api prefix. In browsers, a root-relative URL is allowed. */
  baseUrl: string;
  /** Administrative API token for trusted server-side clients. */
  token?: string;
  /** Defaults to same-origin so the browser can use an existing wallet session. */
  credentials?: RequestCredentials;
  fetch?: typeof globalThis.fetch;
}

export class TrialTrustApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "TrialTrustApiError";
  }
}

function pathSegment(id: string): string {
  if (id.trim() === "" || id === "." || id === "..") {
    throw new TypeError("Expected a trial or run identifier.");
  }
  return encodeURIComponent(id);
}

interface RequestOptions {
  signal?: AbortSignal;
  post?: boolean;
  body?: unknown;
  wallet?: boolean;
  paymentJobId?: string;
  proof?: string;
}

function paymentJobPath(id: string): string {
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    throw new TypeError("Expected a payment job UUID.");
  }
  return `/screening-payments/${id}`;
}

export class TrialTrustClient {
  readonly #baseUrl: string;
  readonly #token: string | undefined;
  readonly #origin: string;
  readonly #walletCookies = new Map<
    string,
    { value: string; expiresAt: number }
  >();
  readonly #credentials: RequestCredentials;
  readonly #fetch: typeof globalThis.fetch;

  constructor(options: TrialTrustClientOptions) {
    const url = new URL(options.baseUrl, globalThis.location?.origin);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    ) {
      throw new TypeError(
        "baseUrl must be an HTTP(S) API URL without credentials, query, or fragment.",
      );
    }
    this.#origin = url.origin;
    this.#baseUrl = url.href.replace(/\/+$/, "");
    this.#token = options.token?.trim();
    this.#credentials = options.credentials ?? "same-origin";
    this.#fetch = options.fetch ?? globalThis.fetch.bind(globalThis);
  }

  searchTrials(
    input: TrialSearch,
    signal?: AbortSignal,
  ): Promise<TrialSearchResult> {
    const query = new URLSearchParams({
      condition: input.condition,
      pageSize: String(input.pageSize ?? 5),
    });
    if (input.registry) query.set("registry", input.registry);
    if (input.location) query.set("location", input.location);
    if (input.pageToken) query.set("pageToken", input.pageToken);
    return this.#get(`/trials?${query}`, signal);
  }

  getTrial(id: string, signal?: AbortSignal): Promise<TrialSnapshot> {
    return this.#get(`/trials/${pathSegment(id)}`, signal);
  }

  async listRuns(signal?: AbortSignal): Promise<RunSummary[]> {
    return (await this.#get<{ runs: RunSummary[] }>("/runs", signal)).runs;
  }

  getRun(id: string, signal?: AbortSignal): Promise<AgentRun> {
    return this.#get(`/runs/${pathSegment(id)}`, signal);
  }

  getReport(id: string, signal?: AbortSignal): Promise<ReportEnvelope> {
    return this.#get(`/runs/${pathSegment(id)}/report`, signal);
  }

  /** Ask the calling wallet to sign the returned Testnet sign-in message. */
  createWalletChallenge(
    account: string,
    signal?: AbortSignal,
  ): Promise<WalletChallenge> {
    return this.#request("/auth/challenge", {
      signal,
      wallet: true,
      body: { account, genesisHash: TESTNET_GENESIS_HASH },
    });
  }

  verifyWalletChallenge(
    id: string,
    signature: WalletSignature,
    signal?: AbortSignal,
  ): Promise<WalletSession> {
    return this.#request("/auth/verify", {
      signal,
      wallet: true,
      body: { id, signature },
    });
  }

  createSyntheticPatient(
    text: string,
    signal?: AbortSignal,
  ): Promise<SyntheticPatient> {
    return this.#request("/patients", {
      signal,
      wallet: true,
      body: { provenance: "synthetic", text },
    });
  }

  getPaidScreeningAvailability(
    signal?: AbortSignal,
  ): Promise<PaidScreeningAvailability> {
    return this.#request("/screening-payments/browser", {
      signal,
      wallet: true,
    });
  }

  /** Reuse the same UUID and input when retrying a quote request. */
  quotePaidScreening(
    id: string,
    input: PaidScreeningInput,
    signal?: AbortSignal,
  ): Promise<PaidScreeningJob> {
    return this.#request(paymentJobPath(id), {
      signal,
      wallet: true,
      body: input,
      paymentJobId: id,
    });
  }

  getPaidScreening(
    id: string,
    signal?: AbortSignal,
  ): Promise<PaidScreeningJob> {
    return this.#request(paymentJobPath(id), { signal, wallet: true });
  }

  refreshPaidScreening(
    id: string,
    signal?: AbortSignal,
  ): Promise<PaidScreeningJob> {
    return this.#request(`${paymentJobPath(id)}/refresh`, {
      signal,
      wallet: true,
      post: true,
    });
  }

  /** Prepare a sponsored transfer for review and approval by the calling wallet. */
  preparePaidScreening(
    id: string,
    signal?: AbortSignal,
  ): Promise<PaidScreeningJob> {
    return this.#request(`${paymentJobPath(id)}/browser`, {
      signal,
      wallet: true,
      post: true,
    });
  }

  /** Confirm an already submitted wallet transaction. Reuse its hash while pending. */
  confirmPaidScreening(
    id: string,
    transaction: string,
    signal?: AbortSignal,
  ): Promise<PaidScreeningJob> {
    if (!/^[a-f0-9]{64}$/.test(transaction))
      throw new TypeError("Expected a lowercase Testnet transaction hash.");
    return this.#request(`${paymentJobPath(id)}/browser/confirm`, {
      signal,
      wallet: true,
      body: { transaction },
    });
  }

  /** Submit a caller-signed x402 PAYMENT-SIGNATURE or resume settlement without a proof. */
  settlePaidScreening(
    id: string,
    proof?: string,
    signal?: AbortSignal,
  ): Promise<PaidScreeningJob> {
    if (proof !== undefined && !/^[A-Za-z0-9+/=_-]{1,8192}$/.test(proof)) {
      throw new TypeError("Expected an encoded x402 payment signature.");
    }
    return this.#request(`${paymentJobPath(id)}/settle`, {
      signal,
      wallet: true,
      post: true,
      paymentJobId: id,
      proof,
    });
  }

  #get<T>(path: string, signal?: AbortSignal): Promise<T> {
    return this.#request(path, { signal });
  }

  async #request<T>(path: string, options: RequestOptions): Promise<T> {
    const headers = new Headers({ Accept: "application/json" });
    if (this.#token && !options.wallet)
      headers.set("Authorization", `Bearer ${this.#token}`);
    const isPost = options.post || options.body !== undefined;
    if (options.body !== undefined)
      headers.set("Content-Type", "application/json");
    if (options.proof) headers.set("Payment-Signature", options.proof);
    // Browsers attach Origin and HttpOnly cookies themselves.
    const manageCookies =
      typeof window === "undefined" && this.#credentials !== "omit";
    if (typeof window === "undefined" && isPost)
      headers.set("Origin", this.#origin);
    if (manageCookies && (!this.#token || options.wallet)) {
      const cookies = [...this.#walletCookies]
        .filter(([, cookie]) => cookie.expiresAt > Date.now())
        .map(([name, cookie]) => `${name}=${cookie.value}`);
      if (cookies.length) headers.set("Cookie", cookies.join("; "));
    }
    const timeout = AbortSignal.timeout(30_000);
    const response = await this.#fetch(this.#baseUrl + path, {
      method: isPost ? "POST" : "GET",
      headers,
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: this.#credentials,
      redirect: "error",
      signal: options.signal
        ? AbortSignal.any([options.signal, timeout])
        : timeout,
    });
    if (
      manageCookies &&
      (path === "/auth/challenge" || path === "/auth/verify")
    ) {
      this.#storeWalletCookies(response.headers.getSetCookie());
    }

    const isJson = response.headers
      .get("content-type")
      ?.includes("application/json");
    if (!response.ok) {
      const data: unknown = isJson
        ? await response.json().catch(() => null)
        : null;
      if (
        options.paymentJobId &&
        isPaymentJobResponse(data, response.status, options.paymentJobId)
      ) {
        return data as T;
      }
      const message =
        data &&
        typeof data === "object" &&
        "message" in data &&
        typeof data.message === "string"
          ? data.message
          : `TrialTrust returned HTTP ${response.status}.`;
      throw new TrialTrustApiError(response.status, message);
    }
    if (!isJson)
      throw new TrialTrustApiError(
        502,
        "TrialTrust returned a non-JSON response.",
      );
    return (await response.json()) as T;
  }

  #storeWalletCookies(headers: string[]): void {
    for (const header of headers) {
      const [pair, ...attributes] = header.split(";");
      const match = /^(tt_wallet_(?:challenge|session))=([0-9a-f]*)$/.exec(
        pair,
      );
      if (!match) continue;
      const [, name, value] = match;
      const maxAge = attributes.find((part) => /^\s*max-age=/i.test(part));
      const seconds = maxAge ? Number(maxAge.split("=")[1]) : 0;
      if (!value || !Number.isFinite(seconds) || seconds <= 0) {
        this.#walletCookies.delete(name);
      } else if (
        this.#origin.startsWith("https:") ||
        !attributes.some((part) => part.trim().toLowerCase() === "secure")
      ) {
        this.#walletCookies.set(name, {
          value,
          expiresAt: Date.now() + seconds * 1000,
        });
      }
    }
  }
}

function isPaymentJobResponse(
  value: unknown,
  status: number,
  id: string,
): boolean {
  if (
    !value ||
    typeof value !== "object" ||
    !("id" in value) ||
    value.id !== id ||
    !("status" in value) ||
    !("expiresAt" in value) ||
    typeof value.expiresAt !== "number"
  )
    return false;
  return (
    (status === 402 &&
      value.status === "quoted" &&
      "quote" in value &&
      Boolean(value.quote)) ||
    (status === 409 && value.status === "rejected")
  );
}
