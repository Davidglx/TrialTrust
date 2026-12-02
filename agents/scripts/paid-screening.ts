import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { credentials } from '@grpc/grpc-js';
import { GrpcTransport } from '@protobuf-ts/grpc-transport';
import {
  AccountAddress,
  BlockHash,
  buildBasicAccountSigner,
  ConcordiumGRPCClient,
  signMessage,
  Transaction,
} from '@concordium/web-sdk';
import { encodePaymentSignatureHeader } from '@x402/core/http';
import type { PaymentRequired } from '@x402/core/types';
import {
  TESTNET_GENESIS_HASH,
  TESTNET_PAYMENT_NETWORK,
} from '../config/wallet-network.js';
import { PaymentTransactionHelpers } from '../helpers/payment-transaction.js';

interface PaymentView {
  status: 'quoted' | 'pending' | 'settled' | 'rejected';
  expiresAt: number;
  quote?: PaymentRequired;
  transaction?: string;
  runId?: string;
  runStage?: string;
}

async function main() {
  const [action, id, argument, recipient, sponsor] = process.argv.slice(2);
  if (
    !['sample', 'quote', 'pay', 'resume'].includes(action) ||
    (action !== 'sample' &&
      !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id ?? '')) ||
    (action === 'quote' && !argument) ||
    (action === 'pay' &&
      (!/^\d+$/.test(argument ?? '') || !recipient || !sponsor))
  )
    throw new Error(
      'Use sample, quote <job-uuid> <file>, pay <job-uuid> <microCCD> <recipient> <sponsor>, or resume <job-uuid>',
    );
  const host = new URL(
    process.env.PAID_SCREENING_API_ORIGIN ?? 'http://localhost:4180',
  );
  if (
    host.protocol !== 'http:' ||
    !['localhost', '127.0.0.1', '[::1]'].includes(host.hostname) ||
    host.username ||
    host.password
  )
    throw new Error('Choose a loopback API origin');
  const account = AccountAddress.fromBase58(
    process.env.PAID_SCREENING_BUYER ?? '',
  );
  const key = process.env.PAID_SCREENING_BUYER_KEY ?? '';
  if (!/^[0-9a-f]{64}$/i.test(key))
    throw new Error(
      'Configure the dedicated Testnet buyer key in the local environment',
    );
  const buyer = AccountAddress.toBase58(account);
  const signer = buildBasicAccountSigner(key);
  let cookie = '';
  async function request(
    path: string,
    options: {
      body?: unknown;
      post?: boolean;
      proof?: string;
      accepted?: number[];
    } = {},
  ) {
    const response = await fetch(new URL('/api/' + path, host), {
      method: options.post || options.body !== undefined ? 'POST' : 'GET',
      headers: {
        Origin: host.origin,
        ...(cookie ? { Cookie: cookie } : {}),
        ...(options.body === undefined
          ? {}
          : { 'Content-Type': 'application/json' }),
        ...(options.proof ? { 'Payment-Signature': options.proof } : {}),
      },
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok && !options.accepted?.includes(response.status))
      throw new Error(`Local API returned HTTP ${response.status} for ${path}`);
    return response;
  }
  const challengeResponse = await request('auth/challenge', {
    body: { account: buyer, genesisHash: TESTNET_GENESIS_HASH },
  });
  cookie =
    challengeResponse.headers
      .getSetCookie()
      .find((value) => value.startsWith('tt_wallet_challenge='))
      ?.split(';', 1)[0] ?? '';
  const challenge = (await challengeResponse.json()) as {
    id: string;
    message: string;
    expiresAt: number;
  };
  if (
    !cookie ||
    !/^[0-9a-f]{64}$/.test(challenge.id) ||
    !Number.isSafeInteger(challenge.expiresAt) ||
    challenge.expiresAt <= Date.now() ||
    challenge.expiresAt > Date.now() + 90000 ||
    challenge.message !==
      `TrialTrust sign-in\n\nSign in to your screening workspace. This message authorizes no transactions or payments.\n\nOrigin: ${host.origin}\nAccount: ${buyer}\nNetwork: Concordium Testnet\nNonce: ${challenge.id}\nExpires: ${new Date(challenge.expiresAt).toISOString()}`
  )
    throw new Error('Local wallet challenge was incomplete');
  const signature = await signMessage(account, challenge.message, signer);
  const login = await request('auth/verify', {
    body: { id: challenge.id, signature },
  });
  cookie =
    login.headers
      .getSetCookie()
      .find((value) => value.startsWith('tt_wallet_session='))
      ?.split(';', 1)[0] ?? '';
  if (!cookie) throw new Error('Local wallet sign-in did not return a session');
  if (action === 'sample') {
    const response = await request('patients', {
      body: {
        provenance: 'synthetic',
        text: 'Age: 55 years\nDocumented type 2 diabetes',
      },
    });
    console.log(
      JSON.stringify({
        patientId: ((await response.json()) as { id: string }).id,
      }),
    );
    return;
  }
  const path = `screening-payments/${id}`;
  if (action === 'quote') {
    const response = await request(path, {
      body: JSON.parse(await readFile(argument, 'utf8')),
      accepted: [402, 409],
    });
    console.log(JSON.stringify(await response.json(), null, 2));
    return;
  }
  let job = (await (await request(path)).json()) as PaymentView;
  let proof: string | undefined;
  if (action === 'pay' && job.status === 'quoted') {
    const offer = job.quote?.accepts[0];
    if (
      !offer ||
      offer.scheme !== 'exact' ||
      offer.network !== TESTNET_PAYMENT_NETWORK ||
      offer.asset !== 'CCD' ||
      offer.amount !== argument ||
      offer.payTo !== recipient ||
      offer.extra.feePayer !== sponsor ||
      offer.extra.memo !== id ||
      offer.extra.expiresAt !== job.expiresAt / 1000 ||
      job.expiresAt <= Date.now() ||
      job.expiresAt > Date.now() + 300000 ||
      job.quote?.resource.url !== new URL(`/api/${path}/settle`, host).href
    )
      throw new Error(
        'Quote terms do not match the requested Testnet transfer',
      );
    const transport = new GrpcTransport({
      host: 'grpc.testnet.concordium.com:20000',
      channelCredentials: credentials.createSsl(),
      timeout: 10000,
    });
    try {
      const chain = new ConcordiumGRPCClient(transport);
      const consensus = await chain.getConsensusStatus();
      if (
        BlockHash.toHexString(consensus.genesisBlock) !== TESTNET_GENESIS_HASH
      )
        throw new Error('Concordium Testnet could not be verified');
      const { nonce, allFinal } = await chain.getNextAccountNonce(account);
      const sequence = Number(nonce.toJSON());
      if (!allFinal || !Number.isSafeInteger(sequence) || sequence <= 0)
        throw new Error(
          'Wait for the buyer’s previous transactions to finalize',
        );
      const signedTransaction = JSON.parse(
        Transaction.toJSONString(
          await Transaction.sign(
            PaymentTransactionHelpers.build(id, offer, buyer, sequence),
            signer,
          ),
        ),
      );
      proof = encodePaymentSignatureHeader({
        x402Version: 2,
        resource: job.quote.resource,
        accepted: offer,
        payload: { sender: buyer, signedTransaction },
      });
    } finally {
      transport.close();
    }
  }
  if (job.status === 'quoted' && !proof)
    throw new Error('This job has no submitted payment');
  for (let attempt = 0; attempt < 12; attempt++) {
    const response = await request(path + '/settle', {
      post: true,
      proof,
      accepted: [402, 409],
    });
    proof = undefined;
    job = (await response.json()) as PaymentView;
    if (job.status !== 'pending' && (job.status !== 'settled' || job.runId))
      break;
    if (attempt < 11) await delay(3000);
  }
  console.log(JSON.stringify(job, null, 2));
  if (job.status === 'rejected' || job.status === 'quoted')
    process.exitCode = 1;
}

main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : 'Paid screening command failed',
  );
  process.exitCode = 1;
});
