import { useEffect, useRef } from 'react';
import { ArrowUpRight, FileText, ShieldCheck, Wallet } from 'lucide-react';
import { paymentHashPattern } from '../../../helpers/paid-screening-helpers';
import { WalletHelpers } from '../../../helpers/wallet-helpers';
import type { usePaidScreening } from '../../../hooks/paid-screening-hooks';
import {
  ErrorMessage,
  Field,
  PrimaryButton,
  QuietButton,
  Row,
  SecondaryButton,
  Tag,
} from '../WorkspaceUI/WorkspaceUI.styles';
import { Checkout, PayButton } from './PaidScreening.styles';

export function PaidScreening({
  payment,
  locked,
  onOpen,
  onCancel,
}: {
  payment: ReturnType<typeof usePaidScreening>;
  onCancel: () => void;
  locked: boolean;
  onOpen: (id: string) => Promise<void>;
}) {
  const { job, hash, error, busy, checking, expired } = payment;
  const panel = useRef<HTMLElement>(null);
  const jobId = job?.id;
  const runId = job?.runId;
  const disabled = busy || checking || locked;
  const attemptedRun = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (jobId) panel.current?.focus();
  }, [jobId]);
  useEffect(() => {
    if (!runId || disabled || attemptedRun.current === runId) return;
    attemptedRun.current = runId;
    void onOpen(runId);
  }, [runId, disabled, onOpen]);

  if (!job) return null;
  const offer = job.quote?.accepts[0];
  const total = offer && Number(offer.amount) / 1000000;
  const studyCount = job.studies?.length ?? 1;

  return (
    <Checkout ref={panel} tabIndex={-1} aria-label="Paid screening">
      <header className="checkout-header">
        <div className="checkout-title">
          <span className="checkout-icon">
            {runId ? (
              <ShieldCheck size={18} aria-hidden="true" />
            ) : (
              <Wallet size={18} aria-hidden="true" />
            )}
          </span>
          <h2>{job.runId ? 'Paid screening' : 'Review Testnet payment'}</h2>
        </div>
        <Tag $tone={job.runId ? 'success' : expired ? 'warning' : 'neutral'}>
          {job.runId ? 'Payment verified' : expired ? 'Quote expired' : 'Concordium Testnet'}
        </Tag>
      </header>
      {offer && !job.runId && (
        <div className="checkout-body">
          <section className="checkout-order" aria-label="Screening order">
            <div className="checkout-order-heading">
              <h3>Screening order</h3>
              <span className="checkout-study-count">
                {job.studies
                  ? `${studyCount} ${studyCount === 1 ? 'study' : 'studies'}`
                  : 'Provided protocol'}
              </span>
            </div>
            {job.studies && (
              <ul className="checkout-studies" aria-label="Selected studies">
                {job.studies.map((study) => (
                  <li key={study.id}>
                    <FileText size={16} aria-hidden="true" />
                    <div>
                      <p>{study.title}</p>
                      <code>{study.id}</code>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="checkout-summary" aria-label="Payment summary">
            <div>
              <h3>Total due</h3>
              <p className="checkout-total checkout-amount">
                {total}
                <img src="/concordium-mark.svg" alt="CCD" title="CCD" width="18" height="18" />
              </p>
            </div>
            <dl className="checkout-breakdown">
              <div>
                <dt>Screening fee</dt>
                <dd className="checkout-amount">
                  {total}
                  <img src="/concordium-mark.svg" alt="CCD" title="CCD" width="12" height="12" />
                </dd>
              </div>
              <div>
                <dt>Network fee</dt>
                <dd>Covered by sponsor</dd>
              </div>
              <div>
                <dt>Recipient</dt>
                <dd>
                  <code title={offer.payTo}>{WalletHelpers.walletAccountLabel(offer.payTo)}</code>
                </dd>
              </div>
            </dl>
            <div className="checkout-actions">
              {!expired && !hash && !payment.submitted && (
                <PayButton disabled={disabled} onClick={() => void payment.approve()}>
                  {busy ? 'Waiting for wallet…' : 'Pay in wallet'}
                  <ArrowUpRight size={15} aria-hidden="true" />
                </PayButton>
              )}
              {payment.canReplace && (
                <PayButton disabled={disabled} onClick={() => void payment.refresh()}>
                  {busy ? 'Refreshing quote…' : 'Get a fresh quote'}
                </PayButton>
              )}
              {job.status === 'quoted' && (
                <QuietButton disabled={disabled} onClick={onCancel}>
                  Cancel quote
                </QuietButton>
              )}
            </div>
          </section>
        </div>
      )}
      {(error || expired || job.runId) && (
        <div className="checkout-status">
          {error && <ErrorMessage role="alert">{error}</ErrorMessage>}
          {runId ? (
            <>
              <p role="status">Testnet payment verified.</p>
              <PrimaryButton disabled={disabled} onClick={() => void onOpen(runId)}>
                Open paid screening run
              </PrimaryButton>
            </>
          ) : (
            expired && (
              <p>
                {payment.canReplace
                  ? 'This quote expired after five minutes. Get a fresh quote to pay for these studies.'
                  : 'This quote has expired. You can still verify a payment you already sent.'}
              </p>
            )
          )}
        </div>
      )}
      {job.status === 'browser' && (
        <div className="checkout-recovery">
          <h3>Recover a payment</h3>
          <Field>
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
            <small>Use the transaction hash from your wallet activity to recover a payment.</small>
          </Field>
          <Row>
            <SecondaryButton
              disabled={disabled || !paymentHashPattern.test(hash)}
              onClick={payment.check}
            >
              {checking ? 'Checking payment…' : 'Check payment'}
            </SecondaryButton>
            {expired && !hash && (
              <SecondaryButton disabled={disabled} onClick={onCancel}>
                Dismiss expired quote without payment
              </SecondaryButton>
            )}
          </Row>
        </div>
      )}
    </Checkout>
  );
}
