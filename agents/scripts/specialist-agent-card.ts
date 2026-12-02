import { buildSpecialistAgentCard } from '../helpers/specialist-agent-card.js';

const [owner, signingKey, badge] = process.argv.slice(2);
if (!owner || !signingKey || process.argv.length > 5) {
  console.error(
    'Usage: node dist/scripts/specialist-agent-card.js <Testnet owner> <public Ed25519 key hex> [short badge]',
  );
  process.exitCode = 1;
} else {
  try {
    console.log(
      JSON.stringify(
        buildSpecialistAgentCard(signingKey, owner, badge),
        null,
        2,
      ),
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
