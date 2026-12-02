import { config } from 'dotenv';
import { createApplication } from './config/application.js';
import { ENVIRONMENT, type Environment } from './config/environment.js';

async function main() {
  config({ quiet: true });
  const app = await createApplication();
  const environment = app.get<Environment>(ENVIRONMENT);
  await app.listen(environment.PORT, environment.HOST);
}
main().catch(() => {
  console.error(
    'Backend startup failed; check configuration and data-directory permissions',
  );
  process.exitCode = 1;
});
