/**
 * Removes a portal user's authenticator and recovery codes (for a lost or
 * replaced phone) and signs them out everywhere. They set up a new
 * authenticator at their next sign-in.
 * Usage: npm run kb:reset-mfa -- --email you@example.com
 * On Render: open the web service's Shell tab and run the same command.
 * With the embedded database (pglite), stop the web server first: only one
 * process may open it at a time.
 */
import { parseArgs } from "node:util";

const { values } = parseArgs({ options: { email: { type: "string" } } });
if (!values.email) {
  console.error("Provide --email of the user whose authenticator should be reset.");
  process.exit(1);
}
const { resetMfa } = await import("../src/server/kb/auth/mfa");
const { audit } = await import("../src/server/kb/audit");
const { closeDatabases } = await import("../src/server/kb/db");
try {
  const user = await resetMfa(values.email);
  if (!user) {
    console.error("No portal user has that email.");
    process.exitCode = 1;
  } else {
    await audit(null, "auth.authenticator_reset", { type: "user", id: user.id }, { via: "server shell" });
    console.log(`Reset two-step sign-in for ${user.email}. They will set up an authenticator at their next sign-in.`);
  }
} catch (err) {
  console.error((err as Error).message);
  process.exitCode = 1;
} finally {
  await closeDatabases();
}
