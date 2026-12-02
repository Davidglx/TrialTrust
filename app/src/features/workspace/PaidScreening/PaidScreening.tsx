import { useEffect, useRef, useState } from 'react';
import { Wallet } from 'lucide-react';
import { paymentHashPattern } from '../../../helpers/paid-screening-helpers';
import type { usePaidScreening } from '../../../hooks/paid-screening-hooks';
import {
  ErrorMessage,
  Field,
  Panel,
  PanelTitle,
  PrimaryButton,
  Row,
  SecondaryButton,
} from '../WorkspaceUI/WorkspaceUI.styles';

export function PaidScreening({
  payment,
  locked,
  onOpen,
}: {
  payment: ReturnType<typeof usePaidScreening>;
  locked: boolean;
  onOpen: (id: string) => Promise<boolean | undefined>;
}) {
  const { job, hash, error, busy, checking } = payment;
  const panel = useRef<HTMLElement>(null);
  const jobId = job?.id;
  useEffect(() => {
    if (jobId) panel.current?.focus();
  }, [jobId]);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!job || job.runId) return;
    setExpired(job.expiresAt <= Date.now());
    const timer = setTimeout(() => setExpired(true), Math.max(0, job.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [job]);

  if (!job) return error ? <ErrorMessage role="alert">{error}</ErrorMessage> : null;
  const offer = job.quote?.accepts[0];
  const disabled = busy || checking || locked;
  return (
    <Panel ref={panel} tabIndex={-1} style={{ marginBottom: 24 }} aria-label="Paid screening">
      <PanelTitle>
        <Row>
          <Wallet size={20} />
          <h2>{job.runId ? 'Paid screening' : 'Review Testnet payment'}</h2>
        </Row>
        {job.runId ? (
          <p role="status">Testnet payment verified. Your screening run is ready to open.</p>
        ) : (
          <>
            {offer && (
              <p>
                {Number(offer.amount) / 1000000} CCD on Concordium Testnet. The sponsor covers the
                network fee. Recipient{' '}
                <code title={offer.payTo}>
                  {offer.payTo.slice(0, 6)}…{offer.payTo.slice(-4)}
                </code>
                .
              </p>
            )}
            {expired && (
              <p>This quote has expired. You can still verify a payment you already sent.</p>
            )}
          </>
        )}
      </PanelTitle>
      {job.studies && !job.runId && (
        <ul style={{ marginBottom: 16, paddingLeft: 20 }}>
          {job.studies.map((study) => (
            <li key={study.id}>
              {study.title} · {study.id}
            </li>
          ))}
        </ul>
      )}
      {error && <ErrorMessage role="alert">{error}</ErrorMessage>}
      {job.runId ? (
        <PrimaryButton
          disabled={disabled}
          onClick={async () => {
            if (job.runId && (await onOpen(job.runId))) payment.clear();
          }}
        >
          Open paid screening run
        </PrimaryButton>
      ) : (
        <>
          <Row>
            {offer && !expired && !hash && !payment.submitted && (
              <PrimaryButton disabled={disabled} onClick={() => void payment.approve()}>
                {busy ? 'Waiting for wallet…' : 'Pay in wallet'}
              </PrimaryButton>
            )}
            {job.status === 'quoted' && (
              <SecondaryButton disabled={disabled} onClick={payment.clear}>
                Cancel quote
              </SecondaryButton>
            )}
          </Row>
          {job.status === 'browser' && (
            <>
              <Field style={{ marginTop: 16 }}>
                Testnet transaction hash
                <input
                  aria-label="Testnet transaction hash"
                  value={hash}
                  spellCheck={false}
                  autoComplete="off"
                  disabled={busy || checking}
                  maxLength={64}
                  onChange={(event) => payment.setHash(event.target.value.trim().toLowerCase())}
                />
                <small>
                  Use the transaction hash from your wallet activity to recover a payment.
                </small>
              </Field>
              <Row style={{ marginTop: 12 }}>
                <SecondaryButton
                  disabled={disabled || !paymentHashPattern.test(hash)}
                  onClick={payment.check}
                >
                  {checking ? 'Checking payment…' : 'Check payment'}
                </SecondaryButton>
                {expired && !hash && (
                  <SecondaryButton disabled={disabled} onClick={payment.clear}>
                    Dismiss expired quote without payment
                  </SecondaryButton>
                )}
              </Row>
            </>
          )}
        </>
      )}
    </Panel>
  );
}
