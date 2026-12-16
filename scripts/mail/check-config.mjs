// No network, no sending, no secret/URL/address values in output.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectResendEnvironment } from '../../lib/communications/settings.mjs';
export function checkMailConfig(env) { return inspectResendEnvironment(env).report; }
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = checkMailConfig(process.env);
  console.log(JSON.stringify(report,null,2));
  console.log('Offline configuration only. No connection, DNS verification or email sent. Keep RESEND_DELIVERY_ENABLED=false until the account, sending domain and controlled acceptance test are ready.');
  if (!report.configurationComplete) process.exitCode=1;
}
