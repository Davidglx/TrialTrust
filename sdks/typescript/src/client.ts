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

export class TrialTrustClient {
  readonly #baseUrl: string;
  readonly #token: string | undefined;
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

  async #get<T>(path: string, signal?: AbortSignal): Promise<T> {
    const headers = new Headers({ Accept: "application/json" });
    if (this.#token) headers.set("Authorization", `Bearer ${this.#token}`);
    const timeout = AbortSignal.timeout(30_000);
    const response = await this.#fetch(this.#baseUrl + path, {
      headers,
      credentials: this.#credentials,
      redirect: "error",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });

    const isJson = response.headers
      .get("content-type")
      ?.includes("application/json");
    if (!response.ok) {
      const error: unknown = isJson
        ? await response.json().catch(() => null)
        : null;
      const message =
        error &&
        typeof error === "object" &&
        "message" in error &&
        typeof error.message === "string"
          ? error.message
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
}
