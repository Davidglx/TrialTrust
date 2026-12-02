export interface AgentCard {
  id: 'coordinator' | 'screening-specialist';
  name: string;
  version: '1';
  capabilities: string[];
  publicKey: string;
  keyId: string;
  identity: 'local_signing_key';
  registryVerification: 'not_connected' | 'configured';
}
export interface SignedHandoff {
  patientDigest: string;
  trialDigest: string;
  nonce: string;
  issuedAt: number;
  signature: string;
}
