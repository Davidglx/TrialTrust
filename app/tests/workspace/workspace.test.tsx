import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { StrictMode } from 'react';
import {
  AccountAddress,
  Cbor,
  CcdAmount,
  DataBlob,
  SequenceNumber,
  Transaction,
  TransactionExpiry,
  buildBasicAccountSigner,
} from '@concordium/web-sdk';
import { WalletHelpers } from '../../src/helpers/wallet-helpers';
import type { BrowserWallet } from '../../src/types/wallet';
import { AgentHelpers, AgentApiError } from '../../src/helpers/agent-helpers';
import WorkspaceApp from '../../src/features/workspace/WorkspaceApp/WorkspaceApp';
import {
  fakeClient,
  health,
  patient,
  patientId,
  queuedRun,
  runId,
  trial,
  completedRun,
} from './fixtures';
vi.mock('../../src/helpers/agent-helpers', async (original) => {
  const actual = await original<typeof import('../../src/helpers/agent-helpers')>();
  return {
    ...actual,
    AgentHelpers: Object.assign(actual.AgentHelpers, { createAgentClient: vi.fn() }),
  };
});
vi.mock('../../src/helpers/report-helpers', async (original) => {
  const actual = await original<typeof import('../../src/helpers/report-helpers')>();
  return {
    ...actual,
    ReportHelpers: Object.assign(actual.ReportHelpers, {
      verifyReportSignature: vi.fn(async () => true),
    }),
  };
});
let client: ReturnType<typeof fakeClient>;
beforeEach(() => {
  client = fakeClient();
  vi.mocked(AgentHelpers.createAgentClient).mockReturnValue(client);
});
async function saveSample(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /Metabolic health/ }));
  await screen.findByRole('heading', { name: 'Find the right trials to review' });
}
async function startProvidedProtocol(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('tab', { name: 'Provided protocol' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Protocol title' }), {
    target: { value: 'Demo protocol' },
  });
  fireEvent.change(screen.getByRole('textbox', { name: 'Eligibility criteria' }), {
    target: { value: 'Inclusion criteria:\n- Adults' },
  });
  await user.click(screen.getByRole('button', { name: 'Screen this protocol' }));
}
describe('connected screening workspace', () => {
  it('keeps the sample available for retry if saving fails', async () => {
    const user = userEvent.setup();
    vi.mocked(client.patients.create).mockRejectedValueOnce(
      new Error('Could not save the sample.'),
    );
    render(<WorkspaceApp />);

    await user.click(screen.getByRole('button', { name: /Metabolic health/ }));
    expect((await screen.findByRole('alert')).textContent).toContain('Could not save the sample.');
    expect(
      screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Patient summary' }).value,
    ).toContain('Type 2 diabetes');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Find trials' }).disabled).toBe(
      true,
    );

    await user.click(screen.getByRole('button', { name: 'Save patient record' }));
    await screen.findByRole('heading', { name: 'Find the right trials to review' });
    expect(client.patients.create).toHaveBeenCalledTimes(2);
    expect(client.patients.create).toHaveBeenLastCalledWith(
      { provenance: 'synthetic', text: expect.stringContaining('Type 2 diabetes') },
      expect.any(AbortSignal),
    );
  });

  it('shows verbatim registry matches for the submitted search and labels exclusion text', async () => {
    const user = userEvent.setup();
    vi.mocked(client.trials.search).mockResolvedValue({
      trials: [
        {
          ...trial,
          criteria: [
            ...trial.criteria,
            {
              id: 'criterion:4',
              kind: 'exclusion',
              text: 'Recent admission for type 2 diabetes complications',
            },
          ],
        },
        {
          ...trial,
          id: 'NCT87654321',
          title: 'An asthma study',
          conditions: ['Asthma'],
          criteria: [],
        },
      ],
      nextPageToken: null,
    });
    render(<WorkspaceApp />);
    await saveSample(user);
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    const cards = await screen.findAllByRole('article');
    expect(within(cards[0]).getByRole('heading', { name: 'What matched' })).toBeTruthy();
    expect(within(cards[0]).getByText('Inclusion criterion')).toBeTruthy();
    expect(within(cards[0]).getByText('Exclusion criterion')).toBeTruthy();
    expect(Array.from(cards[0].querySelectorAll('mark'), (mark) => mark.textContent)).toEqual([
      'type 2 diabetes',
      'type 2 diabetes',
    ]);
    expect(within(cards[1]).queryByRole('heading', { name: 'What matched' })).toBeNull();
    const field = screen.getByRole('textbox', { name: 'Trial condition' });
    await user.clear(field);
    await user.type(field, 'Asthma');
    expect(within(cards[0]).getByRole('heading', { name: 'What matched' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    await within(cards[1]).findByText('Registry condition');
    expect(within(cards[0]).queryByRole('heading', { name: 'What matched' })).toBeNull();
  });
  it('checks out a mixed-registry shortlist and resumes payment without sending twice', async () => {
    const user = userEvent.setup();
    const address = (byte: number) =>
      AccountAddress.fromBuffer(new Uint8Array(32).fill(byte).buffer);
    const buyer = address(1);
    const payTo = address(2);
    const sponsor = address(3);
    const isrctnTrial = {
      ...trial,
      id: 'ISRCTN87654321',
      title: 'A UK metabolic health study',
      source: 'isrctn' as const,
      sourceUrl: 'https://www.isrctn.com/ISRCTN87654321',
    };
    vi.mocked(client.trials.search).mockImplementation(async ({ registry }) => ({
      trials: registry === 'isrctn' ? [isrctnTrial] : [trial],
      nextPageToken: null,
    }));
    const hash = 'e'.repeat(64);
    const expiry = Math.floor(Date.now() / 1000 + 300);
    const prepared = await Transaction.sponsor(
      Transaction.transfer(
        { toAddress: payTo, amount: CcdAmount.fromMicroCcd(10000n) },
        new DataBlob(Uint8Array.from(Cbor.toBuffer(Cbor.encode(runId))).buffer),
      )
        .addMetadata({
          sender: buyer,
          nonce: SequenceNumber.create(1),
          expiry: TransactionExpiry.fromEpochSeconds(expiry),
        })
        .addSponsor(sponsor)
        .build(),
      buildBasicAccountSigner('19'.repeat(32)),
    );
    const wrongMemoTransaction = Transaction.toJSONString({
      ...prepared,
      payload: { ...prepared.payload, memo: new DataBlob(new Uint8Array([1]).buffer) },
    });
    const sponsoredTransaction = Transaction.toJSONString(prepared);
    const quote = {
      id: runId,
      status: 'quoted',
      studies: [trial, isrctnTrial].map(({ id, title }) => ({ id, title })),
      expiresAt: expiry * 1000,
      quote: {
        accepts: [
          {
            network: 'ccd:4221332d34e1694168c2a0c0b3fd0f27',
            asset: 'CCD',
            amount: '10000',
            payTo: payTo.address,
            extra: { feePayer: sponsor.address, expiresAt: expiry },
          },
        ],
      },
    };
    const preparedJob = { ...quote, status: 'browser', sponsoredTransaction };
    let confirmAttempts = 0;
    let sponsoredResponse = wrongMemoTransaction;
    let chain = '0'.repeat(64);
    const api = vi.fn(async (url: string, request: RequestInit) => {
      if (url.endsWith('/browser') && request.method === 'GET')
        return Response.json({ available: true });
      if (url.endsWith('/browser/confirm')) {
        expect(JSON.parse(String(request.body))).toEqual({ transaction: hash });
        confirmAttempts++;
        if (confirmAttempts === 1)
          return Response.json({ message: 'The connection closed' }, { status: 503 });
        return Response.json({ id: runId, runId, status: 'settled', transaction: hash });
      }
      if (url.endsWith('/browser'))
        return Response.json({ ...preparedJob, sponsoredTransaction: sponsoredResponse });
      if (request.method === 'POST') {
        expect(JSON.parse(String(request.body))).toMatchObject({
          patientId,
          trialIds: [trial.id, isrctnTrial.id],
        });
        return Response.json(quote, { status: 402 });
      }
      return Response.json(preparedJob);
    });
    vi.stubGlobal('fetch', api);
    const sendSponsoredTransaction = vi.fn(async () => hash);
    const detect = vi.spyOn(WalletHelpers, 'detectBrowserWallet').mockResolvedValue({
      getSelectedChain: async () => chain,
      getMostRecentlySelectedAccount: async () => sponsor.address,
      requestAccounts: async () => [sponsor.address, buyer.address],
      sendSponsoredTransaction,
    } as unknown as BrowserWallet);
    const session = {
      account: buyer.address,
      network: 'testnet' as const,
      expiresAt: Date.now() + 60000,
    };
    const storageKey = `trialtrust:screening-payment:${buyer.address}`;
    const report = completedRun().report!;
    try {
      vi.mocked(client.runs.get)
        .mockResolvedValueOnce({
          ...queuedRun(),
          stage: 'failed',
          payment: {
            scheme: 'exact',
            network: 'ccd:4221332d34e1694168c2a0c0b3fd0f27',
            asset: 'CCD',
            amount: '10000',
            payer: buyer.address,
            payTo: payTo.address,
            transaction: hash,
          },
        })
        .mockResolvedValue({
          ...completedRun(),
          report: {
            ...report,
            trials: [trial, isrctnTrial],
            results: [...report.results, { ...report.results[0], trialId: isrctnTrial.id }],
            payment: {
              scheme: 'exact',
              network: 'ccd:4221332d34e1694168c2a0c0b3fd0f27',
              asset: 'CCD',
              amount: '10000',
              payer: buyer.address,
              payTo: payTo.address,
              transaction: hash,
            },
          },
        });
      const view = render(<WorkspaceApp walletSession={session} />);
      await saveSample(user);
      const runScreening = screen.getByRole<HTMLButtonElement>('button', { name: 'Run screening' });
      expect(runScreening.disabled).toBe(true);
      expect(screen.getByText('Search either registry to add studies here.')).toBeTruthy();
      await user.click(screen.getByRole('button', { name: 'Search trials' }));
      await screen.findByText('Select studies to add them here.');
      expect(runScreening.disabled).toBe(true);
      await user.click(screen.getByRole('checkbox', { name: `Select ${trial.id}` }));
      expect(
        within(screen.getByRole('complementary', { name: 'Shortlist' })).getByText(trial.title),
      ).toBeTruthy();
      await user.click(screen.getByRole('tab', { name: 'ISRCTN' }));
      expect(screen.getByRole('tab', { name: 'ISRCTN' }).getAttribute('aria-selected')).toBe(
        'true',
      );
      await user.type(screen.getByRole('textbox', { name: 'Trial location' }), 'United Kingdom');
      await user.click(screen.getByRole('button', { name: 'Search trials' }));
      expect(client.trials.search).toHaveBeenLastCalledWith(
        expect.objectContaining({ registry: 'isrctn', location: 'United Kingdom' }),
        expect.any(AbortSignal),
      );
      const isrctnCheckbox = await screen.findByRole<HTMLInputElement>('checkbox', {
        name: `Select ${isrctnTrial.id}`,
      });
      await user.click(isrctnCheckbox);
      const shortlist = screen.getByRole('list', { name: 'Selected trials' });
      expect(within(shortlist).getByText(trial.title)).toBeTruthy();
      expect(within(shortlist).getByText(isrctnTrial.title)).toBeTruthy();
      await user.click(
        within(shortlist).getByRole('button', {
          name: `Remove ${isrctnTrial.id} from shortlist`,
        }),
      );
      expect(isrctnCheckbox.checked).toBe(false);
      expect(within(shortlist).queryByText(isrctnTrial.title)).toBeNull();
      await user.click(isrctnCheckbox);
      expect(within(shortlist).getByText(isrctnTrial.title)).toBeTruthy();
      expect(screen.getByText('2 selected')).toBeTruthy();
      expect(runScreening.disabled).toBe(false);
      expect(screen.queryByRole('region', { name: 'Paid screening' })).toBeNull();
      await user.click(runScreening);
      const checkout = await screen.findByRole('region', { name: 'Paid screening' });
      expect(
        within(checkout).getByRole('heading', { name: 'Review Testnet payment' }),
      ).toBeTruthy();
      expect(document.activeElement).toBe(checkout);
      expect(within(checkout).getByText(trial.id)).toBeTruthy();
      expect(within(checkout).getByText(isrctnTrial.id)).toBeTruthy();
      const total = within(checkout).getByRole('region', { name: 'Payment summary' });
      expect(within(total).getByRole('heading', { name: 'Total due' })).toBeTruthy();
      expect(within(total).getAllByText('0.01')).toHaveLength(2);
      const currencyIcons = within(checkout).getAllByRole('img', { name: 'CCD' });
      expect(currencyIcons).toHaveLength(2);
      expect(currencyIcons.every((icon) => total.contains(icon))).toBe(true);
      expect(within(total).getByText('Covered by sponsor')).toBeTruthy();
      expect(sendSponsoredTransaction).not.toHaveBeenCalled();
      await user.click(screen.getByRole('button', { name: 'Pay in wallet' }));
      await screen.findByText('Connect the signed-in Testnet account in Concordium Wallet.');
      chain = '4221332d34e1694168c2a0c0b3fd0f273809612cb13d000d5c2e00e85f50f796';
      await user.click(screen.getByRole('button', { name: 'Pay in wallet' }));
      await screen.findByText('The wallet transfer does not match the reviewed Testnet quote.');
      expect(sendSponsoredTransaction).not.toHaveBeenCalled();
      sponsoredResponse = sponsoredTransaction;
      await user.click(screen.getByRole('button', { name: 'Pay in wallet' }));
      await screen.findByText('The connection closed');
      expect(sendSponsoredTransaction).toHaveBeenCalledExactlyOnceWith(
        buyer.address,
        expect.anything(),
      );
      expect(localStorage.getItem(storageKey)).toContain(hash);
      view.unmount();

      render(<WorkspaceApp walletSession={session} />);
      await screen.findByRole('heading', { name: 'Screening progress' });
      expect(window.location.search).toBe('?run=' + runId);
      await user.click(await screen.findByRole('button', { name: 'Retry paid screening' }));
      await screen.findByRole('heading', { name: 'Screening summary' }, { timeout: 3000 });
      expect(screen.getByText('ClinicalTrials.gov · ISRCTN')).toBeTruthy();
      expect(screen.getByText('ISRCTN')).toBeTruthy();
      const transactionLink = await screen.findByRole('link', { name: 'View payment transaction' });
      expect(transactionLink.getAttribute('href')).toBe(
        `https://ccdexplorer.io/testnet/transaction/${hash}`,
      );
      expect(confirmAttempts).toBe(3);
      expect(sendSponsoredTransaction).toHaveBeenCalledTimes(1);
      expect(client.runs.create).not.toHaveBeenCalled();
      await waitFor(() => expect(localStorage.getItem(storageKey)).toBeNull());
    } finally {
      detect.mockRestore();
      localStorage.removeItem(storageKey);
    }
  }, 20000);
  it('recovers an expired quote from wallet activity when the wallet did not return a hash', async () => {
    const user = userEvent.setup();
    const account = 'recovery-wallet';
    const session = { account, network: 'testnet' as const, expiresAt: Date.now() + 60000 };
    const storageKey = `trialtrust:screening-payment:${account}`;
    const hash = 'f'.repeat(64);
    const expiresAt = Date.now() - 1000;
    localStorage.setItem(storageKey, JSON.stringify({ id: runId }));
    const api = vi.fn(async (url: string, request: RequestInit) => {
      if (url.endsWith('/browser')) return Response.json({ available: true });
      if (url.endsWith('/confirm')) {
        expect(JSON.parse(String(request.body))).toEqual({ transaction: hash });
        return Response.json({ id: runId, expiresAt, runId, status: 'settled', transaction: hash });
      }
      return Response.json({ id: runId, expiresAt, status: 'browser' });
    });
    vi.stubGlobal('fetch', api);
    const detect = vi.spyOn(WalletHelpers, 'detectBrowserWallet');
    try {
      render(<WorkspaceApp walletSession={session} />);
      expect(await screen.findByText(/This quote has expired/)).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Pay in wallet' })).toBeNull();
      const check = screen.getByRole<HTMLButtonElement>('button', { name: 'Check payment' });
      expect(check.disabled).toBe(true);
      fireEvent.change(screen.getByRole('textbox', { name: 'Testnet transaction hash' }), {
        target: { value: hash.toUpperCase() },
      });
      await user.click(check);
      await screen.findByRole('heading', { name: 'Screening summary' });
      expect(detect).not.toHaveBeenCalled();
      expect(client.runs.create).not.toHaveBeenCalled();
      await waitFor(() => expect(localStorage.getItem(storageKey)).toBeNull());
    } finally {
      detect.mockRestore();
      localStorage.removeItem(storageKey);
    }
  });
  it('keeps a verified payment available for retry if its run cannot load automatically', async () => {
    const user = userEvent.setup();
    const account = 'settled-payment';
    const storageKey = `trialtrust:screening-payment:${account}`;
    const hash = 'b'.repeat(64);
    const saved = { id: runId, transaction: hash };
    localStorage.setItem(storageKey, JSON.stringify(saved));
    const api = vi.fn(async (url: string) =>
      Response.json(
        url.endsWith('/browser') ? { available: true } : { ...saved, status: 'settled', runId },
      ),
    );
    vi.stubGlobal('fetch', api);
    vi.mocked(client.runs.get).mockRejectedValueOnce(new AgentApiError('Run unavailable', 503));
    try {
      render(
        <StrictMode>
          <WorkspaceApp
            walletSession={{ account, network: 'testnet', expiresAt: Date.now() + 60000 }}
          />
        </StrictMode>,
      );
      expect((await screen.findByRole('alert')).textContent).toBe('Run unavailable');
      expect(client.runs.get).toHaveBeenCalledTimes(1);
      expect(JSON.parse(localStorage.getItem(storageKey)!)).toEqual(saved);
      await user.click(screen.getByRole('button', { name: 'Open paid screening run' }));
      await screen.findByRole('heading', { name: 'Screening summary' });
      await waitFor(() => expect(localStorage.getItem(storageKey)).toBeNull());
      expect(api.mock.calls.every(([url]) => !url.endsWith('/confirm'))).toBe(true);
    } finally {
      localStorage.removeItem(storageKey);
    }
  });
  it('keeps a new checkout separate from a completed report and restores the report URL when returning', async () => {
    const user = userEvent.setup();
    const account = 'returning-buyer';
    const storageKey = `trialtrust:screening-payment:${account}`;
    const newJob = '20fa28de-ea4b-4453-918c-3a31fb6cea37';
    window.history.replaceState(null, '', '/workspace?run=' + runId);
    localStorage.setItem(storageKey, JSON.stringify({ id: newJob }));
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/browser')) return Response.json({ available: true });
        expect(url).toContain(newJob);
        return Response.json({
          id: newJob,
          status: 'quoted',
          expiresAt: Date.now() + 60000,
          studies: [{ id: 'NCT00000099', title: 'New screening study' }],
          quote: { accepts: [{ amount: '10000', payTo: 'synthetic-recipient-account' }] },
        });
      }),
    );
    try {
      render(
        <WorkspaceApp
          walletSession={{ account, network: 'testnet', expiresAt: Date.now() + 60000 }}
        />,
      );
      await screen.findByRole('heading', { name: 'Screening summary' });
      const checkoutTab = await screen.findByRole('button', { name: 'Checkout' });
      expect(screen.queryByRole('region', { name: 'Paid screening' })).toBeNull();
      expect(window.location.search).toContain(runId);
      await user.click(checkoutTab);
      await screen.findByText('New screening study');
      expect(window.location.search).toBe('');
      expect(screen.queryByRole('heading', { name: 'Screening summary' })).toBeNull();
      await user.click(screen.getByRole('button', { name: 'Evidence report' }));
      await screen.findByRole('heading', { name: 'Screening summary' });
      expect(screen.queryByRole('button', { name: 'Pay in wallet' })).toBeNull();
      expect(window.location.search).toContain(runId);
      expect(localStorage.getItem(storageKey)).toContain(newJob);
      await user.click(screen.getByRole('button', { name: 'Find trials' }));
      await user.click(await screen.findByRole('button', { name: 'Continue checkout' }));
      await user.click(await screen.findByRole('button', { name: 'Cancel quote' }));
      await screen.findByRole('heading', { name: 'Find the right trials to review' });
      expect(screen.queryByRole('button', { name: 'Checkout' })).toBeNull();
      expect(localStorage.getItem(storageKey)).toBeNull();
    } finally {
      localStorage.removeItem(storageKey);
    }
  });
  it.each([
    { preparedInAnotherTab: false, expected: 'a new quote for the selected studies' },
    { preparedInAnotherTab: true, expected: 'recovery for the existing wallet transfer' },
  ])('opens $expected when reviewing payment after expiry', async ({ preparedInAnotherTab }) => {
    const user = userEvent.setup();
    const account = 'buyer-with-expired-quote';
    const storageKey = `trialtrust:screening-payment:${account}`;
    const oldId = '20fa28de-ea4b-4453-918c-3a31fb6cea37';
    const offer = { accepts: [{ amount: '10000', payTo: 'synthetic-recipient-account' }] };
    window.history.replaceState(null, '', '/workspace?run=' + runId);
    localStorage.setItem(storageKey, JSON.stringify({ id: oldId }));
    const quoteRequests: unknown[] = [];
    let previousReads = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, request: RequestInit) => {
        if (url.endsWith('/browser')) return Response.json({ available: true });
        if (url.endsWith(oldId))
          return Response.json({
            id: oldId,
            status: ++previousReads > 1 && preparedInAnotherTab ? 'browser' : 'quoted',
            expiresAt: Date.now() - 60000,
            studies: [{ id: 'NCT00000099', title: 'Old selection' }],
            quote: offer,
          });
        quoteRequests.push(JSON.parse(String(request.body)));
        return Response.json(
          {
            id: url.split('/').at(-1),
            status: 'quoted',
            expiresAt: Date.now() + 300000,
            studies: [{ id: trial.id, title: trial.title }],
            quote: offer,
          },
          { status: 402 },
        );
      }),
    );
    try {
      render(
        <WorkspaceApp
          walletSession={{ account, network: 'testnet', expiresAt: Date.now() + 60000 }}
        />,
      );
      await screen.findByRole('heading', { name: 'Screening summary' });
      await screen.findByRole('button', { name: 'Checkout' });
      await user.click(screen.getByRole('button', { name: 'Find trials' }));
      await user.type(await screen.findByRole('textbox', { name: 'Trial condition' }), 'Asthma');
      await user.click(screen.getByRole('button', { name: 'Search trials' }));
      await user.click(await screen.findByRole('checkbox', { name: `Select ${trial.id}` }));
      await user.click(screen.getByRole('button', { name: 'Run screening' }));
      const checkout = await screen.findByRole('region', { name: 'Paid screening' });
      if (preparedInAnotherTab) {
        expect(within(checkout).getByText('Old selection')).toBeTruthy();
        expect(within(checkout).queryByRole('button', { name: 'Pay in wallet' })).toBeNull();
        expect(quoteRequests).toEqual([]);
        expect(localStorage.getItem(storageKey)).toContain(oldId);
      } else {
        expect(within(checkout).getByText(trial.title)).toBeTruthy();
        expect(within(checkout).getByRole('button', { name: 'Pay in wallet' })).toBeTruthy();
        expect(within(checkout).queryByText('Old selection')).toBeNull();
        expect(quoteRequests).toEqual([{ patientId, trialIds: [trial.id] }]);
        expect(localStorage.getItem(storageKey)).not.toContain(oldId);
      }
    } finally {
      localStorage.removeItem(storageKey);
    }
  });
  it('refreshes the saved order without asking the wallet to pay', async () => {
    const user = userEvent.setup();
    const account = 'buyer-refreshing-quote';
    const storageKey = `trialtrust:screening-payment:${account}`;
    const oldId = '20fa28de-ea4b-4453-918c-3a31fb6cea37';
    const oldQuote = {
      id: oldId,
      status: 'quoted',
      expiresAt: Date.now() - 60000,
      studies: [{ id: trial.id, title: trial.title }],
      quote: { accepts: [{ amount: '10000', payTo: 'synthetic-recipient-account' }] },
    };
    localStorage.setItem(storageKey, JSON.stringify({ id: oldId }));
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/browser')) return Response.json({ available: true });
        if (url.endsWith('/refresh'))
          return Response.json({ ...oldQuote, id: runId, expiresAt: Date.now() + 300000 });
        return Response.json(oldQuote);
      }),
    );
    try {
      render(
        <WorkspaceApp
          walletSession={{ account, network: 'testnet', expiresAt: Date.now() + 60000 }}
        />,
      );
      await user.click(await screen.findByRole('button', { name: 'Get a fresh quote' }));
      expect(await screen.findByRole('button', { name: 'Pay in wallet' })).toBeTruthy();
      expect(screen.getByText(trial.title)).toBeTruthy();
      expect(localStorage.getItem(storageKey)).toContain(runId);
    } finally {
      localStorage.removeItem(storageKey);
    }
  });
  it('offers a sample case when a real record blocks Testnet checkout', async () => {
    const user = userEvent.setup();
    const realRecord = { ...patient, provenance: 'real' as const };
    vi.mocked(client.patients.get).mockResolvedValueOnce(realRecord);
    const api = vi.fn(async () => Response.json({ available: true }));
    vi.stubGlobal('fetch', api);
    window.history.replaceState(null, '', '/workspace?run=' + runId);

    render(
      <WorkspaceApp
        walletSession={{
          account: 'testnet-buyer',
          network: 'testnet',
          expiresAt: Date.now() + 60000,
        }}
      />,
    );
    await screen.findByRole('heading', { name: 'Screening summary' });
    await user.click(screen.getByRole('button', { name: 'Find trials' }));
    const startSample = await screen.findByRole('button', { name: 'Start a sample case' });
    expect(screen.queryByRole('button', { name: 'Run screening' })).toBeNull();
    await user.click(startSample);
    expect(await screen.findByRole('heading', { name: 'Try a sample record' })).toBeTruthy();
    expect(client.patients.create).not.toHaveBeenCalled();
    expect(api).toHaveBeenCalledTimes(1);

    await saveSample(user);
    expect(screen.getByRole('button', { name: 'Run screening' }).hasAttribute('disabled')).toBe(
      true,
    );
    expect(screen.queryByRole('button', { name: 'Start a sample case' })).toBeNull();
  });
  it('completes patient intake, provided protocol, live run and cited report review', async () => {
    const user = userEvent.setup();
    render(<WorkspaceApp />);
    await waitFor(() => expect(client.runs.list).toHaveBeenCalled());
    expect(screen.queryByText('Workspace connected')).toBeNull();
    expect(client.runs.create).not.toHaveBeenCalled();
    await saveSample(user);
    await startProvidedProtocol(user);
    expect(client.runs.create).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId,
        maxTrials: 1,
        trials: [expect.objectContaining({ title: 'Demo protocol' })],
      }),
      expect.any(AbortSignal),
    );
    await user.click(await screen.findByRole('button', { name: 'Review evidence report' }));
    await screen.findByText('Current eGFR result with date and units');
    expect(window.location.search).toContain(runId);
    await user.click(screen.getByRole('button', { name: /Patient summary, line 1/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Close source' }));
    await user.click(screen.getAllByRole('button', { name: 'New case' })[0]);
    await screen.findByLabelText('Patient summary');
    expect(window.location.search).toBe('');
    expect((screen.getByLabelText('Patient summary') as HTMLTextAreaElement).value).toBe('');
  }, 10000);
  it('opens full run history from the sidebar and returns to a saved report', async () => {
    const user = userEvent.setup();
    vi.mocked(client.runs.list).mockResolvedValue([completedRun()]);
    render(<WorkspaceApp />);
    await waitFor(() => expect(client.runs.list).toHaveBeenCalled());
    expect(screen.queryByText('Workspace connected')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Run history' }));
    expect(await screen.findByRole('heading', { name: 'Your screening runs' })).toBeTruthy();
    const history = screen.getByRole('main');
    await user.click(
      within(history).getByRole('button', { name: `Open run ${runId.slice(0, 8)}` }),
    );
    expect(await screen.findByText('Screening summary')).toBeTruthy();
    await user.click(screen.getAllByRole('button', { name: 'Search ISRCTN studies' })[0]);
    expect(
      await screen.findByText(
        'Keep studies from both registries in one shortlist, then screen them together.',
      ),
    ).toBeTruthy();
    expect(client.trials.search).not.toHaveBeenCalled();
    expect(client.runs.create).not.toHaveBeenCalled();
    expect(
      (screen.getByRole('textbox', { name: 'Trial condition' }) as HTMLInputElement).value,
    ).toBe('Type 2 diabetes');
    expect(screen.getByRole('tab', { name: 'ISRCTN' }).getAttribute('aria-selected')).toBe('true');
  });
  it('displays full oversized registry protocols while disabling only their automatic screening selection', async () => {
    const user = userEvent.setup();
    const text = Array.from({ length: 81 }, (_, index) => `Requirement ${index + 1}`).join('\n');
    const long = {
      ...trial,
      id: 'ISRCTN12345678',
      source: 'isrctn' as const,
      title: 'Long diabetes protocol',
      sourceUrl: 'https://www.isrctn.com/ISRCTN12345678',
      eligibilityText: text,
      criteria: Array.from({ length: 81 }, (_, index) => ({
        id: `long:${index}`,
        kind: 'inclusion' as const,
        text: `Requirement ${index + 1}`,
      })),
    };
    vi.mocked(client.trials.search).mockResolvedValue({
      trials: [long, trial],
      nextPageToken: null,
    });
    render(<WorkspaceApp />);
    await saveSample(user);
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    expect(await screen.findByText(long.title)).toBeTruthy();
    expect(screen.getByText(/Long protocol: 81 criterion blocks/)).toBeTruthy();
    expect(
      (screen.getByRole('checkbox', { name: `Select ${long.id}` }) as HTMLInputElement).disabled,
    ).toBe(true);
    expect(
      (screen.getByRole('checkbox', { name: `Select ${trial.id}` }) as HTMLInputElement).disabled,
    ).toBe(false);
    const card = screen.getByText(long.title).closest('article')!;
    expect(
      within(card).getByRole('link', { name: 'View registry record' }).getAttribute('href'),
    ).toBe(long.sourceUrl);
    await user.click(within(card).getByRole('button', { name: 'Review eligibility criteria' }));
    expect(card.textContent).toContain('Requirement 81');
    expect(client.runs.create).not.toHaveBeenCalled();
  });
  it('renders the backend relevance order and provenance in the main trial search', async () => {
    const user = userEvent.setup();
    const rankedFirst = { ...trial, id: 'NCT87654321', title: 'Relevance-ranked metabolic study' };
    vi.mocked(client.trials.search).mockResolvedValue({
      trials: [rankedFirst, trial],
      nextPageToken: null,
      retrieval: {
        mode: 'learned',
        corpusDigest: 'a'.repeat(64),
        modelRevisions: {},
        scope: 'supplied_candidates',
      },
    });
    render(<WorkspaceApp />);
    await saveSample(user);
    expect(screen.queryByText('Relevance-ranked')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    expect(await screen.findByText('Relevance-ranked')).toBeTruthy();
    expect(screen.getByText(/Each result page is ordered by relevance/)).toBeTruthy();
    expect(
      screen
        .getAllByRole('article')
        .map((item) => within(item).getByRole('heading', { level: 3 }).textContent),
    ).toEqual([rankedFirst.title, trial.title]);
    screen.getByRole('tab', { name: 'ClinicalTrials.gov' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'ISRCTN' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.queryByText('Relevance-ranked')).toBeNull();
  });
  it('searches ISRCTN without offering free registry screening', async () => {
    const user = userEvent.setup();
    render(<WorkspaceApp />);
    await saveSample(user);
    await user.click(screen.getByRole('tab', { name: 'ISRCTN' }));
    const study = {
      ...trial,
      id: 'ISRCTN12345678',
      source: 'isrctn' as const,
      sourceUrl: 'https://www.isrctn.com/ISRCTN12345678',
    };
    vi.mocked(client.trials.search).mockResolvedValue({
      trials: [study],
      nextPageToken: null,
      retrieval: {
        mode: 'learned',
        corpusDigest: 'a'.repeat(64),
        modelRevisions: {},
        scope: 'supplied_candidates',
      },
    });
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    expect(await screen.findByText(study.id)).toBeTruthy();
    expect(screen.getByText('Relevance-ranked')).toBeTruthy();
    expect(client.trials.search).toHaveBeenCalledWith(
      expect.objectContaining({ registry: 'isrctn' }),
      expect.any(AbortSignal),
    );
    await user.click(screen.getByRole('checkbox', { name: `Select ${study.id}` }));
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Run screening' }).disabled).toBe(
      true,
    );
    expect(client.runs.create).not.toHaveBeenCalled();
  });
  it('screens a provided protocol and validates its required fields', async () => {
    const user = userEvent.setup();
    render(<WorkspaceApp />);
    await saveSample(user);
    await user.click(screen.getByRole('tab', { name: 'Provided protocol' }));
    await user.click(screen.getByRole('button', { name: 'Screen this protocol' }));
    expect(screen.getByRole('alert').textContent).toMatch(/title and eligibility/);
    await user.type(screen.getByLabelText('Protocol title'), 'My protocol');
    await user.type(
      screen.getByLabelText('Eligibility criteria'),
      'Inclusion criteria:\nAge 40 to 75',
    );
    await user.click(screen.getByRole('button', { name: 'Screen this protocol' }));
    await waitFor(() =>
      expect(client.runs.create).toHaveBeenCalledWith(
        expect.objectContaining({
          maxTrials: 1,
          trials: [
            {
              id: 'provided-protocol',
              title: 'My protocol',
              conditions: ['Type 2 diabetes'],
              eligibilityText: 'Inclusion criteria:\nAge 40 to 75',
            },
          ],
        }),
        expect.any(AbortSignal),
      ),
    );
  });
  it('explains why the sponsor wallet cannot start a customer checkout', async () => {
    window.history.replaceState(null, '', '/workspace?run=' + runId);
    vi.mocked(client.runs.get).mockResolvedValue(completedRun());
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({
          available: false,
          reason: 'service_wallet',
        }),
      ),
    );
    render(
      <WorkspaceApp
        walletSession={{ account: 'sponsor', network: 'testnet', expiresAt: Date.now() + 60000 }}
      />,
    );
    await screen.findByText('Free screening');
    await screen.findByText(/Switch to a customer wallet to pay/);
    expect(screen.queryByRole('link', { name: 'View payment transaction' })).toBeNull();
  });
  it('opens registry screening directly from a legacy free report for the buyer', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/workspace?run=' + runId);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ available: true })),
    );
    render(
      <WorkspaceApp
        walletSession={{ account: 'buyer', network: 'testnet', expiresAt: Date.now() + 60000 }}
      />,
    );
    await user.click(await screen.findByRole('button', { name: 'Open registry screening' }));
    await screen.findByRole('button', { name: 'Run screening' });
    expect(client.runs.create).not.toHaveBeenCalled();
  });
  it('restores a report from its URL under strict mode and loads its patient sources', async () => {
    window.history.replaceState(null, '', '/workspace?run=' + runId);
    render(
      <StrictMode>
        <WorkspaceApp />
      </StrictMode>,
    );
    await screen.findByRole('heading', { name: 'Screening summary' });
    await waitFor(() =>
      expect(
        (screen.getByRole('button', { name: /Patient summary, line 1/ }) as HTMLButtonElement)
          .disabled,
      ).toBe(false),
    );
    expect(client.patients.get).toHaveBeenCalledWith(patientId, expect.any(AbortSignal));
    expect(client.runs.create).not.toHaveBeenCalled();
  });
  it('clears an inaccessible run link and lets the connected wallet open its own saved run', async () => {
    const user = userEvent.setup();
    const walletSession = {
      account: 'different-wallet',
      network: 'testnet' as const,
      expiresAt: Date.now() + 60000,
    };
    const staleRunId = '20fa28de-ea4b-4453-918c-3a31fb6cea37';
    const openedRuns = vi.mocked(client.runs.get);
    openedRuns.mockRejectedValueOnce(new AgentApiError('Record not found', 404));
    vi.mocked(client.runs.list).mockResolvedValue([completedRun()]);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ available: true })),
    );
    window.history.replaceState(null, '', '/workspace?run=' + staleRunId);
    const { unmount } = render(<WorkspaceApp walletSession={walletSession} />);

    await screen.findByText('This saved run is unavailable for the connected wallet.');
    expect(openedRuns).toHaveBeenCalledWith(staleRunId, expect.any(AbortSignal));
    expect(window.location.search).toBe('');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(client.patients.get).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Open run history' }));
    await screen.findByRole('heading', { name: 'Run history' });

    unmount();
    render(<WorkspaceApp walletSession={walletSession} />);
    await screen.findByRole('heading', { name: 'New screening' });
    expect(openedRuns).toHaveBeenCalledTimes(1);
    await user.click(await screen.findByRole('button', { name: `Open run ${runId.slice(0, 8)}` }));
    await screen.findByRole('heading', { name: 'Screening summary' });
    expect(window.location.search).toBe('?run=' + runId);
  });
  it('follows automatic report anchoring and links the finalized transaction without a click', async () => {
    const completed = completedRun();
    const transaction = 'f'.repeat(64);
    const payment = {
      scheme: 'exact' as const,
      network: 'ccd:4221332d34e1694168c2a0c0b3fd0f27' as const,
      asset: 'CCD' as const,
      amount: '10000',
      payer: 'buyer',
      payTo: 'recipient',
      transaction: 'a'.repeat(64),
    };
    const receipt = { ...completed.receipt!, payment };
    vi.mocked(client.health).mockResolvedValue({ ...health, reportAnchoring: true });
    vi.mocked(client.runs.get).mockResolvedValue({
      ...completed,
      report: { ...completed.report!, payment },
      receipt: { ...receipt, anchoring: 'queued' },
    });
    vi.mocked(client.runs.getReportAnchor)
      .mockResolvedValueOnce({ ...receipt, anchoring: 'pending' })
      .mockResolvedValue({
        ...receipt,
        anchoring: 'anchored',
        anchor: {
          network: 'ccd:4221332d34e1694168c2a0c0b3fd0f27',
          publisher: 'testnet-publisher',
          transaction,
        },
      });
    window.history.replaceState(null, '', '/workspace?run=' + runId);
    render(<WorkspaceApp />);
    await screen.findByText('TrialTrust is preparing the anchor for Testnet.');
    expect(screen.queryByRole('button', { name: 'Anchor saved report' })).toBeNull();
    await screen.findByText('The transaction is awaiting Testnet finality.', {}, { timeout: 2500 });
    const card = screen.getByRole('region', { name: 'Concordium Testnet' });
    const paymentLink = await within(card).findByRole('link', { name: 'View payment transaction' });
    expect(paymentLink.getAttribute('href')).toBe(
      `https://ccdexplorer.io/testnet/transaction/${payment.transaction}`,
    );
    const link = await within(card).findByRole(
      'link',
      { name: 'View report anchor' },
      { timeout: 4000 },
    );
    expect(link.getAttribute('href')).toBe(
      `https://ccdexplorer.io/testnet/transaction/${transaction}`,
    );
    expect(client.runs.anchorReport).not.toHaveBeenCalled();
    expect(client.runs.getReportAnchor).toHaveBeenCalledTimes(2);
    expect(client.runs.getReportAnchor).toHaveBeenCalledWith(runId, expect.any(AbortSignal));
  }, 10000);
  it('queues an older saved report from its recovery action', async () => {
    const user = userEvent.setup();
    vi.mocked(client.health).mockResolvedValue({ ...health, reportAnchoring: true });
    vi.mocked(client.runs.anchorReport).mockResolvedValue({
      ...completedRun().receipt!,
      anchoring: 'queued',
    });
    window.history.replaceState(null, '', '/workspace?run=' + runId);
    render(<WorkspaceApp />);
    const button = await screen.findByRole<HTMLButtonElement>('button', {
      name: 'Anchor saved report',
    });
    await waitFor(() => expect(button.disabled).toBe(false));
    await user.click(button);
    await screen.findByText('TrialTrust is preparing the anchor for Testnet.');
    expect(client.runs.anchorReport).toHaveBeenCalledExactlyOnceWith(
      runId,
      expect.any(AbortSignal),
    );
  });
  it('opens a saved run from recent history without starting another one', async () => {
    const user = userEvent.setup();
    vi.mocked(client.runs.list).mockResolvedValue([completedRun()]);
    render(<WorkspaceApp />);
    await user.click(await screen.findByRole('button', { name: `Open run ${runId.slice(0, 8)}` }));
    await screen.findByText('Current eGFR result with date and units');
    expect(client.runs.create).not.toHaveBeenCalled();
  });
  it('shows a user-facing access message without developer credentials or settings', async () => {
    vi.mocked(client.runs.list).mockRejectedValueOnce(new AgentApiError('auth', 401));
    render(<WorkspaceApp />);
    await screen.findByText('Workspace access is restricted. Contact your administrator.');
    expect(screen.queryByLabelText('Backend access token')).toBeNull();
    expect(screen.queryByRole('button', { name: /settings/i })).toBeNull();
    expect(screen.queryByText(/API key|same-origin|token counts/i)).toBeNull();
    expect(localStorage.length).toBe(0);
  });
  it('shows empty search results, pagination and registry errors', async () => {
    const user = userEvent.setup();
    render(<WorkspaceApp />);
    await saveSample(user);
    vi.mocked(client.trials.search).mockResolvedValueOnce({ trials: [], nextPageToken: null });
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    await screen.findByText('No trials found for this search');
    vi.mocked(client.trials.search).mockRejectedValueOnce(new Error('Registry unavailable'));
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    await screen.findByRole('alert');
    expect(screen.getByRole('alert').textContent).toBe('Registry unavailable');
    vi.mocked(client.trials.search).mockResolvedValueOnce({
      trials: [trial],
      nextPageToken: 'more',
    });
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    await user.click(await screen.findByRole('button', { name: 'Load more trials' }));
    expect(client.trials.search).toHaveBeenLastCalledWith(
      expect.objectContaining({ pageToken: 'more' }),
      expect.any(AbortSignal),
    );
  });
  it('cancels an active run and lets the user return to trials', async () => {
    const user = userEvent.setup();
    vi.mocked(client.runs.get).mockResolvedValue({ ...queuedRun(), stage: 'screening' });
    vi.mocked(client.runs.events).mockImplementation(async (_id, _after, _callback, signal) => {
      await new Promise<void>((resolve) =>
        signal.addEventListener('abort', () => resolve(), { once: true }),
      );
    });
    render(<WorkspaceApp />);
    await saveSample(user);
    await startProvidedProtocol(user);
    await user.click(await screen.findByRole('button', { name: 'Cancel run' }));
    await screen.findByText('Run cancelled.');
    await user.click(screen.getByRole('button', { name: 'Back to trials' }));
    await screen.findByRole('heading', { name: 'Find the right trials to review' });
  });
  it('preserves the saved record when navigating back and resets it explicitly', async () => {
    const user = userEvent.setup();
    render(<WorkspaceApp />);
    await saveSample(user);
    await user.click(screen.getByRole('button', { name: 'Patient record' }));
    await screen.findByText('55 years old');
    await user.click(screen.getByRole('button', { name: 'Replace record' }));
    await screen.findByLabelText('Patient summary');
    expect(
      (screen.getByRole('button', { name: 'Evidence report' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });
  it('uploads a structured patient file through the backend hook', async () => {
    const user = userEvent.setup();
    render(<WorkspaceApp />);
    await user.click(screen.getByRole('tab', { name: 'Upload file' }));
    const file = new File(['{"resourceType":"Bundle"}'], 'record.json', {
      type: 'application/json',
    });
    fireEvent.change(screen.getByLabelText('Patient file'), { target: { files: [file] } });
    await user.click(screen.getByRole('button', { name: 'Save patient record' }));
    await screen.findByRole('heading', { name: 'Find the right trials to review' });
    expect(client.patients.upload).toHaveBeenCalledWith(file, 'synthetic', expect.any(AbortSignal));
  });
  it('shows patient-source restore failures without discarding the saved report', async () => {
    vi.mocked(client.patients.get).mockRejectedValueOnce(new Error('Sources unavailable'));
    window.history.replaceState(null, '', '/workspace?run=' + runId);
    render(<WorkspaceApp />);
    await screen.findByRole('heading', { name: 'Screening summary' });
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Sources unavailable'));
  });
});
