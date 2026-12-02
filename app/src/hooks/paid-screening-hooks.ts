import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import {
  approvePaidScreening,
  paidScreeningApi,
  paymentHashPattern,
  type PaidScreeningAvailability,
  type PaidScreeningJob,
} from '../helpers/paid-screening-helpers';
import type { RunInput } from '../types/api-run';

export function usePaidScreening(account?: string) {
  const [available, setAvailable] = useState(false);
  const [unavailableReason, setUnavailableReason] = useState<PaidScreeningAvailability['reason']>();
  const [job, setJob] = useState<PaidScreeningJob>();
  const [hash, setHash] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [elapsedExpiry, setElapsedExpiry] = useState<number>();
  const expiresAt = job?.expiresAt;
  const expired = Boolean(
    !job?.runId && expiresAt && (expiresAt === elapsedExpiry || expiresAt <= Date.now()),
  );
  const canReplace = expired && job?.status === 'quoted' && !hash;

  useEffect(() => {
    if (!expiresAt || job?.runId) return;
    const timer = setTimeout(
      () => setElapsedExpiry(expiresAt),
      Math.max(0, expiresAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [expiresAt, job?.runId]);
  const operation = useRef<AbortController | null>(null);
  const active = useRef(false);
  const key = `trialtrust:screening-payment:${account}`;

  useEffect(() => {
    const controller = new AbortController();
    operation.current = controller;
    active.current = false;
    setAvailable(false);
    setUnavailableReason(undefined);
    setJob(undefined);
    setHash('');
    setError('');
    setBusy(false);
    setChecking(false);
    setSubmitted(false);
    if (account) {
      void (async () => {
        try {
          const { available: enabled, reason } = await paidScreeningApi.available();
          if (controller.signal.aborted) return;
          setUnavailableReason(reason);
          if (!enabled) return;
          const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
          if (!saved || typeof saved.id !== 'string' || !/^[a-f0-9-]{36}$/.test(saved.id)) {
            setAvailable(true);
            return;
          }
          const restored = await paidScreeningApi.read(saved.id);
          if (controller.signal.aborted) return;
          setJob(restored);
          setAvailable(true);
          const transaction = restored.transaction ?? saved.transaction;
          if (typeof transaction === 'string' && paymentHashPattern.test(transaction)) {
            setHash(transaction);
            setChecking(!restored.runId && restored.status !== 'rejected');
          }
        } catch (failure) {
          if (!controller.signal.aborted)
            setError(failure instanceof Error ? failure.message : 'Could not restore the payment.');
        }
      })();
    }
    return () => controller.abort();
  }, [account, key]);

  function save(id: string, transaction?: string) {
    localStorage.setItem(key, JSON.stringify({ id, transaction }));
  }

  async function act(work: (signal: AbortSignal) => Promise<void>) {
    const signal = operation.current?.signal;
    if (!signal || signal.aborted || active.current) return;
    active.current = true;
    setBusy(true);
    setError('');
    try {
      await work(signal);
    } catch (failure) {
      if (!signal.aborted) {
        setError(failure instanceof Error ? failure.message : 'Could not continue the payment.');
        toast.error('Checkout needs attention.', { toastId: 'payment-action-error' });
      }
    } finally {
      if (!signal.aborted) {
        active.current = false;
        setBusy(false);
      }
    }
  }

  async function quote(input: RunInput, onCreated: () => void) {
    if (
      !available ||
      (job && !canReplace) ||
      (!input.trialIds?.length && input.trials?.length !== 1)
    )
      return;
    await act(async (signal) => {
      if (job) {
        const previous = await paidScreeningApi.read(job.id);
        signal.throwIfAborted();
        if (previous.status !== 'quoted' || previous.expiresAt > Date.now()) {
          setJob(previous);
          onCreated();
          return;
        }
      }
      const quoted = await paidScreeningApi.quote(input);
      signal.throwIfAborted();
      save(quoted.id);
      setJob(quoted);
      onCreated();
    });
  }

  async function refresh() {
    if (!job || !canReplace) return;
    await act(async (signal) => {
      const renewed = await paidScreeningApi.refresh(job.id);
      signal.throwIfAborted();
      save(renewed.id);
      setJob(renewed);
    });
  }

  async function approve() {
    const offer = job?.quote?.accepts[0];
    if (!available || !account || !job || !offer || hash || job.expiresAt <= Date.now()) return;
    await act(async (signal) => {
      const prepared = await paidScreeningApi.prepare(job.id);
      signal.throwIfAborted();
      save(prepared.id);
      setJob(prepared);
      const transaction = await approvePaidScreening(account, prepared, offer, signal);
      try {
        save(prepared.id, transaction);
      } finally {
        if (!signal.aborted) {
          setHash(transaction);
          setSubmitted(true);
          setChecking(true);
        }
      }
    });
  }

  function check() {
    if (!job || checking || !paymentHashPattern.test(hash)) return;
    void act(async () => {
      save(job.id, hash);
      setChecking(true);
    });
  }

  useEffect(() => {
    if (!checking || !job || !paymentHashPattern.test(hash)) return;
    const id = job.id;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    async function confirm(attempt: number) {
      try {
        const result = await paidScreeningApi.confirm(id, hash);
        if (cancelled) return;
        if (result.runId) {
          toast.success('Payment verified. Opening screening.', {
            toastId: `payment-verified-${id}`,
          });
          setJob(result);
          setChecking(false);
        } else if (attempt < 8) {
          timer = setTimeout(() => void confirm(attempt + 1), 3500);
        } else {
          setChecking(false);
          setError('The payment is still awaiting confirmation. Check again in a moment.');
          toast.info('Payment confirmation is still pending.', { toastId: 'payment-pending' });
        }
      } catch (failure) {
        if (cancelled) return;
        setChecking(false);
        setError(failure instanceof Error ? failure.message : 'Could not verify the payment.');
        toast.error('Payment verification failed.', { toastId: 'payment-verification-error' });
      }
    }
    void confirm(1);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [checking, job, hash]);

  async function retryRun(
    id: string,
    transaction: string,
    onOpen: (id: string) => Promise<unknown>,
  ) {
    await act(async (signal) => {
      const result = await paidScreeningApi.confirm(id, transaction);
      if (!signal.aborted && result.runId) await onOpen(result.runId);
    });
  }

  function clear() {
    try {
      localStorage.removeItem(key);
    } catch {
      setError('Could not clear the saved payment. Check this site’s storage settings.');
      return;
    }
    setJob(undefined);
    setHash('');
    setError('');
    setSubmitted(false);
    return true;
  }

  return {
    available,
    unavailableReason,
    job,
    quote,
    expired,
    canReplace,
    refresh,
    hash,
    setHash,
    busy,
    checking,
    submitted,
    error,
    approve,
    retryRun,
    check,
    clear,
  };
}
