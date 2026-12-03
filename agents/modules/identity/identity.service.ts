import { Inject, Injectable } from '@nestjs/common';
import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  randomUUID,
  sign,
  verify,
  type KeyObject,
} from 'node:crypto';
import {
  chmodSync,
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
} from 'node:fs';
import { join } from 'node:path';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
import { CanonicalJsonHelpers } from '../../helpers/canonical-json.js';
import type { AgentCard, SignedHandoff } from '../../types/agent.js';
import type { ScreeningReport, SignedReceipt } from '../../types/run.js';
@Injectable()
export class IdentityService {
  private readonly privateKey: KeyObject;
  readonly publicKey: string;
  readonly keyId: string;
  private readonly signingKey: string;
  private readonly seenNonces = new Map<string, number>();
  constructor(
    @Inject(ENVIRONMENT)
    private readonly environment: Environment,
  ) {
    this.privateKey = createPrivateKey(
      environment.REPORT_SIGNING_KEY_BASE64
        ? Buffer.from(environment.REPORT_SIGNING_KEY_BASE64, 'base64')
        : this.localSigningKey(environment.DATA_DIRECTORY),
    );
    const publicKey = createPublicKey(this.privateKey);
    const raw = publicKey.export({ format: 'jwk' });
    if (raw.crv !== 'Ed25519' || !raw.x)
      throw new Error('The specialist requires an Ed25519 signing key');
    this.signingKey = Buffer.from(raw.x, 'base64url').toString('hex');
    this.publicKey = publicKey
      .export({ type: 'spki', format: 'pem' })
      .toString();
    this.keyId = CanonicalJsonHelpers.digest(this.publicKey);
  }
  private localSigningKey(directory: string): Buffer {
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    const path = join(directory, 'agent-signing-key.pem');
    if (!existsSync(path)) {
      const pair = generateKeyPairSync('ed25519');
      writeFileSync(
        path,
        pair.privateKey.export({ type: 'pkcs8', format: 'pem' }),
        { mode: 0o600, flag: 'wx' },
      );
    }
    chmodSync(path, 0o600);
    return readFileSync(path);
  }
  cards(): AgentCard[] {
    return [
      {
        id: 'coordinator',
        name: 'TrialTrust coordinator',
        capabilities: [
          'patient-intake',
          'trial-discovery',
          'screening-orchestration',
        ],
      },
      {
        id: 'screening-specialist',
        name: 'TrialTrust screening specialist',
        capabilities: ['criterion-screening', 'evidence-citations'],
      },
    ].map((card) => ({
      ...card,
      version: '1',
      publicKey: this.publicKey,
      keyId: this.keyId,
      identity: 'local_signing_key',
      registryVerification:
        card.id === 'screening-specialist' &&
        (this.environment.SPECIALIST_REGISTRY_CONTRACT ||
          this.environment.SPECIALIST_CIS8004_BADGE)
          ? 'configured'
          : 'not_connected',
    })) as AgentCard[];
  }
  specialistRegistration() {
    const specialist = this.cards().find(
      (card) => card.id === 'screening-specialist',
    )!;
    const { registryVerification: _registryVerification, ...descriptor } =
      specialist;
    const cardHash = CanonicalJsonHelpers.digest(descriptor);
    return {
      signingKey: this.signingKey,
      cardHash,
      parameter: this.signingKey + cardHash,
    };
  }
  handoff(patientDigest: string, trialDigest: string): SignedHandoff {
    const payload = {
      patientDigest,
      trialDigest,
      nonce: randomUUID(),
      issuedAt: Date.now(),
    };
    return {
      ...payload,
      signature: sign(
        null,
        Buffer.from(CanonicalJsonHelpers.canonicalJson(payload)),
        this.privateKey,
      ).toString('base64'),
    };
  }
  verifyHandoff(
    handoff: SignedHandoff,
    patientDigest: string,
    trialDigest: string,
  ): boolean {
    const now = Date.now();
    for (const [nonce, expiry] of this.seenNonces)
      if (expiry < now) this.seenNonces.delete(nonce);
    const { signature, ...payload } = handoff;
    if (
      payload.patientDigest !== patientDigest ||
      payload.trialDigest !== trialDigest ||
      Math.abs(now - payload.issuedAt) > 60000 ||
      this.seenNonces.has(payload.nonce)
    )
      return false;
    try {
      if (
        !verify(
          null,
          Buffer.from(CanonicalJsonHelpers.canonicalJson(payload)),
          this.publicKey,
          Buffer.from(signature, 'base64'),
        )
      )
        return false;
      this.seenNonces.set(payload.nonce, now + 60000);
      return true;
    } catch {
      return false;
    }
  }
  receipt(report: ScreeningReport): SignedReceipt {
    const reportDigest = CanonicalJsonHelpers.digest(report);
    return {
      algorithm: 'Ed25519',
      reportDigest,
      signature: sign(
        null,
        Buffer.from(reportDigest),
        this.privateKey,
      ).toString('base64'),
      publicKey: this.publicKey,
      keyId: this.keyId,
      anchoring: 'not_anchored',
      payment: report.payment ?? null,
    };
  }
}
