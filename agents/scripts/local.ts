import { config } from 'dotenv';
import { readEnvironment } from '../config/environment.js';
import { LocalBackendHelpers } from '../helpers/local-backend.js';
config({ quiet: true });
try {
  const result = await LocalBackendHelpers.startLocalBackend(readEnvironment());
  console.log(
    result.started
      ? 'Local backend started in the background.'
      : 'Local backend is already running.',
  );
} catch {
  console.error(
    'Local backend startup failed; check configuration and data/backend.log',
  );
  process.exitCode = 1;
}
